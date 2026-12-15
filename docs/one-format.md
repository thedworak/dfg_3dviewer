# The One (`.one4d`) — draft 0.2

<img src="../viewer/examples/one/the-one-logo-light.png" alt="The One - one file, the model sooner - .one4d" height="120">

One file for a 3D object as a repository keeps it: its meshes at several
levels of detail (LoD), point clouds, Gaussian splats, textures, its
history in time (4D), the Level of Certainty (LoC) of a reconstruction, and
its descriptive metadata and provenance.

> **Status: draft.** Version 0.1 is a prototype to try the idea; 0.2 adds
> ZIP64, for files over 4 GB. Fields may still change; a file says which
> version it follows, and a reader refuses a newer major version.

- Reader and writer (browser and Node, no dependencies): `viewer/one/one-container.js`
- Viewer support: `viewer/one/one-viewer.js`, opened like any model (drop the file, or `?model=…/x.one4d`)
- Command-line tool: `scripts/one-pack.mjs` (pack, inspect, verify, unpack)
- Manifest schema: [`one-format.schema.json`](one-format.schema.json)

## Why a container, and why ZIP

The formats inside are the ones that already exist and that decoders,
GPUs and archives know: glTF/GLB (with Meshopt, Draco and KTX2), LAS/LAZ
and COPC, SPZ, PNG/WebP/KTX2, JSON-LD. The One adds what none of them
has: **one manifest tying them together**, with levels of detail, a time
axis and a certainty scale across all of them.

| Need | How |
|---|---|
| Anyone can open it, now and in 50 years | A plain ZIP archive: `unzip`, Python's `zipfile`, any file manager. |
| Show something at once, stream the rest | The manifest first, then the preview, then every part's levels from the coarsest to the finest. `one.json` gives every part's place in the file, so after the first read a reader goes straight to the part it needs (HTTP Range). |
| Hand a part to a decoder without copying | Entries start on a **64-byte boundary** and are **stored** when their format is compressed already (Meshopt/Draco GLB, LAZ, SPZ, KTX2, images, audio). |
| Not larger than a ZIP | A part that is not compressed already (a plain GLB, JSON, LAS) is **deflated** when that saves at least 10% - still read on its own by range. |
| Tell what a file is from its first bytes | `PK\x03\x04`, then the name `one.json` at byte 30. |
| Trust what is inside | Every file's size and SHA-256 in the manifest, plus ZIP's own CRC-32. |

`.one` is the format's name, but the extension is `.one4d`: Microsoft
OneNote uses `.one`, and Windows would hand the file to OneNote. The
viewer also opens `.one` for now, since the content is unambiguous.
The media type is `model/vnd.one4d+zip` (not registered).

## Layout

```
model.one4d
├── one.json            the manifest (always the first entry)
├── meta/preview.webp   thumbnail, shown before any 3D data
├── meta/scene.json     optional: an AIM3D manifest (annotations, camera, looks)
├── meta/views/*.webp   optional: the model from every side (thumbnails)
├── meta/record.jsonld  optional: descriptive metadata, linked data
├── mesh/lod0.glb       coarsest level of the mesh
├── mesh/lod1.glb
├── mesh/lod2.glb       finest level
├── points/scan.laz     point cloud (COPC is a LAZ)
├── splats/capture.spz  Gaussian splats
└── …                   anything else: kept, listed in files
```

Folder names are a convention: the manifest names every path. The writer
orders the entries itself (`containerOrder` in `one-container.js`):
`one.json`, the preview, the scene manifest, then level 0 of every part
(primary part first), level 1 of every part, and so on, then the rest
(the views among it: nothing needs them to show the model).

### Container rules (version 0.2)

1. ZIP; each entry **stored** (method 0) or **deflated** (method 8). A
   writer deflates an entry only when it saves at least 10%; a reader
   must read both (the reference reader uses the platform's
   `DecompressionStream("deflate-raw")`, so it needs no library).
2. The first entry is `one.json`.
3. Each entry's data starts at an offset divisible by 64. The padding is
   an extra field in the local header, ID `0x4F4E`, that readers ignore.
4. Names are UTF-8, relative, `/`-separated, without `..`.
5. **ZIP64 only where needed** (version 0.2): a container over 4 GB, or
   with 65535 entries or more, has ZIP64's end record and locator, and
   its central directory gives every entry's sizes and offset in the
   ZIP64 extra field (`0x0001`). A local header has that field only when
   the entry's own size passes 4 GB; `one.json`'s never does. Such a
   container says `"version": "0.2"`; one under 4 GB stays ZIP32 and
   `0.1`. Since `files` in `one.json` gives every entry's offset, a reader
   that goes by it (the viewer) reaches the parts without reading the
   central directory: a 0.1 viewer opens a 0.2 file with a warning about
   the version. Offsets are JSON numbers, exact up to 2^53.

## The manifest, `one.json`

```json
{
  "format": "one",
  "version": "0.1",
  "generator": "one-pack.mjs",
  "created": "2026-11-28T10:00:00Z",
  "title": "Pagoda",
  "units": "m",
  "upAxis": "Y",
  "preview": "meta/preview.webp",
  "views": { "side0": "meta/views/side0.webp", "side45": "meta/views/side45.webp", "top": "meta/views/top.webp" },
  "scene": "meta/scene.json",
  "metadata": {
    "creator": "…",
    "rights": "https://creativecommons.org/licenses/by/4.0/",
    "record": "meta/record.jsonld",
    "provenance": [
      { "activity": "capture", "agent": "…", "date": "2025-06-02", "method": "photogrammetry" },
      { "activity": "decimation", "software": "meshoptimizer 1.3", "parameters": { "ratio": 0.1 } }
    ]
  },
  "parts": [
    {
      "id": "model",
      "kind": "mesh",
      "role": "primary",
      "lods": [
        { "path": "mesh/lod0.glb", "triangles": 20000, "geometricError": 0.05 },
        { "path": "mesh/lod1.glb", "triangles": 400000, "geometricError": 0.002 }
      ]
    },
    { "id": "scan", "kind": "points", "path": "points/scan.laz", "certainty": "A" },
    { "id": "roof-1615", "kind": "mesh", "path": "mesh/roof-1615.glb", "certainty": "C" },
    { "id": "roof-1890", "kind": "mesh", "path": "mesh/roof-1890.glb", "certainty": "B" }
  ],
  "timeline": {
    "startYear": 1600,
    "endYear": 2025,
    "stages": [
      { "year": 1615, "label": "Built", "parts": ["model", "roof-1615"], "type": "modelled" },
      { "year": 1890, "label": "New roof", "parts": ["model", "roof-1890"], "type": "documented" },
      { "year": 2025, "label": "Scan", "parts": ["scan"], "type": "documented" }
    ]
  },
  "certainty": {
    "levels": [
      { "value": 10, "code": "A", "label": "Documented", "color": "#2e7d32" },
      { "value": 6, "code": "B", "label": "Analogy", "color": "#f9a825" },
      { "value": 2, "code": "C", "label": "Hypothesis", "color": "#c62828" }
    ]
  },
  "files": {
    "mesh/lod0.glb": { "size": 673156, "sha256": "…", "mediaType": "model/gltf-binary",
                       "offset": 1856, "length": 558802, "compression": "deflate" }
  }
}
```

### Fields

