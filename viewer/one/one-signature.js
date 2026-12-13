// The One (.one4d): a signed container - who made the file, and that it
// was not changed since (docs/one-format.md, "Signatures").
//
// one.json carries `signature`: an ECDSA P-256 / SHA-256 signature ("ES256",
// as in JOSE) over the manifest in canonical form (RFC 8785, JCS: keys
// sorted, no spaces), without the signature's own `value`, and with each
// file of `files` only as its `size`, `sha256` and `mediaType` - not where
// it lies in the archive (`offset`, `length`, `compression`), which the
// writer settles after signing. So the signature covers every file's
// content by its hash, the manifest's every other field, the signer and
// the time; a file changed after signing no longer has its hash, a
// manifest changed no longer has its signature.
//
//   "signature": {
//     "algorithm": "ES256",
//     "publicKey": { "kty": "EC", "crv": "P-256", "x": "…", "y": "…" },
//     "keyId": "…",                     RFC 7638 thumbprint of the key (base64url SHA-256)
//     "signer": { "name": "…", "url": "…" },
//     "signed": "2026-12-13T10:00:00Z",
//     "value": "…"                      base64url of r ‖ s (64 bytes)
//   }
//
// The key is in the file: the signature says the file is as its key's
// holder made it. Whose key it is, a reader knows from elsewhere - the
// viewer's `one.trustedKeys` (keyId: name), the signer's own page.
//
// No dependencies: Web Crypto, in the browser and in Node.

export const SIGNATURE_ALGORITHM = "ES256";
const KEY_PARAMS = { name: "ECDSA", namedCurve: "P-256" };
const SIGN_PARAMS = { name: "ECDSA", hash: "SHA-256" };
const utf8 = new TextEncoder();

const subtle = () => {
  const crypto = globalThis.crypto?.subtle;
  if (!crypto) throw new Error("Web Crypto is not available (a secure context is needed)");
  return crypto;
};

