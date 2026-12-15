# DLF AIM 3D Viewer

A modern 3D viewer for web and Drupal integration built on three.js. This repo contains the viewer source code, build tooling, server-side helpers, and Drupal integration support.
The module was primarily created for viewing 3D data as a Drupal extension for a WissKI based repository. During development it became also possible to use as a standalone version to be integrated with more environments.
The Viewer is written in JavaScript, based on the three.js library for viewing 3D models and uses PHP/bash scripts for server-side operations.


## Quickstart (TL;DR)

### 🐳 Docker (recommended)

```bash
git clone <repo-url> && cd dfg_3dviewer
docker compose up --build
```

Open `http://localhost:3000` (test build) - `:3001` for dev, `:3002` for sandbox/drag-and-drop upload mode.

This is a fully working setup, including the full conversion pipeline (conversion to glTF/GLB, compression, and Blender-based thumbnail rendering) - no Drupal, Node, PHP or extra setup needed.

### Or, without Docker

```bash
git clone <repo-url> && cd dfg_3dviewer
pnpm install   # pnpm, not npm: the lockfile is pnpm-lock.yaml
cp viewer/viewer-settings-example.json viewer/viewer-settings.json
npm run dev:test
```

Open `http://localhost:1234` - viewer only, no conversion pipeline.

## What this repo contains

- `viewer/` - viewer runtime source, loaders, utilities, metadata handling, and UI
- `index.html` / `embed.html` - local demo and embed pages
- `ultra.html` - the ultralight viewer: a glTF / GLB model and nothing else (see [embedding](docs/embedding.md))
- `rollup.config.js` - build configuration for production and Drupal output
- `package.json` - npm scripts and dependencies
- `viewer/viewer-settings-example.json` - runtime viewer settings template
- `scripts/` and `php/` - helpers for model conversion, Blender rendering, and Drupal workflow
- `dist/` - generated build output (not committed in source)

## Documentation

The topics below used to live in this file; they now have their own page in [`docs/`](docs/):