| Field | Meaning |
|---|---|
| `format`, `version` | `"one"` and `"major.minor"`. A newer major version is not read; a newer minor version is read and its unknown fields are skipped. |
| `generator`, `created`, `title` | What wrote the file, when, and what it shows. |
| `units`, `upAxis` | The unit of the parts' coordinates and their up axis (`Y` as in glTF, or `Z`). |
| `preview` | An image shown before any 3D data. |
| `views` | The model from every side, as a repository shows it in its gallery: `{ view: path }`, the views `side0`, `side45`, … `side315` (around the up axis, the angle from the model's front, as `scripts/render.py` renders them) and `top`. Square images. All are optional; a reader skips names it does not know. |
| `scene` | An AIM3D manifest (the viewer's own, `viewer/manifesto/AIM3DViewer-schema.json`): annotations, cameras, lights, looks, tour, sounds, photos, data, surroundings... Applied over the parts once they are shown. **Any string in it that names a file of the container** (`"./res/bell.ogg"`) is read from the container. |
| `metadata` | Descriptive metadata: free fields, `rights`, `record` (a JSON-LD file in the container, e.g. CIDOC-CRM from WissKI), `provenance` (the steps from capture to this file: paradata). |
| `parts` | What is drawn, see below. At least one. |
| `timeline` | The time axis (4D), see below. |
| `variants` | Reconstruction variants: alternative hypotheses, each a set of parts, see below. |
| `compare` | Optional: the comparison opened at first (the same object as `AIM3DViewer.compare`: `mode` `swipe` or `split`, `left` and `right` sides `{ "variant": id }` or `{ "year": n }`), or with another model (`model`, see *Reconstruction variants*). |
| `certainty` | The Level of Certainty scale (the same object as `AIM3DViewer.certainty`). |
| `signature` | Optional: the container signed - who made it, and that it was not changed since (see *Signatures*). |
| `files` | Written by the packer: each file's `size`, `sha256`, `mediaType`, and where its data lies: `offset` (from the start of the file), `length` and `compression: "deflate"` when deflated. |

### Parts

| Field | Meaning |
|---|---|
| `id` | Unique in the file. The viewer names the part's root node `one-<id>`. |
| `kind` | `mesh` (glTF/GLB), `points` (LAS/LAZ, or a Potree 2 cloud: its `metadata.json`), `splats` (SPZ, PLY, SPLAT, KSPLAT, SOG), `tiles` (a 3D Tiles tileset: its `tileset.json`). `volume`, `image`, `audio` (see *Volumes, images and sounds*). Reserved: `data`. A reader skips kinds it does not know. |
| `role` | `primary`: the part shown first and named in the order of the entries. |
| `path` or `lods` | One file, or the levels of detail from the **coarsest to the finest**. A level is a path or `{ path, triangles?, points?, geometricError?, screenSize? }` (see *Levels of detail*). |
| `label` | A readable name. |
| `certainty` | The part's level on the certainty scale (its `code`, or a number). |
| `certaintyMask` | Optional image in the container: the part's certainty per surface (see *Level of Certainty*). |
| `deformation` | Optional: the part's shape over time, a vertex animation texture (see *Shape over time*). |
| `transform` | Optional 4×4 column-major matrix placing the part in the file's space. |
| `bounds` | Optional `{ "min": [x, y, z], "max": [x, y, z] }`: the part's whole extent at its finest level, in its own space (before `transform`). A coarse level is smaller; the viewer places the model by this, so it stands where its finest level (or the GLB it was made from) would. `one-refine.mjs` writes it. |
| `hidden` | `true`: kept in the file, not shown at first. |
| `load` | `"later"`: written after every other part's levels, and loaded once the other parts have the levels the view calls for - or at once when the camera goes inside them or a section cuts the model. For what is not seen from outside: a building's inside (see *Outside first, inside later*). |
| `metadata` | The part's own metadata (its source, capture date, method...). |
| `properties` | A building's element properties: the `<name>_ifc.json` the IFC conversion writes (the viewer's BIM tools: click an element, see its property sets). |
| `lighting` | Splats only: their lighting volume (`<name>.light`, what the server builds next to an uploaded splat capture). |

**A model saved in pieces** - the halves of a building saved apart, its
storeys, a building and its furnishings - is a part per file, all shown,
the first one primary. Files in the same coordinates need no `transform`.
Made from the files alone, without writing `one.json`
(`viewer/one/one-parts.js`; ids and labels from the files' names without
what they share: `Wolpa_left.glb`, `Wolpa_right.glb` give the parts
`left` and `right` and the title `Wolpa`):

- `one-pack.mjs pack --part Wolpa_left.glb --part Wolpa_right.glb -o wolpa.one4d`
  (see *Tools*);
- in the viewer, several GLB/glTF files dropped or opened together are
  one model of as many parts, written as a `.one4d` in memory; *Save as
  .one4d* (or to the repository) keeps them, with a light first level each.
  *Generate thumbnails* works on it as on any model from the device: the
  views are rendered, downloaded (`<name>_<view>.png`, several in a ZIP)
  and kept - the .one4d saved next takes them as its `views` and its
  `side45` as its preview instead of rendering them again;
- *File → Add a part from a file…* (the cube with a **+**,
  `viewer/editor/variant-add.js`) adds more beside the model shown, several
  files at once: shown always, replacing nothing, saved as `mesh/<id>.glb`
  in no variant. One that does not touch the model (another origin, other
  units) gets the placing gizmo of the variants at once.

### Levels of detail

Each part has its own levels, a whole file each (a full model). A reader
shows level 0 first; then each part gets the level its size on screen
calls for, and again whenever the camera moves (and stands still) enough
to change it: nearer, finer; further, coarser
(`viewer/one/one-lod.js`):

- levels with `geometricError` (in `units`, as in 3D Tiles): the coarsest
  level whose error, projected at the part's distance, stays under 4
  pixels;
- else levels with `screenSize`: a level is used once the part's bounding
  sphere covers that share of the view's height;
- else, the levels share 30%–80% of the view's height: with two levels,
  the finer one from 30% (a model framed in the view covers 80–90%;
  zoomed out as far as the viewer lets, about 20%).

A level is left for a coarser one only below 70% of its threshold, so a
camera at the edge does not make it flicker. Parts that keep their level
are not loaded again, and the bytes of a level read once stay in memory
(up to 512 MB per file): going back to a level costs no download. As soon
as the coarse levels are shown, the level the view calls for starts
downloading in the background, while the camera's intro flight runs; a
level asked for while it is still downloading waits for that download
instead of starting another.

**Not every level is read.** The viewer measures the line on the file's
first reads. A level the view calls for that comes within 15 s is gone to
directly; a slower one is reached through the finest intermediate level
that comes within a quarter of its time and costs at most a tenth of its
bytes - something better soon, the wait for the finer level at most 10%
longer - and the finer level's bytes start the moment the intermediate
one's are in. On 50 Mb/s the Wołpa synagogue goes from its 0.32 MB level
straight to the 38.7 MB one; on 10 Mb/s and 4G it shows its 1.2 MB
preview on the way and leaves out the 6.4 MB level (6-8 MB fewer read,
the finest level 0.7-1.4 s sooner). A `.gltf` level's size in `one.json` (`bytes`, written by the
writer) counts the files it names.

**Levels that share their files.** A `.gltf` level names its buffers and
textures as files of the container; two levels naming the same file read
it once. `scripts/one-shell.mjs --texture-level 512` writes, beside the
outside, the outside again with 512 px textures and the same `.bin`: the
level before the finest has the full geometry, and the finest adds only
its sharp textures (the Wołpa synagogue: 2.97 MB, of which the 1.27 MB
geometry is not read again).

**Read before, read from the browser.** Every part read is kept in the
browser's Cache Storage under its SHA-256 (`files[…].sha256`), once its
bytes match it: a file opened again - or another file with the same part,
a texture two files share - reads it from there (`?oneCache=0` turns
this off). When level 0 is there already, the stream stops at one.json.

**The preview picture first.** `preview` (an image, written first in
the file) is shown over the canvas while level 0 comes, and fades when
the model is on screen.

**Keep level 0 light.** The model can be used once its coarsest level
has arrived, so that level's size is the wait: a few hundred KB (a few
percent of the triangles, 128-256 px textures) is enough to turn, zoom
and annotate the model while the finer levels come. For the Wołpa
synagogue a 0.32 MB level 0 before the 1.25 MB preview brings the model
on screen three times sooner on 3G (5.1 s against 14.3 s); see
docs/one-format-benchmarks.md. `scripts/one-coarse.mjs` makes one:

```sh
node scripts/one-coarse.mjs model.glb model.tiny.glb --ratio 0.02 --texture 128 --sloppy
```

A level may be a `.gltf` instead of a `.glb`: its buffers and images are
files of the container, next to it (`mesh/model.gltf` naming
`textures/abc.jpg` is `mesh/textures/abc.jpg`), written right after it.
A texture two levels or two parts name is one file, read once.

### Levels that refine

A level may refine the level before it instead of replacing it: then it
holds only what the finer model has more, and the full model is never in
the file - or on the line - twice.

```json
"lods": [
  { "path": "mesh/model.coarse.glb", "geometricError": 0.25 },
  { "path": "mesh/model.r1.oneref", "refines": 0, "geometricError": 0 }
]
```

The coarse level is an ordinary GLB, made by simplifying the full mesh:
meshoptimizer's simplifier keeps the vertices it uses, so every mesh of
the coarse level holds a prefix of the full mesh's vertices. The
refinement (`.oneref`, `viewer/one/one-refine.js`) brings the vertices
that follow and the finer level's triangles, Meshopt-coded, and the
textures at full size (the coarse level's are small WebPs). The viewer
builds the coarse level and grows it in place: the vertex buffers
extended, the triangles and the images replaced - nothing parsed twice.
`refines` names a level before it; a refinement may refine another
(`--levels 0.02,0.2`: three levels). Meshes and images are matched by
`extras.oneRefine` in the coarse GLB.

A `.oneref`: `"ONER"`, version (u32, 2), the JSON's length (u32), the
JSON (padded to 4 bytes), the binary. The JSON lists, per mesh, its id,
the vertices the level before has (`start`) and has after (`count`), each
attribute's place in the binary, type and encoding (`meshopt`, or `raw`
for a vertex size Meshopt cannot take; `stride`: a quantized vertex of 3
or 6 bytes padded to 4 or 8 for Meshopt), and the indices; per image, its
id, place and media type. Version 1 files are still read.

The vertices are quantized (KHR_mesh_quantization), in the coarse GLB and
in the refinements alike - a refinement's vertices are appended to the
coarse level's, so they share its types and its grid, which is that of the
mesh's full vertices, not of the coarse level's:

| Attribute | Stored as |
|---|---|
| `POSITION` | 16-bit integers on one grid a mesh (1/65535 of its largest side); the mesh's nodes take the grid's scale and offset, their children the inverse, so nothing else moves |
| `NORMAL`, `TANGENT` | 8-bit normalized integers |
| `TEXCOORD_n` | 16-bit normalized integers when within 0..1, else floats |
| anything else | as it is |

A mesh with morph targets or a skin, a camera on its node or an animated
node stays floats; so do the positions of a meshlets' coarse level (the
`.onemesh` streams its own, in the mesh's space). `--float` keeps every
vertex a float.

```sh
node scripts/one-refine.mjs model.glb -o model.one4d [--levels 0.05] [--error 0.02] [--texture 256] [--sloppy]
node scripts/one-refine.mjs model.glb --out folder/     # one.json and the levels, for one-pack
```

Textures: PNG, JPEG and WebP are made small as WebP (sharp); a KTX2
texture keeps in the coarse level only its own mip levels of at most
`--texture` px (BasisLZ's image descriptors with them: the same encoding,
nothing encoded again), and the refinement brings the whole KTX2, which
the viewer reads with its KTX2 loader. The Pagoda from its KTX2 version
(`Pagoda-progressive.glb`): a 0.44 MB coarse level - ETC1S keeps one
codebook for all of an image's levels - and 3.01 MB in all (3.22 MB with
float vertices). The geometry is quantized (above), Meshopt-coded and
deflated in the container. Each level's
`geometricError` comes from the simplifier. The Pagoda (113 392 triangles,
6.35 MB as a plain GLB): a 0.24 MB coarse level (6 365 triangles,
256 px textures, quantized vertices) and 2.46 MB in all (2.81 MB with
float vertices) - against 3.29 MB + 0.67 MB for the compressed GLB and
its preview. See
docs/one-format-benchmarks.md.

### Meshlets: refined by region

A refinement grows the whole model at once. For a model too large for
that - a scan of millions of triangles - the last level may be a
cluster hierarchy (`.onemesh`, `viewer/one/one-clusters.js`) instead:
the surface cut into clusters of up to 128 triangles, read by range
from inside the container as the camera needs them, as COPC nodes are.

```json
"lods": [
  { "path": "mesh/model.coarse.glb", "geometricError": 0.25 },
  { "path": "mesh/model.onemesh", "refines": 0, "geometricError": 0 }
]
```

```sh
node scripts/one-refine.mjs model.glb --clusters -o model.one4d [--levels 0.01] \
    [--position-bits 16] [--normal-bits 8]
```

How it is built (`scripts/one-clusters-build.mjs`, meshoptimizer): the
mesh is cut into clusters; neighbouring clusters (sharing vertices) are
grouped by up to 8, each group simplified to half with its border
locked and cut into clusters again, round after round, down to a few
clusters - the roots. A group remembers its error (never below the
errors of the groups it was made from) and a sphere holding everything
below it. When what is left cannot be simplified with its border locked
(thin parts: roof tiles, planks), the last groups use the sloppy
simplifier, its error counted in. The coarse level (`--levels`, a share
of the triangles) is a cut of the same hierarchy, written as an
ordinary GLB, so the viewer shows something at once.

What is drawn: a group is refined when its error, projected on the
screen, is above `viewer.meshlets.screenError` pixels (default `1`) and
the groups it was made of are refined too; a cluster is drawn when the
group that consumed it is refined (or it has none) and the group it came
out of is not (or it is a first-level cluster) - no cracks between
regions of different detail, since a group's border never moved. Groups
are refined nearest-error-first across all meshes within
`viewer.meshlets.maxTriangles` (default `3000000`). The groups missing
are read in batches of neighbouring byte ranges (the file orders groups
by depth, then in space); clusters out of view for long are released
when twice the budget is loaded.

A `.onemesh`: `"ONEM"`, version (u32, 2), the JSON's length (u32), the
JSON (padded to 4 bytes: the meshes and how each of their vertex
attributes is written, the counts, where the data starts, the images), a
groups table (error and sphere: 5 floats each), a clusters table (mesh,
producer and consumer group, vertices, triangles, byte offset and length,
bytes of vertices, bytes of indices: u32 each; version 1 has no index bytes), then the clusters: each
its own vertices (quantized, below) and 16-bit indices, Meshopt-coded,
and for a first-level cluster the faces of the full mesh its triangles
are; then, per mesh, which cluster holds each face of the full mesh (in
buckets of 1024 faces, runs of one cluster, read by range); the textures
at the end. It is stored in the container, never deflated, to be read by
range.

Annotations on meshlets: an annotation names faces of the full mesh (as
made on the GLB). The viewer finds their first-level clusters through the
face map (two small reads), reads them if they are not loaded and puts
the annotation on the full mesh's triangle, whatever level is drawn
there. A click on a coarser cluster picks the face of the full mesh
nearest the point hit, from the first-level clusters below it (read for
that), so selections and new annotations name faces of the full mesh
too.

The vertices are quantized, each attribute as its `encoding` says:

| Attribute | Encoding | Stored as |
|---|---|---|
| `POSITION` | `range` | 16-bit integers on one grid for the whole model (all its meshes): 1/65535 of its largest side, or finer (32-bit) when its edges are so short that a step would be more than 1/64 of a typical one; `--position-bits` sets it |
| `NORMAL`, `TANGENT` | `octahedral` | two 8-bit integers on the octahedron (`--normal-bits 16`: 16-bit), a tangent's w as a third |
| `TEXCOORD_n` | `range` | integers over the mesh's own range, a step of at most 1/65535 of the texture: 16-bit, 32-bit for textures repeated many times |
| `COLOR_n` | `unorm` | 8-bit when the colours are 8-bit values, else 16-bit |
| anything else | `float` | floats as they are |