function base64url(bytes) {
  let binary = "";
  bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64url(text) {
  const binary = atob(String(text).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

// RFC 8785 (JCS) for JSON as one.json holds it: objects with their keys
// sorted by UTF-16 code units, arrays in order, strings and numbers as
// JSON.stringify writes them (ECMAScript's number form, which JCS adopts).
export function canonicalJSON(value) {
  if (value === null || typeof value !== "object") {
    if (typeof value === "number" && !Number.isFinite(value)) throw new Error("canonical JSON: a number that is not finite");
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) return `[${value.map((item) => (item === undefined ? "null" : canonicalJSON(item))).join(",")}]`;
  const keys = Object.keys(value).filter((key) => value[key] !== undefined).sort();
  return `{${keys.map((key) => `${JSON.stringify(key)}:${canonicalJSON(value[key])}`).join(",")}}`;
}

// What is signed: the manifest without the signature's value, its files
// without their places in the archive.
export function signedContent(manifest) {
  const { signature, files, ...rest } = manifest || {};
  const content = { ...rest };
  if (files && typeof files === "object") {
    content.files = Object.fromEntries(Object.entries(files).map(([path, info]) => [path, {
      size: info?.size,
      sha256: info?.sha256,
      ...(info?.mediaType ? { mediaType: info.mediaType } : {}),
    }]));
  }
  if (signature && typeof signature === "object") {
    const { value, ...signed } = signature;
    content.signature = signed;
  }
  return utf8.encode(canonicalJSON(content));
}

// RFC 7638: SHA-256 of the key's required members in canonical form.
export async function keyId(publicJwk) {
  const { crv, kty, x, y } = publicJwk || {};
  const digest = await subtle().digest("SHA-256", utf8.encode(canonicalJSON({ crv, kty, x, y })));
  return base64url(new Uint8Array(digest));
}

const publicPart = ({ kty, crv, x, y }) => ({ kty, crv, x, y });

// A new key pair, as JWKs: { privateKey, publicKey, keyId }.
export async function generateSigningKey() {
  const pair = await subtle().generateKey(KEY_PARAMS, true, ["sign", "verify"]);
  const privateKey = await subtle().exportKey("jwk", pair.privateKey);
  const publicKey = publicPart(await subtle().exportKey("jwk", pair.publicKey));
  return { privateKey: { ...privateKey, key_ops: ["sign"] }, publicKey, keyId: await keyId(publicKey) };
}

// The signature object for a manifest whose `files` have their hashes:
// set it as manifest.signature. `privateKey` a JWK (EC P-256 with d).
export async function signManifest(manifest, privateKey, { signer = null, date = new Date() } = {}) {
  if (privateKey?.kty !== "EC" || privateKey?.crv !== "P-256" || !privateKey?.d) throw new Error("the signing key must be an EC P-256 private key (JWK)");
  const publicKey = publicPart(privateKey);
  const signature = {
    algorithm: SIGNATURE_ALGORITHM,
    publicKey,
    keyId: await keyId(publicKey),
    ...(signer && Object.keys(signer).length ? { signer } : {}),
    signed: date.toISOString().replace(/\.\d{3}Z$/, "Z"),
  };
  const key = await subtle().importKey("jwk", { kty: "EC", crv: "P-256", x: privateKey.x, y: privateKey.y, d: privateKey.d }, KEY_PARAMS, false, ["sign"]);
  const value = new Uint8Array(await subtle().sign(SIGN_PARAMS, key, signedContent({ ...manifest, signature })));
  return { ...signature, value: base64url(value) };
}

// The manifest's signature checked: { status, keyId, signer, signed,
// trusted, message }. status: "unsigned", "valid" (the manifest as signed:
// each file is as signed if it still has its hash, see checkSignedFile),
// "invalid" (changed after signing, or another key's signature), or
// "unsupported" (an algorithm this reader does not know). `trustedKeys`:
// { keyId: name } of keys the reader knows the holder of.
export async function verifyManifestSignature(manifest, { trustedKeys = {} } = {}) {
  const signature = manifest?.signature;
  if (!signature || typeof signature !== "object") return { status: "unsigned" };
  const base = { keyId: signature.keyId || null, signer: signature.signer || null, signed: signature.signed || null };
  if (signature.algorithm !== SIGNATURE_ALGORITHM) return { ...base, status: "unsupported", message: `algorithm ${signature.algorithm} is not ${SIGNATURE_ALGORITHM}` };
  try {
    const publicKey = signature.publicKey;
    if (publicKey?.kty !== "EC" || publicKey?.crv !== "P-256") throw new Error("the key is not EC P-256");
    const id = await keyId(publicKey);
    if (signature.keyId && signature.keyId !== id) return { ...base, status: "invalid", message: "keyId is not the key's thumbprint" };
    const key = await subtle().importKey("jwk", publicPart(publicKey), KEY_PARAMS, false, ["verify"]);
    const ok = await subtle().verify(SIGN_PARAMS, key, fromBase64url(signature.value || ""), signedContent(manifest));
    const trusted = Object.prototype.hasOwnProperty.call(trustedKeys || {}, id) ? String(trustedKeys[id] || "") || true : false;
    return ok
      ? { ...base, keyId: id, status: "valid", trusted }
      : { ...base, keyId: id, status: "invalid", trusted, message: "one.json was changed after signing" };
  } catch (error) {
    return { ...base, status: "invalid", message: error.message };
  }
}

// A file read from a signed container, against its signed hash: true,
// false (changed after signing), or null (not listed).
export async function checkSignedFile(manifest, path, bytes) {
  const expected = manifest?.files?.[path]?.sha256;
  if (!expected) return null;
  const digest = new Uint8Array(await subtle().digest("SHA-256", bytes));
  return [...digest].map((byte) => byte.toString(16).padStart(2, "0")).join("") === expected;
}
