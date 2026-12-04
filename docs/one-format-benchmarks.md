# The One (`.one4d`): what it gains, measured

The same model delivered five ways and opened in the viewer, over three
throttled networks (`scripts/one-bench.mjs`). The model is the Pagoda
(`viewer/examples/pagoda/Pagoda-progressive.glb`, 3.14 MB, a GLB without
Meshopt or Draco) with its lighter preview (0.64 MB).

| Delivery | What the viewer does |
|---|---|
| GLB | downloads the model, shows it |
| GLB + preview.glb | what the viewer does today with a converted model: asks for `<name>.preview.glb` (HEAD), shows it, downloads the model, swaps it in |
| ZIP (deflated) | downloads the archive whole, unpacks it, shows the model |
| .one4d, stored | the preview and the model as two levels of detail in one file, read by range: `one.json`, then the coarse level, then the fine one |
| .one4d, deflated | the same, the parts deflated (they shrink by ~20%: the GLB is not compressed) |

## Results

Measured on 2026-11-28; median of 3 runs; times from the first request for the
model (the viewer's own start-up, the same for all, is left out). "Shown":
the viewer shows something of the model (`viewer.modelLoaded`); "Full": the
full model is shown (`fullModelLoaded`).

### fast (50 Mb/s, 20 ms)

| Delivery | Requests | Shown after | Bytes until shown | Full model after | Bytes in all |
|---|---:|---:|---:|---:|---:|
| GLB | 1 | 3.2 s | 3.14 MB | 5.2 s | 3.14 MB |
| GLB + preview.glb | 3 | 1.7 s | 0.64 MB | 6.7 s | 3.78 MB |
| ZIP (deflated) | 3 | 3.6 s | 2.42 MB | 5.7 s | 2.42 MB |
| .one4d, 2 LoD, stored | 3 | 1.6 s | 0.70 MB | 6.9 s | 3.85 MB |
| .one4d, 2 LoD, deflated | 3 | 1.5 s | 0.60 MB | 7.1 s | 3.01 MB |

### 4G (9 Mb/s, 85 ms)

| Delivery | Requests | Shown after | Bytes until shown | Full model after | Bytes in all |
|---|---:|---:|---:|---:|---:|
| GLB | 1 | 6.2 s | 3.14 MB | 8.3 s | 3.14 MB |
| GLB + preview.glb | 3 | 3.3 s | 0.64 MB | 10.7 s | 3.78 MB |
| ZIP (deflated) | 3 | 6.4 s | 2.42 MB | 8.6 s | 2.42 MB |
| .one4d, 2 LoD, stored | 3 | 3.2 s | 0.70 MB | 10.4 s | 3.85 MB |
| .one4d, 2 LoD, deflated | 3 | 3.3 s | 0.60 MB | 10.0 s | 3.01 MB |

### 3G (1.6 Mb/s, 300 ms)

| Delivery | Requests | Shown after | Bytes until shown | Full model after | Bytes in all |
|---|---:|---:|---:|---:|---:|
| GLB | 1 | 22.4 s | 3.14 MB | 25.2 s | 3.14 MB |
| GLB + preview.glb | 3 | 11.2 s | 0.64 MB | 33.3 s | 3.78 MB |
| ZIP (deflated) | 3 | 22.5 s | 2.42 MB | 25.1 s | 2.42 MB |
| .one4d, 2 LoD, stored | 3 | 11.1 s | 0.70 MB | 32.5 s | 3.85 MB |
| .one4d, 2 LoD, deflated | 3 | 10.6 s | 0.60 MB | 28.7 s | 3.01 MB |

### The files

| Delivery | Files | Size | Range reads | Checksums |
|---|---:|---:|---|---|
| GLB | 1 | 3.14 MB | whole file | none |
| GLB + preview.glb | 2 | 3.78 MB | whole files | none |
| ZIP (deflated) | 1 | 2.42 MB | no (deflated: whole) | CRC-32 |
| .one4d, stored | 1 | 3.78 MB | yes, per part | CRC-32 + SHA-256 per file |
| .one4d, deflated | 1 | 2.95 MB | yes, per part | CRC-32 + SHA-256 per file |

.one4d overhead over its parts: 1250 bytes. One damaged byte detected by verify: yes (intact file verified: yes).

## Five networks, the current viewer

The GLB against the `.one4d` (deflated) again, on the viewer as it is now:
levels chosen by the camera, the next level's bytes fetched as soon as the
coarse one is shown (`docs/one-format.md`, *Levels of detail*). Same
method, median of 3 runs, measured on 2026-11-28; the slowest is Chrome's
"Slow 3G".

#### fast (50 Mb/s, 20 ms)

| Delivery | Requests | Shown after | Bytes until shown | Full model after | Bytes in all |
|---|---:|---:|---:|---:|---:|
| GLB | 1 | 2.9 s | 3.14 MB | 4.8 s | 3.14 MB |
| .one4d, 2 LoD, deflated | 3 | 1.5 s | 0.60 MB | 7.6 s | 3.01 MB |

#### 10 Mb/s, 40 ms

| Delivery | Requests | Shown after | Bytes until shown | Full model after | Bytes in all |
|---|---:|---:|---:|---:|---:|
| GLB | 1 | 5.6 s | 3.14 MB | 7.6 s | 3.14 MB |
| .one4d, 2 LoD, deflated | 3 | 2.7 s | 0.60 MB | 8.8 s | 3.01 MB |

#### 4G (9 Mb/s, 85 ms)

| Delivery | Requests | Shown after | Bytes until shown | Full model after | Bytes in all |
|---|---:|---:|---:|---:|---:|
| GLB | 1 | 6.0 s | 3.14 MB | 8.1 s | 3.14 MB |
| .one4d, 2 LoD, deflated | 3 | 3.1 s | 0.60 MB | 9.4 s | 3.01 MB |

#### 3G (1.6 Mb/s, 300 ms)

| Delivery | Requests | Shown after | Bytes until shown | Full model after | Bytes in all |
|---|---:|---:|---:|---:|---:|
| GLB | 1 | 22.5 s | 3.14 MB | 25.1 s | 3.14 MB |
| .one4d, 2 LoD, deflated | 3 | 10.6 s | 0.60 MB | 28.5 s | 3.01 MB |

#### Slow 3G (0.4 Mb/s, 400 ms)

| Delivery | Requests | Shown after | Bytes until shown | Full model after | Bytes in all |
|---|---:|---:|---:|---:|---:|
| GLB | 1 | 80.7 s | 3.14 MB | 85.0 s | 3.14 MB |
| .one4d, 2 LoD, deflated | 3 | 33.1 s | 0.60 MB | 91.4 s | 3.01 MB |

"Shown" is the moment the model can be turned, zoomed and annotated: from
the `.one4d` 1.9-2.4 times sooner on every network, 47.6 s sooner on Slow
3G. The finest level comes 1.2-6.4 s after the GLB's, while the model is
already in use.

## A large model: the Wołpa synagogue, 38.7 MB

The same race with a file worth streaming: `viewer/examples/WolpaSynagogue.glb`
(38.7 MB, uncompressed) against a `.one4d` with three levels - the
preview (1.25 MB), the compressed model (6.7 MB) and that same 38.7 MB file
as the finest level. Measured on 2026-11-28, one run per network (Slow 3G
alone takes a quarter of an hour), with
`node scripts/one-bench.mjs --model viewer/examples/WolpaSynagogue-progressive.glb --full viewer/examples/WolpaSynagogue.glb --scenarios glb,one4d-deflate`.

#### fast (50 Mb/s, 20 ms)

| Delivery | Requests | Shown after | Bytes until shown | Full model after | Bytes in all |
|---|---:|---:|---:|---:|---:|
| GLB | 1 | 9.0 s | 38.72 MB | 11.1 s | 38.72 MB |
| .one4d, 3 LoD, deflated (level 2 at the end) | 4 | 1.9 s | 1.26 MB | 15.7 s | 46.42 MB |

#### 10 Mb/s, 40 ms

| Delivery | Requests | Shown after | Bytes until shown | Full model after | Bytes in all |
|---|---:|---:|---:|---:|---:|
| GLB | 1 | 35.1 s | 38.72 MB | 37.0 s | 38.72 MB |
| .one4d, 3 LoD, deflated (level 2 at the end) | 4 | 3.3 s | 1.26 MB | 46.0 s | 46.42 MB |

#### 4G (9 Mb/s, 85 ms)

| Delivery | Requests | Shown after | Bytes until shown | Full model after | Bytes in all |
|---|---:|---:|---:|---:|---:|
| GLB | 1 | 38.4 s | 38.72 MB | 40.4 s | 38.72 MB |
| .one4d, 3 LoD, deflated (level 2 at the end) | 4 | 3.7 s | 1.26 MB | 50.7 s | 46.42 MB |

#### 3G (1.6 Mb/s, 300 ms)

| Delivery | Requests | Shown after | Bytes until shown | Full model after | Bytes in all |
|---|---:|---:|---:|---:|---:|
| GLB | 1 | 205.2 s | 38.72 MB | 207.7 s | 38.72 MB |
| .one4d, 3 LoD, deflated (level 2 at the end) | 4 | 14.5 s | 1.26 MB | 256.8 s | 46.42 MB |

#### Slow 3G (0.4 Mb/s, 400 ms)

| Delivery | Requests | Shown after | Bytes until shown | Full model after | Bytes in all |
|---|---:|---:|---:|---:|---:|
| GLB | 1 | 814.3 s | 38.72 MB | 818.4 s | 38.72 MB |
| .one4d, 3 LoD, deflated (level 2 at the end) | 4 | 48.5 s | 1.26 MB | 1004.1 s | 46.42 MB |

| Network | Usable: GLB | Usable: `.one4d` | Less waiting |
|---|---:|---:|---:|
| 50 Mb/s | 9.0 s | 1.9 s | **79%** |
| 10 Mb/s | 35.1 s | 3.3 s | **91%** |
| 4G | 38.4 s | 3.7 s | **90%** |
| 3G | 205.2 s | 14.5 s | **93%** |
| Slow 3G | 814.3 s | 48.5 s | **94%** |

The bigger the file, the more the lighter level gains: the model is in
your hands after 1.26 MB whatever the full file weighs - on Slow 3G after
48.5 s instead of 13.6 minutes. The cost grows too: the `.one4d` downloads
all three levels (46.4 MB against 38.7 MB), and the finest level comes
later than the GLB (Slow 3G: 16.7 against 13.6 minutes) - while the model
has been in use for a quarter of an hour.

## A very large model: Malbork Castle, 89 MB

A photogrammetric model from the project's repository: Malbork Castle and
its grounds, 3.3 million vertices and six 8192 px textures. The GLB the
repository serves (89 MB, Meshopt + KTX2) against a `.one4d` with a coarse
level made from the original (`node scripts/one-coarse.mjs original.glb
coarse.glb --ratio 0.04 --error 0.02 --texture 512 --sloppy`: 4% of the
triangles, 512 px textures, 2.6 MB) and that same 89 MB file. One run per
network, measured on 2026-11-28 (Slow 3G alone takes over an hour).

#### fast (50 Mb/s, 20 ms)

| Delivery | Requests | Shown after | Bytes until shown | Full model after | Bytes in all |
|---|---:|---:|---:|---:|---:|
| GLB | 1 | 32.3 s | 89.01 MB | 37.4 s | 89.01 MB |
| .one4d, 2 LoD, deflated (level 1 at the end) | 3 | 1.7 s | 2.66 MB | 38.6 s | 91.67 MB |

#### 10 Mb/s, 40 ms

| Delivery | Requests | Shown after | Bytes until shown | Full model after | Bytes in all |
|---|---:|---:|---:|---:|---:|
| GLB | 1 | 92.5 s | 89.01 MB | 97.8 s | 89.01 MB |
| .one4d, 2 LoD, deflated (level 1 at the end) | 3 | 3.8 s | 2.66 MB | 99.3 s | 91.67 MB |

#### 4G (9 Mb/s, 85 ms)

| Delivery | Requests | Shown after | Bytes until shown | Full model after | Bytes in all |
|---|---:|---:|---:|---:|---:|
| GLB | 1 | 99.3 s | 89.01 MB | 104.3 s | 89.01 MB |
| .one4d, 2 LoD, deflated (level 1 at the end) | 3 | 4.3 s | 2.66 MB | 108.5 s | 91.67 MB |

#### 3G (1.6 Mb/s, 300 ms)

| Delivery | Requests | Shown after | Bytes until shown | Full model after | Bytes in all |
|---|---:|---:|---:|---:|---:|
| GLB | 1 | 488.9 s | 89.01 MB | 494.6 s | 89.01 MB |
| .one4d, 2 LoD, deflated (level 1 at the end) | 3 | 18.5 s | 2.66 MB | 511.9 s | 91.67 MB |

#### Slow 3G (0.4 Mb/s, 400 ms)

| Delivery | Requests | Shown after | Bytes until shown | Full model after | Bytes in all |
|---|---:|---:|---:|---:|---:|
| GLB | 1 | 1896.1 s | 89.01 MB | 1902.3 s | 89.01 MB |
| .one4d, 2 LoD, deflated (level 1 at the end) | 3 | 65.7 s | 2.66 MB | 1971.8 s | 91.67 MB |

| Network | Usable: GLB | Usable: `.one4d` | Less waiting |
|---|---:|---:|---:|
| 50 Mb/s | 32.3 s | 1.7 s | **95%** |
| 10 Mb/s | 1 min 33 s | 3.8 s | **96%** |
| 4G | 1 min 39 s | 4.3 s | **96%** |
| 3G | 8 min 9 s | 18.5 s | **96%** |
| Slow 3G | 31 min 36 s | 1 min 6 s | **97%** |

Here the cost almost disappears: the coarse level is 3% of the file, so
the full model comes 1-4% later than the GLB (Slow 3G: 32 min 52 s against
31 min 42 s), while the castle has been in use since the first minute.
Even on a fast connection the GLB keeps the visitor waiting half a minute -
most of it the browser parsing 89 MB - against under two seconds. The
coarse level of a photogrammetric model is made with the sloppy simplifier
(the ordinary one stops at the texture atlas's seams, at 530,000
vertices); its textures stretch at the edges of the atlas's islands, which
a preview can afford.

## More from the same file: a lighter level 0, and one stream

Two ways to bring the model on screen sooner, measured on 2026-11-29
(`one-bench.mjs --until shown --tiny <glb>`, median of three runs, times
from the first request for the model to the model on screen):

- **A lighter level 0**: a level made by `scripts/one-coarse.mjs` put
  before the preview - for the Wołpa synagogue 0.32 MB (`--ratio 0.02
  --texture 128 --sloppy`), for Malbork 0.41 MB (`--ratio 0.003 --error
  0.05 --texture 256 --sloppy` from the original), against their 1.25 MB
  and 2.6 MB first levels.
- **One stream** (`?oneRead=stream`, now the viewer's default): `one.json`
  and level 0 in one request instead of two (docs/one-format.md, "Reading
  a file over the network").

#### Wołpa synagogue (38.7 MB GLB): shown after

| Network | GLB | Level 0 1.25 MB, ranges | Level 0 1.25 MB, stream | Level 0 0.32 MB, ranges | Level 0 0.32 MB, stream | Less waiting than the GLB |
|---|---:|---:|---:|---:|---:|---:|
| 50 Mb/s | 9.0 s | 1.5 s | 1.4 s | 1.0 s | 1.0 s | **89%** |
| 10 Mb/s | 35.1 s | 3.1 s | 3.0 s | 1.6 s | 1.6 s | **95%** |
| 4G | 38.4 s | 3.6 s | 3.5 s | 1.9 s | 1.9 s | **95%** |
| 3G | 3 min 25 s | 14.3 s | 13.5 s | 5.8 s | 5.1 s | **98%** |
| Slow 3G | 13 min 34 s | 48.2 s | 46.6 s | 16.1 s | 14.4 s | **98%** |

#### Malbork Castle (89 MB GLB): shown after

| Network | GLB | Level 0 2.6 MB, ranges | Level 0 2.6 MB, stream | Level 0 0.41 MB, ranges | Level 0 0.41 MB, stream | Less waiting than the GLB |
|---|---:|---:|---:|---:|---:|---:|
| 50 Mb/s | 32.3 s | 1.5 s | 1.7 s | 0.9 s | 1.0 s | **97%** |
| 10 Mb/s | 1 min 33 s | 3.7 s | 3.7 s | 1.6 s | 1.5 s | **98%** |
| 4G | 1 min 39 s | 4.2 s | 4.1 s | 1.8 s | 1.7 s | **98%** |
| 3G | 8 min 9 s | 18.3 s | 17.8 s | 6.2 s | 5.6 s | **99%** |
| Slow 3G | 31 min 36 s | 65.4 s | 63.9 s | 17.8 s | 16.1 s | **99%** |

(The GLB column from the sections above. Malbork's light-level columns
on 50 Mb/s-3G come from a second series, after the stream learned to stop
at the end of level 0.)

**The lighter level 0 is what counts**: 2.8-4 times sooner on 3G and
Slow 3G (Malbork on Slow 3G: 16 s instead of 65 s), a third to a half
sooner on fast networks - the time to show is the time level 0's bytes take, plus
the page's own start. It costs 0.3-0.4 MB more in all, under 1% of these
files.

**The stream saves one round trip**: 0.1-0.4 s on 4G and faster (within
the noise on 50 Mb/s), 0.5-1.7 s on 3G and Slow 3G. Sending level 0
outside the container, as a file of its own, would save the same round
trip and no more: the `.one4d` already reads it in the second request (or,
streamed, the first), as `GLB + preview.glb` does.

**The full model comes as before.** With the lighter level and the
stream (one run per network), the finest level is in after 15.6 / 41.9 /
45.6 / 253.8 / 995.2 s for the Wołpa synagogue (50 Mb/s, 10 Mb/s, 4G, 3G,
Slow 3G; GLB 11.1 / 37.0 / 40.4 / 207.7 / 818.4 s) and 32.7 / 94.1 /
101.7 / 504.8 / 1966.8 s for Malbork (GLB 37.4 / 97.8 / 104.3 / 494.6 /
1902.3 s). Malbork's is in even before the GLB's from 50 Mb/s to 4G: the
GLB keeps the browser busy with one 89 MB file, while the `.one4d` builds
its levels one after another as they come.

**A stream must stop.** A first version streamed the whole file: on 3G
the Pagoda then came 3.2 s *later* (14.0 s against 10.8 s), because the
finer levels took the line from the files the page needs to show the
model; its full model came sooner instead (22.8 s against 28.0 s). The
stream now stops at the end of level 0 and goes on when a finer level is
asked for: Pagoda 10.2 s against 10.7 s on 3G, 2.8 s against 3.0 s on
4G, 1.6 s against 1.7 s on 50 Mb/s.

## Outside first, inside later

The Wołpa synagogue split by `scripts/one-shell.mjs` (docs/one-format.md,
*Outside first, inside later*): the outside, 30% of the triangles with
the textures they use, 22.1 MB, as the finest level; the inside, 16.7 MB
more, as a part loaded later. Both `.one4d`s have the 0.32 MB level 0 and
are read as one stream; one run per network, 2026-11-29
(`--shell … --inside …`).

| Network | Shown | Outside in full detail: GLB | Before (whole model as the finest level) | Outside first | Inside in too |
|---|---:|---:|---:|---:|---:|
| 50 Mb/s | 0.9 s | 11.1 s | 15.4 s | **11.5 s** | 17.5 s |
| 10 Mb/s | 1.4 s | 37.0 s | 41.6 s | **26.6 s** | 42.3 s |
| 4G | 1.7 s | 40.4 s | 45.5 s | **28.8 s** | 46.5 s |
| 3G | 5.1 s | 3 min 28 s | 4 min 14 s | **2 min 42 s** | 4 min 5 s |
| Slow 3G | 14.6 s | 13 min 38 s | 16 min 35 s | **10 min 29 s** | 15 min 47 s |

The outside in full detail comes 25-37% sooner than the whole model did,
and from 10 Mb/s down even sooner than the GLB alone, which shows nothing
until it is all in. The inside follows: everything is in about when the
whole model was before (a little later on fast networks, 10-48 s sooner
on 3G and Slow 3G), as the bytes are the same - the textures both halves
use are one file, read once. 9-11 requests instead of 2-3: the stream
stops after each level and goes on for the next.

The IFC example house (AC20-FZK-Haus) shows the same at its own scale:
its outside is 0.20 MB of 1.20 MB (15% of the triangles).

## Fewer levels, shared files, the outside first (2026-11-30)

The Wołpa synagogue once more, one run per network, from the first
request to the finest level of what is seen (for the split files: the
outside; the inside comes after it):

- **levels chosen by the line**: the 4-level file of the sections above
  (0.32 MB, 1.25 MB, 6.7 MB, 38.7 MB), the viewer now leaving out the
  intermediate levels that would not pay (docs/one-format.md, *Not every
  level is read*);
- **outside first**: its finest level the outside alone, the inside a part
  loaded later (*Outside first, inside later*);
- **outside first, small textures before sharp ones**: `[0.32 MB, the
  outside with 512 px textures (2.97 MB), the outside]` - the last two
  share their 1.27 MB `.bin`, so the finest level adds only its textures
  (`one-shell.mjs --texture-level 512`).

| Network | GLB | Before | Levels chosen by the line | Outside first | Outside first, small textures first | Inside in too (last) |
|---|---:|---:|---:|---:|---:|---:|
| 50 Mb/s | 11.1 s | 15.6 s | 14.9 s | 12.2 s | **10.9 s** | 17.6 s |
| 10 Mb/s | 37.0 s | 41.9 s | 40.5 s | **27.1 s** | 27.6 s | 44.2 s |
| 4G | 40.4 s | 45.6 s | 44.6 s | **29.1 s** | 29.2 s | 47.7 s |
| 3G | 3 min 28 s | 4 min 14 s | 4 min 15 s | **2 min 13 s** | 2 min 13 s | 3 min 37 s |
| Slow 3G | 13 min 38 s | 16 min 35 s | 16 min 26 s | 8 min 27 s | **8 min 25 s** | 13 min 44 s |

(The "levels chosen by the line" column on 50 Mb/s-4G is from a second
series, after the rule "an intermediate level costs at most 10% of the
finer one's bytes"; on 3G and Slow 3G it chooses as before.)

- With the outside first, what is seen is in full detail sooner than from
  the GLB on every network - 2% on 50 Mb/s, 38% on Slow 3G. The inside
  follows: everything is in 6-7 s after the GLB on the fast lines, within
  1-4% of it on 3G and Slow 3G.
- The small-textures level costs nothing and shows the full geometry
  early: on 50 Mb/s it is the fastest way to the finest outside (24.4 MB
  read, against 29.2 MB through the old intermediate levels).
- Choosing the levels by the line saves 6-8 MB on fast lines and gains
  0.7-1.4 s; on slow ones it changes nothing: the finest level's bytes
  are the wait.

### On a desktop with a GPU (2026-12-01)

The same three files on a desktop computer with a GPU, Chromium driven by
`one-bench.mjs` as above, median of three runs per network. Building a
level takes less there than with software rendering, so the downloads
weigh more in the times:

| Network | GLB | Levels chosen by the line | Outside first | Outside first, small textures first | Inside in too (last) |
|---|---:|---:|---:|---:|---:|
| 50 Mb/s | 10.0 s | 10.8 s | 7.3 s | **7.3 s** | 12.5 s |
| 10 Mb/s | 36.0 s | 37.9 s | 22.7 s | **22.0 s** | 37.3 s |
| 4G | 39.7 s | 42.0 s | 25.4 s | **24.4 s** | 41.0 s |
| 3G | – | 3 min 42 s | 2 min 9 s | **2 min 1 s** | 3 min 22 s |
| Slow 3G | – | 14 min 30 s | 8 min 23 s | **7 min 47 s** | 13 min 4 s |

The model shown after 0.6-1.4 s on fast lines, 4.9 s on 3G, 14 s on Slow
3G, whichever file. What is seen is in full detail 32-46% sooner with the
outside first; small textures before sharp ones gain up to another 7%
(Slow 3G: 7 min 47 s against 8 min 23 s); and the whole model, inside
included, is in a little sooner than through the levels of the whole
model (Slow 3G: 13 min 4 s against 14 min 30 s), reading 36.4 MB instead
of 40.2 MB. The plain GLB (measured on 50 Mb/s-4G only) is usable after
8.6 / 34.5 / 38.1 s, against 0.6-1.4 s for the `.one4d`; what is seen
is in full detail 27-39% sooner than from the GLB, and everything, the
inside included, 1-4 s after it.

### The outside packed by gltfpack, KTX2 textures (2026-12-01)

The same split made by `one-shell.mjs --gltfpack <gltfpack 1.3>
--gltfpack-flags "-cc -kn -km -ke -vpf -vtf -tc"`: the halves packed as
the server's conversion packs a model, textures in KTX2 (BasisU). The
textures look as the original's, a shade darker.

Since this series the split takes a second look at the triangles sharing
a corner with one seen from outside: each is tested again with four times
the rays and more points on it, and joins the outside if one of them
escapes (`--ring 1`, the default). Small faces under the eaves, which the
first test missed, had shown as holes until the inside came; a ring
without that test took every inner wall touching an outer one (the
outside 45% of the triangles instead of 30%). With it, the outside is
33% of the triangles, 3.17 MB, and the inside 3.32 MB more; one sliver
under an eave stays a hole until the inside comes (a second ring changes
nothing). Desktop with a GPU, median of three runs:

| Network | GLB, in full | Outside in full detail | Inside in too | Read in all |
|---|---:|---:|---:|---:|
| 50 Mb/s | 10.0 s | **7.1 s** | 10.7 s | 6.5 MB |
| 10 Mb/s | 36.0 s | **8.5 s** | 14.6 s | 6.5 MB |
| 4G | 39.7 s | **10.0 s** | 16.0 s | 6.5 MB |
| 3G | 3 min 28 s * | **30.2 s** | 50.3 s | 6.5 MB |
| Slow 3G | 13 min 38 s * | **1 min 40 s** | 2 min 50 s | 6.5 MB |

\* from the earlier series (software rendering, one run): the GLB was not
measured on the desktop there.

Everything, the inside included, is in 2.5 times sooner than the GLB on
10 Mb/s and 4G, reading a sixth of its bytes; on 50 Mb/s the browser's
work, not the line, sets the pace. (The GLB is the original, uncompressed
textures; the comparison is of deliveries, the KTX2 textures lossy.)
On 3G and Slow 3G everything is in four to five times sooner than the
GLB of the earlier series; the model is usable after 5.0 s and 14.2 s.

## Levels that refine: the model not sent twice (2026-12-03)

The Pagoda as a coarse level and its refinement (`scripts/one-refine.mjs
viewer/examples/pagoda/Pagoda.glb -o pagoda.one4d`, docs/one-format.md
*Levels that refine*): a 0.18 MB coarse level (6 365 of 113 392
triangles, 256 px WebP textures), then a 2.5 MB refinement with the
vertices and triangles it adds and the full-size JPEG textures; 2.68 MB
in all. The others as above (`Pagoda-progressive.glb`, Meshopt and KTX2,
and its preview). `node scripts/one-bench.mjs --refine pagoda.one4d
--scenarios glb,glb+prev,one4d-deflate,one4d-refine,one4d-refine-stream`;
median of 3 runs.

| Network | Delivery | Requests | Shown after | Bytes until shown | Full model after | Bytes in all |
|---|---|---:|---:|---:|---:|---:|
| fast | GLB | 1 | 3.1 s | 3.14 MB | 5.2 s | 3.14 MB |
| fast | GLB + preview.glb | 3 | 1.8 s | 0.64 MB | 6.8 s | 3.78 MB |
| fast | .one4d, 2 LoD, deflated | 3 | 1.6 s | 0.60 MB | 7.9 s | 3.01 MB |
| fast | .one4d, refined, by range | 3 | 1.0 s | 0.24 MB | 6.3 s | 2.74 MB |
| fast | .one4d, refined, one stream | 2 | 1.0 s | 0.19 MB | 6.8 s | 2.68 MB |
| 4G | GLB | 1 | 6.1 s | 3.14 MB | 8.3 s | 3.14 MB |
| 4G | GLB + preview.glb | 3 | 3.1 s | 0.64 MB | 10.6 s | 3.78 MB |
| 4G | .one4d, 2 LoD, deflated | 3 | 3.1 s | 0.60 MB | 9.3 s | 3.01 MB |
| 4G | .one4d, refined, by range | 3 | 1.8 s | 0.24 MB | 7.6 s | 2.74 MB |
| 4G | .one4d, refined, one stream | 2 | 1.6 s | 0.18 MB | 7.0 s | 2.68 MB |
| 3G | GLB | 1 | 22.3 s | 3.14 MB | 24.8 s | 3.14 MB |
| 3G | GLB + preview.glb | 3 | 10.8 s | 0.64 MB | 32.4 s | 3.78 MB |
| 3G | .one4d, 2 LoD, deflated | 3 | 10.7 s | 0.60 MB | 28.0 s | 3.01 MB |
| 3G | .one4d, refined, by range | 3 | 5.3 s | 0.24 MB | 21.0 s | 2.74 MB |
| 3G | .one4d, refined, one stream | 2 | 4.6 s | 0.18 MB | 20.8 s | 2.68 MB |

**The price of showing something early is gone on slow lines.** On 3G
the full model comes 3.8 s *sooner* than with the GLB alone (21.0 s
against 24.8 s), and 11 s sooner than with GLB + preview.glb; on 4G
0.7-1.3 s sooner. Something is on screen twice as soon as with the
preview (4.6-5.3 s against 10.8 s on 3G), its coarse level being a third
of the preview's bytes. On the fast line the full model is 1.1-1.6 s
later than the GLB alone: there the bytes cost little and the work
counts - growing the model is cheap, but the refinement's JPEG textures
are decoded where the GLB's are KTX2 (the refinement does not take KTX2
yet), and the viewer waits for the camera to stand still before going
to the finer level. Still sooner than GLB + preview.glb (6.3 s against
6.8 s).

## What this says

**Shown twice as fast as a plain GLB or a ZIP, on every network.** The
`.one4d` shows its coarse level after 1.5 s (fast), 3.2 s (4G), 10.6 s
(3G), against 3.2 s, 6.2 s and 22.4 s for the GLB alone, and about the same
for the ZIP, which must arrive whole before anything can be unpacked.

**As fast as today's progressive loading, in one file instead of two.**
The `.one4d` matches GLB + preview.glb to within the noise (3 requests
each). `one.json` gives every part's place, so the coarse level is the
second request: no probe, no directory at the end of the file.

**Deflated parts make it smaller and the full model come sooner.** For a
GLB without Meshopt/Draco, deflating the parts saves 21% (3.01 MB against
3.78 MB for the two GLBs): on 3G the full model arrives 4.6 s sooner than
with GLB + preview.glb (28.7 s against 33.3 s). A ZIP is smaller still
(2.42 MB, it has no preview) but shows nothing early. With a GLB that is
compressed already (the server's conversion writes Meshopt and KTX2),
deflate gains little and parts stay stored - the writer only deflates
when it saves 10% or more.

**What it costs.** Progressive loading downloads the preview *and* the
full model and parses both: the full model comes later than with the GLB
alone (3G: 28.7 s against 25.2 s, fast: 7.1 s against 5.2 s). This is the
price of showing something early, the same as today's preview.glb. Levels
that refine one another instead of replacing one another remove it:
see *Levels that refine* above (3G: 21.0 s against 24.8 s for the GLB
alone).

**The files.** One file instead of two (or of a model, a preview, a
manifest, sounds, photos, a data table, a properties file... for a full
scene: *Save as .one4d* puts them all in). 1.25 KB of overhead over the
parts. Every part has a SHA-256 in `one.json`: one damaged byte in the
model is found by `one-pack.mjs verify` (and by `verify()` in the reader),
naming the damaged file; separate files carry no checksum at all. Any ZIP
tool still opens it.

## How it was measured, and its limits

- Headless Chromium (Playwright) with software WebGL (SwiftShader): parsing
  and first rendering take longer than on a device with a GPU, the same
  for every delivery.
- Throttling (Chrome DevTools Protocol) applies to the whole page: the
  viewer's own scripts share the bandwidth with the model in the first
  seconds, which is why "Shown" on 3G (10.6 s for 0.6 MB) is longer than
  the transfer alone.
- One model, a local server, 3 runs per case. Bytes are the response
  bodies and headers of the model's requests.

Run it again (the viewer must be built first):

```sh
pnpm run build:test
node scripts/one-bench.mjs --runs 3 --profiles fast,4g,3g [--model path/to/model.glb]
```

`--model` takes any GLB that has a `<name>.preview.glb` next to it.