One grid for every vertex: a vertex two clusters share (a group's locked
border) lands on the same point in both, so the cut stays without cracks.
A group's sphere is a step larger, to hold the vertices where they land.
Version 1 files (the vertices floats) are still read.

Measured: a 2-million-triangle terrain (`56 MB` as a GLB) gives a
0.30 MB coarse level and a 64 MB `.onemesh` of floats (version 1), built
in 21 s; framed, the viewer read 1.3 MB and drew 23 000 triangles, near
the ground 2.9 MB and 58 000. Quantized (version 2), another
2-million-triangle terrain of 56 MB takes 21 MB instead of 47 MB, the
Pagoda's clusters 2.8 MB of geometry instead of 5.8 MB. On the small
Pagoda meshlets still do not pay: a cluster repeats its border vertices
and the levels above add half again, so its `.one4d` with meshlets is
1.6 times gltfpack's GLB (5.2 MB against 3.3 MB; 6.8 MB with floats) -
meshlets are for models too large to download whole.

On the GPU the meshlets keep integers where no transform is needed:
normals and tangents 8-bit, colours as stored, texture coordinates
within 0..1 16-bit - a Pagoda vertex 23 bytes instead of 32. Positions
are floats: integers would put the grid's scale and offset in the mesh's
matrix, which picking, annotations and the transform tools read.

Limits: a mesh with morph
targets or skinning stays as the coarse level; the triangles change as
the camera moves (picking maps them back to the full mesh's faces,
above); the section fill of the clipping tool shows the geometry
of the moment it was made.

### Outside first, inside later

A building's model is mostly what cannot be seen from outside: walls,
floors and furniture inside. Measured by rays from every triangle
(`scripts/one-shell.mjs`), 15% of the triangles of the IFC example house
(AC20-FZK-Haus) and 30% of the Wołpa synagogue's are seen from outside;
the rest - and, for the synagogue, 40% of the texture bytes, used only
inside - can come later. The tool splits a model in two `.gltf`s with
shared textures:

```sh
node scripts/one-shell.mjs model.glb --out shell/
# shell/model.shell.gltf, shell/model.inside.gltf, their .bin, shell/textures/
```

The outside becomes the finest level of the part, the inside a part of
its own with `load: "later"`:

```json
"parts": [
  { "id": "model", "kind": "mesh", "role": "primary",
    "lods": ["mesh/model.tiny.glb", "mesh/model.preview.glb", "mesh/model.shell.gltf"] },
  { "id": "inside", "kind": "mesh", "load": "later", "lods": ["mesh/model.inside.gltf"] }
]
```

Glass counts as a wall: through a window the inside shows once it has
come. For the synagogue the outside in full detail is 22.1 MB of its
38.7 MB; the inside adds 16.7 MB (the textures the outside has are not
read again). A scan or a photogrammetric model has no inside to leave
for later.

### Timeline (4D)

The same object as the viewer's `AIM3DViewer.timeline` (stages with a
`year`, `label`, `description`, `type`, playback settings), with one
addition: a stage may name **parts** (`parts: ["roof-1890"]`) instead of
glTF nodes. The viewer turns them into the node names `one-<id>` and draws
the time axis with its usual fading between stages. Stages may still name
nodes inside a part's glTF (`nodes`).

### Shape over time (vertex animation)

A deforming object (a crack widening, a wall leaning, a roof sagging)
needs one mesh and a texture, not a mesh per stage. A mesh part's
`deformation` names a **vertex animation texture**: a 16-bit RGB PNG
holding the position of every vertex at each of `years`.

```json
{ "id": "wall", "kind": "mesh", "path": "mesh/wall.glb",
  "deformation": { "path": "mesh/wall.deformation.png", "years": [1615, 1890, 2020],
                   "vertices": 18234, "min": [-4.1, 0, -0.6], "max": [4.1, 7.9, 0.9] } }
```

- **Layout.** Each year takes `rows = ceil(vertices / width)` rows, in
  the order of `years` (increasing); vertex *v* of year *k* is the pixel
  (*v* mod width, *k* · rows + ⌊*v* / width⌋). Red, green and blue are its
  x, y and z in the mesh's own space, 0–65535 over `min`..`max`.
- **Vertices.** Those of the level's meshes in node order (depth first,
  a node's primitives before its children), each primitive's in order: as
  in the GLB. Only a level with exactly `vertices` vertices is moved (the
  finest; a coarser one keeps its shape).
- **In the viewer.** The vertices follow the timeline's year, between the
  two years around it; the normals are computed again. Without a
  `timeline` in `one.json`, one is made: a stage at each year, the part in
  all of them.
- **Making it.** `one-pack.mjs pack --mesh wall.glb --stage 1615=wall-1615.glb
  --stage 1890=wall-1890.glb ...` (`viewer/one/one-deformation.js`): GLBs of
  the same mesh (the same vertices, in the same order, not compressed) at
  each year.

### Reconstruction variants

Alternative hypotheses of the same object - two roofs, three versions of a
lost tower - as parts. The same object as the viewer's
`AIM3DViewer.variants` (`label`, `description`, `active`, `items` with
`id`, `label`, `description`, `source`, `certainty`), with one addition,
as in the timeline: an item names **parts** (`parts: ["roof-a"]`)
instead of glTF nodes.

```json
"variants": {
  "label": "Roof",
  "active": "hipped",
  "items": [
    { "id": "hipped", "label": "Hipped roof", "parts": ["roof-a"], "source": "Drawing, 1820" },
    { "id": "gabled", "label": "Gabled roof", "parts": ["roof-b"] }
  ]
},
"compare": { "mode": "swipe", "left": { "variant": "hipped" }, "right": { "variant": "gabled" } }
```

The viewer shows one variant at a time, picked in its variants panel;
parts of no variant are always shown. **Variants of different things** -
two roofs and, apart from them, two towers - are in groups (`groups`: `id`,
`label`, `description`; an item's `group`): one is shown in each, the
panel lists them under a heading each, and `active` is then one id per
group. A comparison side shows its variant instead of the one shown in its
group.

```json
"variants": {
  "active": ["gabled", "tower-1820"],
  "groups": [{ "id": "roof", "label": "Roof" }, { "id": "tower", "label": "Tower" }],
  "items": [
    { "id": "hipped", "group": "roof", "parts": ["roof-a"] },
    { "id": "gabled", "group": "roof", "parts": ["roof-b"] },
    { "id": "tower-today", "group": "tower", "nodes": ["Tower_Stump"] },
    { "id": "tower-1820", "group": "tower", "parts": ["tower"] }
  ]
}
```
 **A variant's parts are read only
when it is shown or compared**: the file holds every hypothesis, the first
view costs only the one shown (`active`, else the first). The comparison
view draws two variants (or two years of the timeline) side by side or
split by a divider. A scene manifest with its own `AIM3DViewer.variants`
is used instead.

**Adding a variant in the viewer.** *File → Add variant from a file…*
(the **+** in the variants panel; `viewer/editor/variant-add.js`) loads a
GLB or glTF as a new hypothesis: its name, its level of certainty and, for
the first variant, what it replaces in the model (ticked nodes become the
item of the model as it is, e.g. *As modelled*; nothing ticked makes the
variant an addition). It is shown at once and can be compared. A later
one is either **another hypothesis** of a group (fitted to the variant
shown in it) or **a variant of another part of the model**: a new group,
with its name, the model's own variant of that part and what it replaces;
the variants already there can be named as a group too.

A model made elsewhere is seldom in the model's coordinates, so the
variant is placed (`viewer/editor/variant-place.js`):

- **as in the file**, or **fitted to what it replaces**: uniformly scaled
  so that its footprint (the larger horizontal side) matches theirs, its
  base centre on theirs; its height follows, so a lower roof stays lower.
  A later variant is fitted to the variant shown when it was added;
- **by hand**: *Place on the model…* in the variants panel opens a gizmo
  of its own (move, turn, scale), the scale typed or picked by the file's
  units (m, cm, mm, in, ft, the model taken to be in metres), fit again,
  or back to the file's placement.

*Save as .one4d* (or saving to the repository) writes the variant as a
part (`mesh/variant-<id>.glb`) with its placement as the part's
`transform`, and the item names that part, so the file opens with both
hypotheses where they were put.

**Comparing with another model.** A whole other `.one4d` (another
reconstruction, another survey of the same object) is compared with the
file's own parts by `compare.model`: a file of the container, or an
address relative to the `.one4d`. It is opened as a variant beside the
file's parts (`label`, else its title; `originalLabel`, else this file's
title, names the file's own variant) and the comparison opens at once
(`mode`: `split` by default, or `swipe`). Its mesh parts are read at their
finest GLB level, each in its place. *Add variant from a file…* takes a
`.one4d` the same way; *Save as .one4d* keeps it as a part when it is one
part, and leaves it out (with a notice) when it is several.

```json
"compare": { "model": "compare/survey-2019.one4d", "label": "Survey 2019", "mode": "swipe" }
```

### Several scenes

A scene manifest with several Scenes (IIIF Presentation 4: views of the
outside and the inside, of the building and of a find in it) gets a
**scene picker** in the viewer. Each Scene shows the parts it paints - a
painting annotation whose body names a part's file (`./mesh/inside.glb`)
- and its own annotations; parts no Scene paints are always shown. The
manifest's `AIM3DViewer` settings are shared by all of them.

### Level of Certainty

`certainty` is the scale; a part's `certainty` is its level (the level's
`code`, or a value on the scale). The viewer's certainty view paints each
part in its level's colour, a variant with a `certainty` in its own, and
the scene manifest's assessed annotations over them (the most specific
wins). Meshes are painted; point clouds and splats keep their colours.

