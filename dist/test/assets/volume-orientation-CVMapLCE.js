// How an image stack lies in its scanner's space, from the directions of its
// voxel axes there (NRRD's space directions, NIfTI's sform or qform,
// MetaImage's TransformMatrix, DICOM's Image Orientation): the stack is
// still drawn along the scene's axes as before, but turned by what an
// oblique acquisition adds to that - its tilt from the nearest axis-aligned
// orientation. The same rule as worker/volumes.py oblique_rotation().
//
// A stack whose axes are within half a degree of the scanner's axes (as
// most are) gets none; flips and axis swaps are left as the stack is
// stored; a shear (axes not at right angles) is taken as the rotation
// nearest to it.

const EPSILON = 1e-9;
// cos(0.5°): closer to the identity than this, no rotation.
const STRAIGHT = Math.cos((0.5 * Math.PI) / 180);

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const scaled = (a, s) => a.map((v) => v * s);
const minus = (a, b) => a.map((v, i) => v - b[i]);
const unit = (a) => {
  const length = Math.hypot(...a);
  return length > EPSILON ? scaled(a, 1 / length) : null;
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// The rotation (row-major 3 × 3, in the stack's own x, y, z) that turns the
// stack drawn axis-aligned into the way it lies, or null for none. axes:
// the directions of the voxel axes x, y, z in the scanner's space (any
// length; a missing or degenerate third one is taken at right angles to
// the first two, on the side the stack's handedness says).
function obliqueRotation(axes) {
  if (!Array.isArray(axes) || axes.length < 2) return null;
  const x = unit(axes[0]?.map(Number) || []);
  let y = unit(axes[1]?.map(Number) || []);
  if (!x || !y || x.some((v) => !Number.isFinite(v)) || y.some((v) => !Number.isFinite(v))) return null;
  // Gram-Schmidt: y at right angles to x, z to both, z on the side of the
  // third axis given (a stack stored mirrored stays mirrored).
  y = unit(minus(y, scaled(x, dot(x, y))));
  if (!y) return null;
  let z = cross(x, y);
  const given = axes[2] ? unit(axes[2].map(Number)) : null;
  if (given && dot(given, z) < 0) z = scaled(z, -1);
  const columns = [x, y, z];
  // The nearest axis-aligned orientation: each axis to the scanner's axis
  // it is most along, with its sign (a signed permutation; an axis taken
  // already goes to its next best).
  const taken = new Set();
  const aligned = columns.map((column) => {
    const order = [0, 1, 2].filter((i) => !taken.has(i)).sort((a, b) => Math.abs(column[b]) - Math.abs(column[a]));
    const axis = order[0];
    taken.add(axis);
    const out = [0, 0, 0];
    out[axis] = Math.sign(column[axis]) || 1;
    return out;
  });
  // Q = Pᵀ D: the axes as they lie, in the frame of the aligned ones.
  const rotation = [0, 1, 2].map((row) => [0, 1, 2].map((col) => dot(aligned[row], columns[col])));
  const trace = rotation[0][0] + rotation[1][1] + rotation[2][2];
  // The angle of the rotation: cos = (trace - 1) / 2.
  if ((trace - 1) / 2 >= STRAIGHT) return null;
  // A mirror left over (the stack's handedness against the aligned
  // axes'): not a rotation, none.
  const det = dot(rotation[0], cross(rotation[1], rotation[2]));
  if (det < 0) return null;
  return rotation.flat().map((v) => Number(v.toFixed(6)));
}

// NIfTI's axes: the sform's columns when its code is set, else the qform's
// quaternion (with qfac in pixdim[0]); null when neither is set (Analyze).
function niftiAxes({ qformCode, sformCode, quatern, qfac, srow }) {
  if (sformCode > 0 && srow?.length === 3) return [0, 1, 2].map((col) => srow.map((row) => row[col]));
  if (qformCode > 0 && quatern?.length === 3) {
    const [b, c, d] = quatern;
    const a = Math.sqrt(Math.max(0, 1 - b * b - c * c - d * d));
    const r = [
      [a * a + b * b - c * c - d * d, 2 * (b * c - a * d), 2 * (b * d + a * c)],
      [2 * (b * c + a * d), a * a + c * c - b * b - d * d, 2 * (c * d - a * b)],
      [2 * (b * d - a * c), 2 * (c * d + a * b), a * a + d * d - c * c - b * b],
    ];
    const flip = qfac < 0 ? -1 : 1;
    return [0, 1, 2].map((col) => r.map((row) => row[col] * (col === 2 ? flip : 1)));
  }
  return null;
}

export { niftiAxes as n, obliqueRotation as o };
//# sourceMappingURL=volume-orientation-rr7LKBz-.js.map