- [Minimal local setup, npm scripts, build/packaging, Tauri app](docs/development.md)
- [Installing the Drupal module](docs/drupal.md) - the clone, conversion (local scripts or the worker container), the settings form and which addresses take a port
- [Standalone Docker setup](docs/docker.md) - profiles, `scripts/docker.py`, static export, uploads/accounts, blue/green deployment (`scripts/bluegreen.sh`)
- [Admin panel setup](docs/admin-panel.md)
- [Server-side conversion and rendering](docs/conversion-pipeline.md) - pipeline, supported conversion inputs, script flags/env vars
- [`viewer-settings.json` explained](docs/viewer-settings.md)
- [Branding](docs/branding.md) — a client's name, logo, colours, favicon and addresses from settings; client profiles (`clients/<id>/`, `BRAND=<id>`)
- [Using/embedding the viewer](docs/embedding.md) — embed markup, `embed.html` parameters, the ultralight `ultra.html`
- [Intro page](docs/intro.md) — `intro.html`: a point cloud gathering into the pagoda (the project's own model, `scripts/build-pagoda-examples.mjs`), then into the viewer
- [Publishing to production](docs/publishing.md) — what must be set before a release
- [Bug reports and error tracking](docs/error-tracking.md) — the "Report a bug" button, self-hosted GlitchTip
- [Audio files and sound](docs/audio.md) — WAV / Broadcast Wave, MP3, FLAC, Ogg, M4A: played with effects, drawn as a spectrogram landscape, with their tags and markers; sound sources in a model's scene (ambient, point, spot; IIIF `AmbientAudio` / `PointAudio` / `SpotAudio`); narrated annotations with captions in the guided tour; the room's acoustics - the sounds heard with the reverberation worked out from the model's geometry (auralization)
- [2D images](docs/images.md) — JPEG, PNG, WebP, AVIF, GIF, BMP, a single-page or pyramidal TIFF (deep zoom by range requests), IIIF image services, PTM / RTI relit on the GPU, one or a set (.zip, several dropped, an IIIF Presentation 3 manifest of images): levels, equalisation, relief, decorrelation stretch, false colour, before/after, saved as PNG; filmstrip and grid; measured in centimetres when the file gives its DPI
- [Live data](docs/live-data.md) — a table (CSV, JSON, a spreadsheet's link) drives the model: colours, labels and alerts on its parts follow the table as it changes, without loading anything again
- [Live link](docs/live-link.md) — cooperation mode, a shared session (everyone with the link sees the scene as one of them moves it; a phone as the remote control of a screen), the manifest followed (only what changed is applied), the model's file followed (saved again, it takes the old one's place)
- [The One (`.one4d`), draft](docs/one-format.md) — one file for a model: its levels of detail, point clouds, splats, timeline (4D), Level of Certainty and metadata, in a ZIP read part by part; saved from the viewer (File → Save as .one4d, or straight to the repository), uploaded and checked like any model; `scripts/one-pack.mjs` packs, inspects and verifies it; `scripts/one-refine.mjs` writes levels that refine one another (the full model not stored twice), or meshlets streamed by the camera (`--clusters`), and the worker writes one next to every converted model, which the viewer opens instead of the GLB; [measured](docs/one-format-benchmarks.md) with `scripts/one-bench.mjs`
- [Generated surroundings](docs/surroundings.md) — a typical setting (a settlement, fields, a forest) drawn schematically round a model from its kind, century and region; marked as generated, stored in the manifest as parameters
- [AI assistance](docs/ai.md) — optional Claude API help: validation explained, IFC questions, variants and paradata review, point cloud classification
- [`viewer/FUNCTIONS.md`](viewer/FUNCTIONS.md) — runtime function reference
- [`worker/README.md`](worker/README.md) — standalone conversion worker's API contract/configuration

## Supported 3D formats

| Format | Native | Converted to GLB |
|---|---|---|
| OBJ | ✅ | ✅ ¹ |
| DAE (COLLADA) | ✅ | ✅ ¹ |
| FBX | ✅ | ✅ ¹ |
| PLY | ✅ | ✅ ¹ |
| STL | ✅ | ✅ ¹ |
| IFC | ✅ | ✅ ² |
| WRL (VRML) | ✅ ³ | ✅ ¹ |
| USD / USDA / USDC / USDZ | ✅ ³ | ✅ ¹ ⁴ |
| 3MF | ✅ ³ | ✅ ⁵ |
| XYZ | ✅ | – |
| JSON | ✅ | – |
| 3DS | ✅ | – |
| PCD | ✅ | – |
| GLB / glTF | ✅ ⁶ | – |
| AMF | ✅ ³ | – |
| KMZ | ✅ ³ | – |
| VOX (MagicaVoxel) | ✅ ³ | – |
| LWO (LightWave) | ✅ ³ ⁷ | – |
| ABC (Alembic) | – | ✅ ¹ |
| BLEND | – | ✅ ¹ ⁸ |
| X3D | – | ✅ ¹ |
| GML | – | ✅ ¹ |
| STEP / STP | – | ✅ ⁹ |
| IGES / IGS | – | ✅ ⁹ |
| 3D Tiles (`tileset.json`) | ✅ ¹⁰ | – |
| Potree 2 (`metadata.json`) | ✅ ¹⁰ | – |
| LAS / LAZ (point clouds) | ✅ ¹² | Potree 2 / 3D Tiles ¹¹ |
| E57 (point clouds) | – | Potree 2 / 3D Tiles ¹¹ |
| Gaussian splats: SPZ / SPLAT / KSPLAT / SOG, PLY of splats | ✅ ¹³ | – |
| LIF (Leica microscope image stacks) | ✅ ¹⁴ | volume ¹⁴ |
| Zeiss CZI, Imaris IMS (microscope image stacks) | – | volume ¹⁴ |
| TIFF / OME-TIFF image stacks, Zeiss LSM, .zip of TIFF slices (microscopy, CT) | ✅ ¹⁴ | volume ¹⁴ |
| .zip of PNG / JPEG / BMP slices (micro-CT exports; voxel size from a SkyScan `_rec.log`) | ✅ ¹⁴ | volume ¹⁴ |
| NRRD / NIfTI (.nii, .nii.gz, .hdr + .img) / Analyze 7.5 / MetaImage (.mha, .mhd) volumes (CT, MRI) | ✅ ¹⁴ | volume ¹⁴ |
| MRC / CCP4 maps (.mrc, .rec, .ccp4) - cryo-EM, electron tomography | ✅ ¹⁴ | volume ¹⁴ |
| Industrial CT: Volume Graphics .vgi, Nikon .xtekct, each with its .vol (in a .zip) | ✅ ¹⁴ | volume ¹⁴ |
| DICOM series (.zip of a study, .dcm) - CT, MRI, micro-CT | ✅ ¹⁴ ¹⁵ | volume ¹⁴ |
| OME-Zarr by its address (…/scan.ome.zarr/) - OME-NGFF 0.4 (Zarr 2) and 0.5 (Zarr 3, sharded); raw, zlib, gzip, Blosc, Zstandard or LZ4 chunks; time series | ✅ ¹⁴ | volume ¹⁴ |
| Audio: WAV / Broadcast Wave, MP3, FLAC, Ogg Vorbis / Opus, M4A / AAC, WebM audio | ✅ ¹⁶ | – |
| 2D images: JPEG, PNG, WebP, AVIF, GIF, BMP, TIFF (one page, or a pyramid), PTM / RTI (relit) - one, or a set (.zip, several dropped, a IIIF manifest of images) | ✅ ¹⁷ | – |

> - ¹ via Blender (`scripts/convert.py`)
> - ² via `IfcConvert` (+ metadata export, see below)
> - ³ via a three.js loader
> - ⁴ needs a USD-enabled Blender build
> - ⁵ via `trimesh` (standalone worker)
> - ⁶ native target format. A GLB/glTF naming textures or buffers beside it (`"uri": "tex/wall.png"`) takes them from the files opened with it - dropped or picked together, its folder dropped, the same ZIP, or chosen together in the upload window - and gets them inside it (`viewer/local-resources.js`); what is not given is named in a warning, and the upload window does not send such a model
> - ⁷ untested, no sample file
> - ⁸ in progress
> - ⁹ via OpenCASCADE (`cascadio`, standalone worker)
> - ¹⁰ streamed level of detail via `3d-tiles-renderer`
> - ¹¹ converted to a streamed octree by the standalone worker: Potree 2 via PotreeConverter (default; keeps intensity and classification, read by HTTP range requests) or 3D Tiles via `py3dtiles`; a PLY without faces is treated the same way
> - ¹² loaded directly in a Web Worker (LAS 1.0-1.4 all point formats, decoded while downloading; LAZ point formats 0-3 with loaders.gl + laz-perf), shown progressively and thinned above `viewer.pointCloud.maxPoints`; convert large scans to 3D Tiles for full-resolution streaming - see [docs/point-clouds.md](docs/point-clouds.md)
> - ¹³ drawn with Spark (sparkjs.dev), downloaded with the first splat file; a PLY is read as splats when its vertices carry Gaussians (`f_dc_0`, `scale_0`, `rot_0`), and the worker keeps such a PLY as uploaded
> - ¹⁴ every Z stack becomes an 8-bit volume, drawn by ray marching - maximum intensity, translucent or surface - with per-channel colours and windows. Opened directly, the viewer reads only the stack shown, in a Web Worker (`viewer/lif-reader.js`, `viewer/tiff-reader.js`, `viewer/raw-volume-reader.js`, `viewer/dicom-reader.js`, `viewer/image-slices-reader.js`; from the disk, or by HTTP range requests; a `.zip` by URL that the repository has not converted is downloaded and opened as if dropped); the standalone worker (`worker/lif.py`, `worker/tiff_stack.py`, `worker/raw_volume.py`, `worker/dicom_series.py`, `worker/image_slices.py`) converts the file once, with a thumbnail - see "Image stacks (volumes)" in [`worker/README.md`](worker/README.md). Synthetic samples of every format: `viewer/examples/volumes/` (`scripts/generate-volume-samples.py`)
> - ¹⁶ not a model: the sound is played (with a filter, compressor and reverberation) and drawn as a spectrogram landscape with its waveform; tags and markers (WAV cue points, ID3 chapters, Vorbis chapters) are read from the file - see [docs/audio.md](docs/audio.md). Sample: `viewer/examples/audio/` (`scripts/generate-audio-samples.py`)
> - ¹⁷ not a model: a plane seen straight on, enhanced on the GPU (levels, equalisation, relief, edges, decorrelation stretch, false colour), at its real size when the file gives its DPI; a set browsed with a filmstrip and a grid - see [docs/images.md](docs/images.md). A `.zip` of grey CT slices stays a volume. Samples: `viewer/examples/images/` (`scripts/generate-image-samples.py`)
> - ¹⁵ in the viewer itself (`viewer/dicom-reader.js`): uncompressed, RLE, JPEG Lossless and 8-bit JPEG series, one multi-frame file; JPEG 2000, JPEG-LS and the rest by the worker (`worker/dicom_series.py`). CT is shown in Hounsfield units with the usual windows. Anonymise studies before uploading them
>
> Not added on purpose: VTK (its three.js loader is deprecated and scheduled for removal), LDraw (needs a separate parts library), 3DM (needs the extra `rhino3dm` runtime) and PDB/MD2/GCode/BVH (not general model formats). NRRD is read as a volume (above), not by the three.js loader.

There is also a pre-configured complete workflow to handle more file formats and allow to render thumbnails for entries. If an uploaded file is saved in one of the compression-supported formats, it is compressed on-the-fly and converted into GLB format and triggers automatic rendering (based on Blender utility). See [Server-side conversion and rendering](docs/conversion-pipeline.md) for details.

## Minimal Requirements

- uploaded files (3D models, textures, other sources) should be named like:
    - hyphens or underscores instead of spaces
    - no national characters such as symbols or spaces
    - uploaded archive should be named the same as input file and content should be placed directly in the archive (without subdirectories)
- upload all the sources needed for rendering. For example OBJ needs MTL files (if any) and textures uploaded too. If you want to do this, please place them inside a single archive.

## Tech Stack

**Client:** JavaScript, three.js, CSS, HTML, PHP, Drupal

**Server:** PHP, Drupal, bash, blender, Python (`ifcopenshell` for IFC metadata export)

## Features

- 3D file formats read directly: OBJ, DAE, FBX, PLY, IFC, STL, XYZ, PCD, JSON, 3DS, glTF/GLB, USD/USDA/USDC/USDZ, 3MF, AMF, WRL, KMZ, VOX, LWO, Gaussian splats (SPZ, SPLAT, KSPLAT, SOG, PLY);
- optional WebGPU renderer (`viewer.renderer` / `?renderer=webgpu`): node materials, ambient occlusion and post-processing as a TSL pipeline, section planes and area selection, falling back to WebGL where WebGPU (or the model) needs it;
- streamed level-of-detail models: 3D Tiles (`tileset.json` - b3dm, i3dm, pnts, glb; meshes and point clouds) and Potree 2 point clouds (`metadata.json`), with adaptive point size and Eye-Dome Lighting - directly opened LAS/LAZ/XYZ/PCD clouds too, with colouring by RGB, intensity, height or classification on the GPU, a class filter, profiles (cross-sections), GPU picking for measurements and point annotations;
- compressed glTF (Draco, Meshopt, KTX2/Basis textures) and progressive loading: a lightweight preview is shown first, then swapped for the full model (the Docker worker optimizes converted models with gltfpack);
- compression and rendering on-the-fly: OBJ, FBX, STL, DAE, PLY, ABC, BLEND, WRL, X3D, USD/USDA/USDC/USDZ, GLB, GLTF; the standalone worker additionally converts STEP/STP, IGES/IGS and 3MF (see [Server-side conversion and rendering](docs/conversion-pipeline.md));
- 3D viewer with orbit controls, zoom, and basic editor tools;
- changing lights properties and environment maps;
- standalone version | embeddable version | presentation mode | lightweight or full mode;
- loading archives (zip, rar);
- IIIF comliant metadata handling;
- metadata fetching and display integration
- saving/loading custom object's position, scale, rotation, lights, camera
- gallery generation and embedded preview UI
- face picking, ruler measurement, clipping planes, and material editing with 28 built-in material types (glass, wood, plaster, stone, metals, ...), saved with the model's settings
- *Prepare for publishing*: what would show in the renders and the saved view and should not (lying on its side, floating, out of frame, too dark, tools left on), with fixes - and hints by itself before saving and rendering
- render quality levels, offered by itself when the view stutters for a while or the model is too heavy for the device
- 4D timeline, reconstruction variants (alternative hypotheses, each with its Level of Certainty) and a comparison view of two variants or two years: a swipe divider or side by side
- view object's hierarchy and select groups by name
- historical photos laid over the model from the camera they were taken from (faded or swiped), lined up by hand and kept in the manifest; on a phone, also over the place itself through the camera, to compare then and now on site
- sun and shadows: the sun of the model's place on any day and hour, in the year of the 4D timeline
- VR and AR in the browser (WebXR): walk around the model at real size in a headset, or put it on a table or the floor through a phone; AR Quick Look on iPhone and iPad
- Gaussian splats (3D Gaussian Splatting captures) next to meshes: framed, measured and shown in VR/AR like any model
- fullscreen support and screenshot/thumbnail generation
- on a phone, the scene first: the page's header folded into one button in the corner, windows folded to their main setting (the surroundings' year, say), and the menus hidden behind a small handle on the screen's edge (a tap or a swipe; remembered on the device); the menus fade while the scene is turned with a finger
- Drupal/WissKI integration hooks
- adding watermark

## Example models

The Wołpa Synagogue, the viewer's main example and the intro's model (`viewer/examples/WolpaSynagogue*.glb` and everything made from it): *Volpa Synagogue (1929-1941) reconstructed by Katarzyna Prokopiuk* (Warsaw University of Technology), [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/): non-commercial use only, with the author named, under the same licence. See [viewer/examples/CREDITS.md](viewer/examples/CREDITS.md).

## Screenshots

![Functions and other features](https://i.postimg.cc/zHSkMWdh/image2.png)

![Main view](https://i.postimg.cc/qthxrWb4/image4.png)

![Gallery Set](https://i.postimg.cc/R3yGnv6W/image7.png)

![Gallery Preview Element](https://i.postimg.cc/xXF3W9P6/image1.png) 

![Gallery Preview Element 2](https://i.postimg.cc/TKPc7Kny/image6.png)

![IIIF-AIM3D Data Flow.png](https://i.postimg.cc/htwXZNCh/IIIF-AIM3D-flow.png)