A mesh part can say more per surface with `certaintyMask`: an image in the
container (PNG, 8-bit RGBA), in the part's texture coordinates as glTF lays
them out (the first row at v = 0, no flip). Its red channel is the value on
the scale, read as the scale is (the first level, from the highest, whose
value is not above it); alpha 0 marks a place not assessed, where the
part's own `certainty` shows (or *not assessed*). Green and blue are free,
for example to keep the same image readable to people. An annotation's
assessment still wins over the mask; meshes without texture coordinates
keep the part's level. The legend counts the levels the mask holds once
for the part, and filtering it clears those pixels.

```json
{ "id": "facade", "kind": "mesh", "path": "mesh/facade.glb",
  "certainty": "B", "certaintyMask": "certainty/facade.png" }
```

## Signatures

A container can be signed: `one.json`'s `signature` says who made the
file, and lets a reader tell that nothing in it changed since
(`viewer/one/one-signature.js`).

```json
"signature": {
  "algorithm": "ES256",
  "publicKey": { "kty": "EC", "crv": "P-256", "x": "…", "y": "…" },
  "keyId": "wH28GLsIaX25y0tDGOB41lfqyRwVFfgNrQYFtSKK_Vw",
  "signer": { "name": "Example lab", "url": "https://example.org" },
  "signed": "2026-12-13T10:00:00Z",
  "value": "…"
}
```

- **What is signed**: `one.json` in canonical form (RFC 8785, JCS: keys
  sorted, no spaces), without the signature's `value`, and with each entry
  of `files` only as its `size`, `sha256` and `mediaType`. Every file is
  covered by its hash. Where a file lies in the archive (`offset`,
  `length`, `compression`) is not signed: the writer settles that after
  signing, and the same files packed again keep their signature. The
  signer and the time are signed too.
- **The algorithm** is ECDSA on P-256 with SHA-256 (`ES256`, as in JOSE):
  Web Crypto has it in every browser and in Node, without a library.
  `value` is the 64 bytes of r and s, in base64url.
