# 2D images

The viewer opens 2D images the way it opens models: dropped on it, from the
upload panel, by URL or from the example list. It can open one image, or a
set of them:

- **one image**: JPEG, PNG, WebP, AVIF, GIF or BMP; a TIFF of one page
  or a pyramidal TIFF ([below](#tiff)); a PTM or an RTI, relit
  ([below](#relit-images-ptm-rti));
- **a set**: a `.zip` of images, several images dropped together (in
  natural name order: `img2` before `img10`), or an IIIF Presentation
  manifest of images ([below](#a-manifest-of-images-iiif-presentation-3)).

A `.zip` of slices, as micro-CT software exports them, stays a volume
([conversion](conversion-pipeline.md), `viewer/image-slices-reader.js`).
Slices are recognised in two ways: a SkyScan reconstruction log
(`*_rec.log`) next to them, or at least 8 images of one kind in one folder,
grey and all of one size (the first, the middle and the last are checked).
Any other `.zip` of images is a set.

Examples are under *Images (2D)* in the example list, in
`viewer/examples/images/`. They are made by
`scripts/generate-image-samples.py`, so they can be shared freely:

- `inscription.png`: a worn carved inscription, 300 dpi;
- `rock-art.jpg`: faded red ochre figures on rock, with EXIF and a made-up
  GPS position;
- `manuscript.jpg`: a faded page;
- `images-set.zip`: the three of them as a set.

## What is shown

The image is a plane in the scene, seen straight on (`viewer/image2d.js`).
A drag moves it and the wheel zooms; the camera does not turn, and the
ground is hidden. When the file gives its resolution (DPI: the JFIF
density, the EXIF resolution, PNG's `pHYs`), the plane is the image's real
size in metres, so the ruler measures the object: a 300 dpi scan measures in
centimetres. Without it, one scene unit is one pixel. Transparent pixels
show over a checkerboard.

Images larger than the GPU's texture size (at most 8192 pixels across) are
shown scaled down. The panel says at what size. A larger image is shown
whole, at full resolution, from an IIIF image service (below).

## Large images: IIIF image services (deep zoom)

An image served by an IIIF Image API service (version 2 or 3: an image
server such as IIPImage, Cantaloupe or a museum's, or a static set of tiles)
is opened by its `info.json`: by URL, from the example list, or from a
manifest whose Image has the service (`viewer/IIIF/image-service.js`).

- **First** the whole image, at most 1024 pixels across: a size the service
  lists (a static set holds only those), the server's own `!1024,1024`
  (level 1 and above), or the coarsest tile. The statistics (histogram,
  auto levels, equalisation, the decorrelation stretch) are this image's.
- **Zoomed in**, the tiles of the level the screen needs, of the part in
  view: each a plane of its own over the image, with the same shader and
  the same settings, so every tool and the comparison line work on them.
  A coarser level's tiles stay until the finer ones are in. At most 96
  tiles are shown and 320 kept; 6 are requested at a time.
- The ruler measures in the image's pixels: an IIIF service gives no
  resolution.
- A filter that reads neighbouring pixels (sharpen, relief, edges) sees a
  tile's edge as the image's: a faint seam may show there.
- **Save the image (PNG)** saves the whole image at the size it was read
  (1024 across), not the full resolution.

The panel gives the full size ("tiles to full resolution as you zoom in")
and the service: its address, its version and its level.

In a manifest the body is the Image with its `service`
(`ImageService3`, or `ImageService2` with `@id`); its `id` is what a viewer
without the service shows. A manifest saved from the viewer writes both:

```json
{ "id": "https://example.org/iiif/map/full/max/0/default.jpg", "type": "Image",
  "format": "image/jpeg", "width": 4096, "height": 3072,
  "service": [{ "id": "https://example.org/iiif/map", "type": "ImageService3", "profile": "level0" }] }
```

The example, *Survey map, deep zoom* in *Images (2D)*, is a static set:
`viewer/examples/images/iiif/survey-map/` (4096 × 3072, tiles of 512,
levels 1 to 8, 2.2 MB), made by `scripts/build-iiif-tiles.py`. Its field
numbers and areas only read zoomed in. The script also cuts any image into
such a set, served by any web server:

```bash
python3 scripts/build-iiif-tiles.py --source big.tif --out site/iiif/big \
  --id https://example.org/iiif/big
```

Without `--id` the service's id is `.`: the viewer reads a relative id
against `info.json`'s own address, so the folder works wherever it is
served (other viewers want the full address). The example manifest
*Survey map - IIIF image service, deep zoom* opens it sharpened, with auto
levels, against the original.

*Survey map - a tour of its details* (`images-aim3d-survey-map-tour.json`)
is a tour of six stops: the whole sheet, the cartouche, a field's number
and area, the hatched woods, the river and the grid's figures. Each stop
is a comment with a view zoomed in on its detail, where only the
full-resolution tiles make it legible; the tour starts on its own. Both
manifests are written by `scripts/build-media-manifests.py` (the image's
pixel `(px, py)` is at `x = px - 2048, y = 1536 - py` in the scene).

On a 2D image, the comments' numbered markers keep their size on the
screen (a fraction of the view's height), rather than a size in the scene:
zoomed in on a detail of a map thousands of pixels across, a marker sized
for the whole image would cover it.

## TIFF

A TIFF is a 2D image unless it holds a stack of planes, which stays a
volume ([conversion](conversion-pipeline.md)): an OME-TIFF or ImageJ stack of several Z
planes, slices one file each, or pages all of one size
(`viewer/tiff-image.js`, `viewer/tiff-reader.js`).

- **One page**: read whole (geotiff.js: every compression, BigTIFF, tiles
  or strips), at most the size of a texture; larger ones as a pyramid,
  below, from their one level.
- **A pyramid**: the image and its reduced copies - the pages after the
  first (GDAL, libvips, slide scanners) or the first page's SubIFDs
  (OME-TIFF). Shown as an IIIF service is: the whole image 1024 across
  first, then tiles of 512 of the level the zoom needs, each read from the
  nearest level above it - from the File, or by HTTP range requests, only
  the TIFF's tiles or strips under it.
- **Pixels**: 8-bit RGB, grey, palette, YCbCr, CMYK and CIELab as they are;
  16-bit, 32-bit and float values mapped to 8 bits between the extremes of
  the whole image read first (0.05 % left out at each end), the same for
  every tile.
- The resolution (`XResolution`) gives the ruler its scale, as a PNG's.
- In a manifest it is an `Image` of `image/tiff`; a TIFF in a set is shown
  as an image too.

The examples, made by `scripts/build-tiff-samples.py`: `survey-map.tif`
(the survey map as a JPEG pyramid of four levels, 2 MB, its tiles read by
range) and `scan-16bit.tif` (a page of 16 bits, 600 dpi).

## A manifest of images (IIIF Presentation 3)

A IIIF Presentation 3 manifest (or 2) of Canvases painted with images and
no Scene - a book, an album, a series of photographs - opens as a set
(`viewer/IIIF/image-manifest.js`): a Canvas an image, its label the
image's name, its thumbnail the filmstrip's. An Image with an image service
is shown from its tiles (its `info.json` read when it is shown; its file if
the service fails), any other by its file, a TIFF as above. Relative ids
are read against the page, as a 3D manifest's.

The example, *Images as a set: deep zoom, TIFF* in the IIIF manifests
(`viewer/manifesto/examples/images-iiif-album.json`): the survey map from
its service and as a pyramidal TIFF, the inscription and the rock art.

## Relit images (PTM, RTI)

Reflectance Transformation Imaging keeps a surface photographed under many
lights as a few numbers a pixel, from which the image under any light is
computed: raking light brings out worn inscriptions, tool marks, coins and
seals. Read (`viewer/rti-relight.js`):

- **PTM** (Polynomial Texture Maps), `PTM_FORMAT_LRGB` (a luminance
  polynomial and a colour) and `PTM_FORMAT_RGB` (one a colour); not the
  JPEG-compressed variants.
- **RTI** of hemispherical harmonics (HSH, from RTIBuilder), 4 or 9 terms
  (orders 2 and 3).

The image is relit on the graphics card into the texture every tool works
on: the filters, the comparison, the histogram (again once the light
rests) and *Save the image*. The panel's **Light** section has a disc to
drag it on (the centre lights from straight above, the rim rakes; arrow
keys turn and raise it, Shift by 10°), and its direction and height as
sliders. `AIM3DViewer.image` keeps them: `lightAzimuth` (degrees, 0: the
right, 90: the top) and `lightElevation` (degrees above the surface).

The examples, made by `scripts/build-rti-samples.py` (a synthetic seal
with raised letters, its coefficients fitted to 64 renders): `seal.ptm`
and `seal.rti`, and the manifest *Worn seal - relit under raking light*.

## The tools

The toolbar's image button opens the *Image* window
(`viewer/editor/image-panel.js`). Every setting works on the GPU (the
plane's shader), so it applies at once:

- **histogram**: red, green, blue and luminance, of the image as it is,
  linear or logarithmic (`log`: the small counts show too), each channel
  shown or hidden (`R G B L`);
- **black and white points**: dragged on the histogram (the nearer one is
  taken; arrow keys move the one taken last, Shift by 10; a double click
  resets them). What is darker than the black point is black, brighter
  than the white point white, and the range between them is stretched to
  the whole. **Auto** sets them from the histogram: the darkest of the
  channels' 0.5th percentiles and the brightest of their 99.5th, so the
  colours keep their balance; ↺ resets them;
- **adjust**: brightness, contrast, gamma, saturation; one **channel**
  alone (red, green, blue, or the luminance as grey);
- **auto levels**: each channel stretched from its 0.5th to its 99.5th
  percentile to the full range. For a dull or faded photograph;
- **equalise the histogram**: the luminance spread evenly over the range.
  For faint writing and low contrast;
- **invert**: a negative, for glass plates and film;
- **sharpen**: an unsharp mask;
- **relief**: the image embossed in a light direction that can be chosen.
  For worn inscriptions, tool marks, coins and seals. It is what a raking
  light does to a 3D model, done on the photograph;
- **edges**: Sobel edges;
- **decorrelation stretch**: the colours turned onto their principal axes,
  each stretched to the same spread, then turned back (as DStretch does).
  Faint pigments come out in strong colours: rock art, faded ink, a
  palimpsest. On a JPEG it also brings out the compression's blocks;
- **false colour**: the luminance through a colour map (inferno, viridis,
  turbo), so small differences in brightness show as hues;
- **compare**: the original, in a loupe that follows the cursor (a finger:
  where it touched), a little magnified (1× to 4×, 1.5× at first), or left
  of a line dragged across the image;
- **reset**, and **save the image (PNG)**: the image as shown, at the
  pixels it is shown in, without the loupe or the comparison line.

The order is fixed: sharpen, black and white points (the histogram is the
original's), decorrelation stretch, auto levels, equalisation,
channel, brightness, contrast, gamma, saturation, relief, edges, invert,
false colour.

The window also says what the file is:

- its name, format, pixels and bit depth;
- its resolution and real size;
- its tags: title, description, author, copyright;
- the camera's data: date, camera, lens, exposure, aperture, sensitivity,
  focal length;
- its GPS position (`viewer/image-metadata.js`: EXIF in JPEG, PNG `eXIf`
  and WebP; PNG `tEXt` / `iTXt`).

## A set

- **The filmstrip**, over the top of the scene, holds the thumbnails, with
  the one shown marked, ‹ › and the position (`2 / 12`).
  <kbd>←</kbd> <kbd>→</kbd> (or <kbd>Page Up</kbd> <kbd>Page Down</kbd>)
  step through the set, and <kbd>Home</kbd> <kbd>End</kbd> go to the first
  and the last image.
- **The grid button** shows all the images at once, as a contact sheet. A
  click opens an image, and <kbd>Escape</kbd> closes the grid.
- **The settings** are the set's: the next image is shown the same way, to
  compare the photographs of a series. An image of another size or
  resolution is framed again.

## In a manifest

A manifest's scene can show an image: its painting annotation's body is an
`Image` (`{ "id": ".../rock-art.jpg", "type": "Image", "format":
"image/jpeg" }`). `AIM3DViewer.image` keeps the tools' settings that are
not the defaults, e.g. `{ "dstretch": true, "compare": true, "split": 0.35 }`
([AIM3DViewer-schema.md](../viewer/manifesto/AIM3DViewer-schema.md)). A
manifest saved from the viewer writes both.

A set saved in a manifest stays a set: each image is a `Canvas` beside the
scene, painted with its `Image` (with its image service, when it has one),
as a manifest of images has them; the scene shows the first, and
`AIM3DViewer.image.index` the one shown (from 0). Opened again, the viewer
finds the scene's image among the Canvases and shows the set, that image
and its settings. Only images with an address are written so: a set
dropped or from a `.zip` is saved as before, as the image shown.

The example manifests are under *Images (2D)* in the list of manifests:

- the inscription in relief;
- the rock art in a decorrelation stretch, against the original;
- the manuscript, equalised.

They are written by `scripts/build-media-manifests.py`. A `.zip` set
cannot be opened from a manifest yet.

## The worker

A single image uploaded is kept as it is, like the other formats the viewer
reads directly. No GLB and no thumbnails are made. A `.zip` of images
uploaded is converted to a volume as before (`worker/image_slices.py`); a
set of photographs is opened in the browser, dropped or by URL.

## Next

- RTI of other bases (PTM's JPEG variants, RBF and the WebRTI/Relight
  formats of tiles), and HSH of order 4.