- **The key is in the file**. A valid signature says the file is as the
  holder of that key made it. Whose key it is, the reader knows from
  elsewhere: `keyId` (the key's RFC 7638 thumbprint) can be published on
  the signer's page, and the viewer's `viewer.one.trustedKeys`
  (`{ "<keyId>": "Name" }` in viewer-settings.json) names the keys the
  deployment knows.
- **Reading**: the viewer checks the signature when it opens the file
  (`one.json` alone), then checks every file it reads against its signed
  hash. It shows *Signed by …* (or the known name for a trusted key);
  a manifest changed after signing gives *the signature does not hold*,
  and a file changed after signing gives *… is not as it was signed*.
  `Viewer.getOneSignature()` returns the state.
- **Writing**: `one-pack.mjs keygen -o key.jwk` makes a key pair
  (`key.jwk` is private, `key.pub.jwk` public with its keyId).
  `pack … --sign key.jwk --signer "Name"` signs a new container;
  `sign model.one4d --sign key.jwk -o signed.one4d` signs one that
  exists. `verify model.one4d --trust key.pub.jwk` fails unless the file
  is signed by that key. A container written again without a key (the
  viewer's *Save as .one4d*) is unsigned: the old signature would not
  hold for it.

## Reading a file over the network

The viewer reads a `.one4d` as one stream (`streamSource` in
`one-container.js`):

1. `GET` with `Range: bytes=0-`: the file from its start, in order. The
   parts lie in the order they are needed, so `one.json` (with the place
   of every part) and the coarsest level come in this one request, with no
   round trip between them.
2. Once `one.json` is read, the viewer tells the stream how far to go:
   to the end of the coarsest level of every part shown (`want(end)`).
   There it stops, so the finer levels do not take the line from what the
   page still needs to show the model. A level asked for later goes on
   from where it stopped (`Range: bytes=<n>-`) and the stream stops again
   once it is in; a part much further on (over 8 MB past the stream) is a
   range of its own.
3. A `200` reply instead of `206` means the server does not do ranges: the
   whole file comes in that one stream, and every part is read from it as
   it arrives.

Read by ranges instead (`?oneRead=ranges` in the viewer's address,
`urlSource(url)` without `stream`):

1. `GET` with `Range: bytes=0-65535`: the local header of `one.json` and,
   usually, all of it - with the place of every part (`files[…].offset`).
2. A range per part, as it is needed: the coarsest level is the second
   request.

The stream saves that second round trip: 0.1-1.6 s sooner on screen
in the measurements (docs/one-format-benchmarks.md), whatever the size of
the file. A lighter coarsest level saves far more - the time to show is
the time its bytes take.

A file from another ZIP writer (no offsets in `one.json`) costs one more
read: the central directory at the end of the file (`Range: bytes=-65536`),
and its parts' local headers are read together with their data.
`openOneContainer(await urlSource(url))` in `one-container.js` does this;
`one-pack.mjs inspect/verify` always read the central directory too and
check `one.json` against it.
A server must not compress `.one4d` responses on the fly (the content is
already compressed, and on-the-fly compression breaks ranges).

## Tools

```sh
# From the levels of a model (coarsest first) - one.json is written for you
node scripts/one-pack.mjs pack --mesh model.preview.glb --mesh model.glb \
  --points scan.laz --preview thumb.webp --title "Pagoda" -o pagoda.one4d

# With the views a repository shows (any of side0 … side315, top)
node scripts/one-pack.mjs pack --mesh model.glb --view side0=side0.webp --view top=top.webp -o model.one4d

# A model saved in pieces: a part per file, shown together (ids and the title from the names)
node scripts/one-pack.mjs pack --part Wolpa_left.glb --part Wolpa_right.glb --units cm -o wolpa.one4d
node scripts/one-pack.mjs pack --part west=left.glb --part east=right.glb --title "Synagogue" -o s.one4d

# From a folder: one.json (without "files") and the files it names
node scripts/one-pack.mjs pack folder/ -o pagoda.one4d

node scripts/one-pack.mjs inspect pagoda.one4d   # parts, levels, offsets, alignment
node scripts/one-pack.mjs verify pagoda.one4d    # CRC-32 and SHA-256 of every entry
node scripts/one-pack.mjs unpack pagoda.one4d -d out/
```

A container over 4 GB comes out as ZIP64 (version 0.2), written to disk
piece by piece; `inspect` and `verify` read it by range. Tried with a
4.6 GB container of three parts (two of 2.2 GB, one past the 4 GB mark):
`one-pack verify`, Python's `zipfile` and the worker's check, `unzip -t`,
and `one-check-url.mjs` over HTTP ranges all read it.

## COPC point clouds

A `points` part that is a COPC file (`.copc.laz`: LAZ 1.4 with its octree
inside) is read node by node, by range, from the container itself: the
COPC header and the whole hierarchy first, then the octree nodes the
camera needs. Each frame the viewer picks the nodes by their spacing on
screen (`viewer.pointCloud.copcScreenSpacing` pixels, 2 by default), the
coarsest first, within the point budget (`viewer.pointCloud.maxPoints`):
fine detail where the camera looks and is close, coarse levels elsewhere,
loaded as the camera moves (four nodes at a time, decoded in a Web
Worker); nodes out of view are hidden and, above 1.5 times the budget,
released, the longest unused first. The writer keeps `.copc.laz`
stored, so a node is a range of the `.one4d`; a file opened from this
device is sliced the same way. A `.copc.laz` opened on its own (by URL or
from the device) is read the same way. Decoding uses laz-perf's
`ChunkDecoder` (`viewer/pointcloud-copc.js`); point formats 6, 7 and 8.

```json
"parts": [{ "id": "scan", "kind": "points", "role": "primary", "path": "points/scan.copc.laz" }]
```

## Paged splats

A `splats` part that is a `.rad` (Spark's level-of-detail tree of
Gaussian splats, what the worker builds from an upload) is paged as a
`.rad` on a server is: Spark reads its header, then its chunks of 64 000
splats by range - the coarse root first, finer chunks where the camera
looks - here from the container itself. The writer keeps `.rad` stored,
so a chunk is a range of the `.one4d` (or of a file from this device).
Spark fetches by URL, so the viewer gives it one that is answered in the
page, never on the network (`viewer/one/one-range-url.js`): each fetch
becomes a read of the container. A `.rad` is not in the stream that
brings one.json (`?oneRead=stream`), as COPC is not. A deflated `.rad`,
or another splat format, is read whole.

```json
"parts": [{ "id": "capture", "kind": "splats", "role": "primary", "path": "splats/capture.rad", "lighting": "splats/capture.rad.light" }]
```

## Volumes, images and sounds

A part of kind `volume` (a CT or microscopy stack: NRRD, NIfTI, MetaImage,
MRC, TIFF, LIF, LSM, DICOM, an OME-Zarr), `image` (a 2D image: PNG, JPEG,
WebP, AVIF, GIF, BMP) or `audio` (WAV, MP3, Ogg, Opus, FLAC, M4A) is the
main content of a file without 3D parts: the viewer opens it as it would
open that file on its own, with the same tools (the volume window, the
image window with its histogram, the sound with its spectrogram), read
from the container. With 3D parts shown, such parts are kept but not
opened: sounds and photos beside a model belong to the `scene`.

- A volume of several files keeps them in the folder of its `path`: a
  MetaImage or NRRD header and its data file, the other files of a DICOM
  series, the other slices of a TIFF or image stack.
- An OME-Zarr is a folder too; its `path` names its `.zattrs`
  (`volume/core.ome.zarr/.zattrs`), or for Zarr 3 its `zarr.json`. Its
  chunks are read one by one from the container, only those the view needs,
  as from a server (a shard of a Zarr 3 array is read whole, once).
- Several `image` parts are one set, the primary one shown first.
- `one-pack.mjs pack --volume scan.nrrd`, `--image photo.jpg` (repeated:
  a set), `--audio bell.ogg`.

```json
"parts": [
  { "id": "ct", "kind": "volume", "role": "primary", "path": "volume/amphora.nrrd", "label": "Amphora, CT" }
]
```

## Tiles and Potree clouds

A part of kind `tiles` (a 3D Tiles tileset: `tileset.json` and its
tiles, b3dm, pnts, glb...) or `points` naming a Potree 2 `metadata.json`
(with its `hierarchy.bin` and `octree.bin`) is shown by the viewer's
streaming renderer, as from a server: only the tiles, or the octree nodes,
the camera needs are read from the container - a node of `octree.bin` is
a range of the file, as the writer keeps `octree.bin`, `hierarchy.bin`
and `.copc.laz` stored (never deflated) for that. For photogrammetry too
big to read whole (Malbork Castle), `scripts/one-tile.mjs` cuts a GLB into
a tileset and packs it as one file:

```sh
node --max-old-space-size=16000 scripts/one-tile.mjs model.glb -o model.one4d
```

The triangles are split in space, four ways a level; the leaves are the
model's own triangles with their textures at full resolution, the tiles
above the same places simplified, each with its own piece of the textures
in an atlas. Cut edges are kept, so neighbours of different levels meet.
Textures that repeat cannot be cut: each is written once a size, as a
WebP file in `tiles/textures/`, which every tile that uses it names as an
outside image (`../textures/0000.webp`); the viewer reads it once and
draws every such tile from one texture on the graphics card. The Wołpa
synagogue, mostly such textures, went from 16.1 MB (a copy in every
tile) to 7.6 MB; still, *Outside first, inside later* suits a building
drawn by hand better. Instances (`EXT_mesh_gpu_instancing`) become
triangles of their own; a skinned or animated model is cut as it stands
at rest, its animations left out; KTX2 textures are decoded first
(three.js' BasisU transcoder), which costs a generation of their quality.

`--gltfpack /path/to/gltfpack` makes the tiles' textures KTX2 (BasisU): a
bigger file, but about a third of the graphics memory. Textures that
repeat are shared as KTX2 too (`tiles/textures/0000.ktx2`): gltfpack makes
each from the texture alone, and packs the tiles without them, keeping
their materials' extras (`-ke`, where the link waits) and texture
coordinates (`-kv`, as floats: `-vtf`); the tool links them in after as
outside images of `KHR_texture_basisu`. The viewer reads such an image the
way it reads the tiles - from inside the `.one4d` too - and transcodes it
once for every tile that names it (`viewer/tiles-outside-files.js`, as it
does any outside KTX2 image of another tiler's tiles).

gltfpack's ETC1S shifts the dark colours of a photo towards purple - the
darkest shadows of Malbork Castle: on a photo darkened to shadow, 2 to 4
levels of 255 on a fifth of the pixels, whatever the quality level,
against none with UASTC. Two ways round it: `--uastc` makes every texture
UASTC (gltfpack's `-tu`), about twice the size; `--etc1s-correct` keeps
ETC1S and encodes each colour texture (base colour, emissive) twice: the
first encoding is read back, the mean error of each channel taken in 16
bands of brightness (at most 24 levels), and that steady shift taken off
the image before the second encoding - for twice the time on textures.
Only the steady shift: the first version took off each pixel's error,
which is mostly block noise the second encoding does not repeat; on
Pagoda that left the dark places leaning the other way (-0.45 levels of
purple against +0.51) and the error half as large again (PSNR 39.5 dB
against 42.5). (The tests run the tool's side of this with a stand-in for
gltfpack, `tests/fake-gltfpack.mjs`.) `scripts/ktx2-colour-shift.mjs`
measures it: given the same model tiled with ETC1S, with `--etc1s-correct`
and with `--uastc` (the last, the reference), it prints for each KTX2 file
the mean shift of each channel in the dark places and how far they lean
to purple. Normal maps are UASTC either way, the same in all three.

Malbork Castle (4.3 million triangles, six 8192 px textures, 272 MB as the
original GLB) becomes 213 tiles on five levels: 224 MB with KTX2 textures
in 252 s (on 20 threads), 161 MB with WebP in 132 s. With KTX2, read from
this computer, drawn in software (one run): shown after 2.3 s and 23 MB
against 15 s and 272 MB for the GLB; 122 MB read after a walk from the
whole castle to a roof close up, which looks as in the original (the
darkest shadows a shade purple: ETC1S, above), 0.4 GB of tiles in memory. WebP tiles
held 1.4 GB there; `viewer.tiles.memory` (docs/viewer-settings.md) is
1500 MB on a desktop, 400 MB on a phone.

A tileset of another tiler (e.g. Obj2Tiles, Cesium's) is packed as a
folder, its manifest naming it:

```json
"parts": [{ "id": "castle", "kind": "tiles", "role": "primary", "path": "tiles/tileset.json" }]
```

A glTF tile's outside images (PNG, JPEG, WebP, AVIF) and buffers are read
from the container as the tiles are (`viewer/tiles-outside-files.js`);
outside KTX2 images are not. A file shown this way has that one part
(with a scene manifest and its files beside it).

## In the repository

The server takes a `.one4d` as it is: `worker/one4d.py` checks the
container, the manifest and every file's SHA-256 (a damaged file is
refused with the reason), makes the preview the main thumbnail and the
container's `views` the others (`<name>_side0.png` … `_top.png`, as its
renders of other models are named), and fills the
model's metadata (name, author, licence, date, place, description, type,
unit) from `title`, `units` and `metadata` - `creator`, `rights` (a
Creative Commons URL becomes the licence, other text the copyright line),
`date`, `location`, `description`, `type` - unless the uploader's form
gave it. The viewer reads the file by range from `/files/`.
A container without some of the views (an older file, one packed without
them) gets them from the viewer that uploaded it: once the model is shown
in full quality, it renders those missing and saves them to the model
(`completeUploadThumbnails`, `viewer/editor/thumbnail-capture.js`). The
server cannot render them itself: Blender reads neither the KTX2 textures
nor the meshopt geometry such files hold.

A `.one4d` packed in a `.zip` (a download, a folder zipped with the GLB
it was made from) is the model: the worker takes it before any other
model in the archive (`find_model_file`; not macOS's `__MACOSX/._` copies),
the upload window fills the form from its `one.json` - read from the
start of the entry, a deflated one inflated only that far
(`findOneInZip`, `viewer/one/one-container.js`) - and the viewer opens it
when the `.zip` is opened from the disk.

In the viewer, **Save .one4d to the repository** (next to *Save as
.one4d*, where models can be uploaded) sends the container it builds to
the server as an upload, the metadata form filled from it (with
accounts, a logged-in user may make it **private**, as in the upload
window); a model opened
from the repository takes its stored metadata into `one.json` the other
way (`viewer/one/one-model-metadata.js`). A `.one4d` chosen in the upload
window fills the form the same way.

Every model converted to a GLB gets a `.one4d` beside it too
(`worker/one4d_build.py`, `scripts/one-refine.mjs --clusters-above
1000000`): a coarse level and a refinement of the whole model, or, from a
million triangles on, meshlets. The viewer opens `<model>.levels.one4d` instead
of `<model>.glb` when it is there (`viewer.progressive.one4d`, `?one4d=0`
to skip it); the GLB stays the model the repository keeps and gives for
download. A refinement keeps the faces in their order, so annotations made
on the GLB stay on the same faces; on meshlets the faces are found
through the `.onemesh`'s face map (above).
See worker/README.md, "Levels of detail in a .one4d".

### Checking a server

Whether a server and what stands before it (nginx's 1 MB cache slices,
`docker/nginx.conf`; Cloudflare) give a `.one4d` as the viewer reads it:

```sh
node scripts/one-check-url.mjs https://example.org/files/<job>/model.one4d \
    [--header "Cookie: ..."] [--parts 3] [--max-bytes 8000000]
```

It asks for ranges as the viewer does and checks that each is answered
with 206 and the right `Content-Range`, never compressed on the way (a
`Content-Encoding` would move every offset), the same bytes across a
slice boundary and when asked again (and whether a cache answered: the
`cf-cache-status` and `X-Cache-Status` headers), the end of the file
(`bytes=-1024`, the ZIP's directory) and 416 past it; then opens the
container by range and checks its files against the SHA-256 in
`one.json` (one too large for `--max-bytes`: by ranges at its start and
end). Exit status 1 on a problem; warnings (a cache that missed, no
`ETag`) do not fail it.

Checked on the deployed server (explora4d.eu, Cloudflare before nginx),
2026-12-09: the examples (`/viewer/examples/pagoda/*.one4d`, four files)
and an uploaded container (`/files/<job>/…one4d`, 218 MB) pass. Ranges
are answered with 206, uncompressed, the same bytes across the slices and
the file's end. An uploaded file is cached by Cloudflare (`max-age` 30
days: `HIT` the second time). The examples are `no-cache`, so they come
from Cloudflare's cache once nginx says they have not changed
(`REVALIDATED`). A 206 from Cloudflare carries no `Accept-Ranges`; the
script asks for it with a `HEAD`.

## What this version does not do yet

- A part over 2 GB is held whole in memory by the writer, and a browser
  holds the whole container while it writes it: a container over 4 GB is
  made with `one-pack.mjs` (it writes the file piece by piece) from parts
  that each fit in memory. Read, such a container is read by range like
  any other.

## The example: the Pagoda in one file

`viewer/examples/pagoda/Pagoda.one4d` (7.2 MB), built by
`node scripts/build-pagoda-one.mjs`, holds:

- `pagoda` - today's model, two levels (the conversion's preview, the full
  Meshopt + KTX2 model);
- `pagoda-4d` - the 4D model (eleven stages 1615-2025), with a coarse level
  made by the script (simplified, deduplicated, Meshopt, 256 px textures);
- `scan` - a laser scan of today's pagoda, synthetic (150,000 points
  sampled from the model with its texture colours), LAS 1.2;
- the scene: the 4D timeline with a last stage, 2026, showing today's model
  and the scan; the certainty scale and assessed annotations; the night
  tour; the bell and the room's acoustics; the monitoring table; the
  measurements; the place and the sun - and their files in `res/`.

`viewer/examples/pagoda/Pagoda_4D.one4d` (2.7 MB,
`node scripts/build-pagoda-one.mjs --4d`) is the 4D model alone: its two
levels and its timeline - the quick look, on a phone too.

`viewer/examples/pagoda/Pagoda_Inside.one4d` (3.3 MB,
`GLTFPACK_BIN=/path/to/gltfpack node scripts/build-pagoda-one.mjs --inside`:
the halves packed by gltfpack from the JPEG model, KTX2 textures) is
today's model outside first (*Outside first, inside later*): the preview,
then the outside in full detail (87% of the triangles, 2.45 MB - the whole
model is 3.14 MB), then the inside - the altar, pillars and coffered
ceiling, the floors and stairs, 0.16 MB more - once the outside is in, as
soon as the camera goes inside, or when a section cuts the model. The
pagoda is mostly outside, so it gains little: it shows how the inside
comes.

`viewer/examples/pagoda/Pagoda_Variants.one4d` (2.8 MB,
`node scripts/build-pagoda-variants.mjs`) holds two reconstructions of the
top roof and finial (an invented story: burnt in 1886) as *Reconstruction
variants*: after a print of 1830 (the model's own top, certainty C) and
by analogy (a lower roof and a five-ring finial from the pagoda's
generator, certainty D), over the rest of the pagoda (A). Each is a
`.gltf` whose KTX2 textures are the body's files: a variant adds 0.1 MB,
read when it is shown or compared.

The example list offers them as "The One" in the Pagoda's group
(`manifests/pagoda-aim3d-local-one.json`, `-one-4d.json`,
`-one-inside.json`, `-one-variants.json` and `-compare-parts.json`,
manifests naming the files; the scene inside a file is applied after its
manifest, except the manifest's own `variants` and `compare`, which win
over the file's). `pagoda-aim3d-local-compare-parts.json` uses that to
compare parts of `Pagoda_Variants.one4d` in its own way: two groups (the
top roof and finial; the interior, shown or left out), the two tops side
by side in a split view, the certainty scale for its codes. Logo files:
`viewer/examples/one/`.

A point cloud part keeps the file's coordinates: the viewer's LAS reader
centres a cloud on itself, and the `.one4d` loader puts it back where the
file says.

## The examples of what else a file holds

`node scripts/build-one-features.mjs` builds three small files, each
opened from its manifest in the example list:

- `viewer/examples/pagoda/Pagoda_Features.one4d` (3.1 MB,
  `pagoda-aim3d-local-one-features.json`): the pagoda and a stone stele
  in front of it (an invented story), **signed** (the public key beside it,
  `Pagoda_Features.pub.jwk`; the key is made at each build). The stele
  **leans** from 1615 to today (`deformation`; the timeline opens at
  2025), its surface is **assessed by area** (`certaintyMask`: the
  surveyed shaft A, the top put back after a photograph C, a weathered
  edge not assessed), and the scene manifest has **two Scenes**: the
  pagoda with the stele, and the stele alone, close up, with its own
  camera and annotation.
- `viewer/examples/pagoda/Stele_Compare.one4d` (15 KB,
  `pagoda-aim3d-local-one-compare.json`): the stele as surveyed in 2025,
  **compared** with the survey of 2019, a `.one4d` inside it
  (`compare.model`), split by a divider.
- `viewer/examples/volumes/Amphora_CT.one4d` (0.6 MB,
  `volumes-aim3d-amphora-one.json`): the amphora's CT scan as a part of
  kind **`volume`**.

## The live log

While a `.one4d` loads, a thin bar at the top of the viewer shows the race
in one line (`viewer/one/one-log.js`; `?oneLog=0` hides it, × closes it;
on a phone it steps under the viewer's notices). Its arrow unfolds the log
of what happens in the background: every read of the file
(range or whole), each level built, the scene and the files it reads from
the container, the prefetch, and each level decision with its reason ("pagoda
84% of the view → level 1 (in memory)", "pagoda-4d hidden → stays at level
0"). The race: the `.one4d` (measured: when the model is usable,
when every part has its level) against the same content as ordinary files
(each part's finest level, the scan, the scene's files), estimated from
this connection's speed as the browser's Resource Timing measured it on the
`.one4d`'s own requests. Parts the timeline hides keep their level until
they show.

## Saving from the viewer

*File → Save as .one4d* (`Viewer.exportOneContainer()`, `viewer/one/one-export.js`)
writes the model shown with all the viewer knows about it:

- the model file as it was opened - a GLB with its `<name>.preview.glb`
  as a coarser level when the server has one; a point cloud or splats as
  they are (splats with their `.light` volume); other mesh formats as the
  GLB three.js exports from the scene. A `.one4d` keeps its parts;
- the scene as an AIM3D manifest (`meta/scene.json`): annotations, views,
  cameras, lights, materials, looks, clipping, measurements, timeline,
  certainty, tour, sounds, photos, data, surroundings, sun, weather...;
- **the files that scene links to**, fetched into `res/` and the links
  rewritten: sounds, historical photos, data tables, the GeoJSON of an old
  map, thumbnails, the environment map, shared metadata. The viewer's own
  settings (`AIM3DViewer.viewer`: credits' logos, links, services) belong
  to the deployment and stay out. A file that cannot be fetched stays a
  link, and the viewer says so;
- reconstruction variants, those added from a file as parts of their
  own (see *Reconstruction variants*);
- the building properties of a converted IFC model; a picture of the
  view (`meta/preview.webp`); the model from every side (`views`,
  `meta/views/<view>.webp`, 512 px, about 25 KB each); a provenance step
  ("export", date, source).

Opened again, such a file needs nothing from the server it came from.

A GLB that names files beside it (textures, buffers by `uri`) is made
whole: they are fetched and put inside it. One that cannot be had stays a
link to its full address, and the save says so. `one-pack.mjs pack` does
the same (a `.gltf` given with `--mesh` gets its files next to it), and
`verify` warns of a model that names files the container does not hold.

## The viewer's capabilities and the format

What the viewer can show or do, and where it lives in a `.one4d`.

| Capability | In the format | Status |
|---|---|---|
| Meshes (glTF, and everything converted to it) | `parts[kind=mesh]` | ✓ |
| Progressive loading (`.preview.glb` first) | a part's `lods` | ✓ any number of levels, chosen by the size on screen (or `geometricError`) as the camera moves; a level may refine the one before (`.oneref`), not replace it; meshlets (`.onemesh`) streamed by the camera |
| Point clouds (LAS/LAZ) | `parts[kind=points]` | ✓ whole file; COPC streamed by the camera, by range from inside the container |
| Streamed point clouds (Potree 2, 3D Tiles from the server) | - | ✗ thousands of files; a COPC part is the way in |
| Gaussian splats (SPZ, SPLAT, KSPLAT, SOG, PLY) and their lighting volume | `parts[kind=splats]`, `lighting` | ✓ |
| Paged splats (`.rad`, read by range) | `parts[kind=splats]` | ✓ paged by Spark, by range from inside the container |
| BIM: IFC element properties | a part's `properties` | ✓ |
| Annotations, views, cameras, lights, materials, looks (shading, raking light, AO...), clipping, measurements, tour | `scene` | ✓ |
| Timeline (4D) | `timeline` (stages naming parts) or the scene's `AIM3DViewer.timeline` (stages naming nodes); a part's `deformation` | ✓ parts by stage; a mesh's shape over time as a vertex animation texture |
| Level of Certainty | `certainty` scale, parts' and variants' `certainty`, the scene's assessed annotations | ✓ parts, variants and annotations in the certainty view; per-surface masks (`certaintyMask`) |
| Sounds in the scene, narrated annotations, room acoustics | `scene` + files in `res/` | ✓ |
| Historical photos | `scene` + `res/` | ✓ |
| Live data tables | `scene` + `res/` (a snapshot) | ✓ a snapshot; a live table stays a link on purpose |
| Surroundings (old map GeoJSON, water), sun, weather, location | `scene` + `res/` | ✓ map tiles (XYZ) stay links |
| Environment map (HDR) | `scene` + `res/` | ✓ |
| Descriptive metadata, provenance, rights | `metadata`, `metadata.record` (JSON-LD), the scene's metadata | ✓ |
| Reconstruction variants, their comparison | `variants` (items naming parts), `compare` | ✓ a variant's parts read when it is shown or compared |
| Several scenes of one manifest, comparisons with another model | the `scene`'s Scenes; `compare.model` | ✓ a scene picker, each Scene's parts; another `.one4d` compared as a variant |
| Volumes (CT, microscopy, DICOM, OME-Zarr) | `parts[kind=volume]` | ✓ opened by the viewer's own readers from the container; an OME-Zarr chunk by chunk |
| Audio files and 2D images as the main content | `parts[kind=audio]`, `parts[kind=image]` | ✓ images as a set |
| Thumbnails | `preview`, `views` | ✓ the preview and the model from every side (the server's set of views) |
| Live link (a shared session) | - | not a file's matter: a session follows the file |

See [the measurements](one-format-benchmarks.md) for what the format
gains (and costs) when a model is opened over a network.

## Related formats

glTF 2.0 (meshes, materials, animation), 3D Tiles 1.1 and I3S/SLPK
(levels of detail for large scenes), COPC (point clouds with levels of
detail), USDZ (a stored, 64-byte aligned ZIP: the model for this
container), E57 (scans). The One keeps their content as it is and adds the
time axis, the certainty and the provenance of one object.
