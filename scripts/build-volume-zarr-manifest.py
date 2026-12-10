#!/usr/bin/env python3
"""The AIM3D manifest of the drill-core sample (build-volume-zarr-sample.py):
a tour from the whole core to its section and the scale on its side, close
enough that the viewer reads the full-resolution OME-Zarr pyramid for the
part in view.

  python3 scripts/build-volume-zarr-manifest.py

Writes viewer/manifesto/examples/volumes-aim3d-drill-core.json. The scene:
the core's box is 10240 × 2560 × 10240 µm (x, y up, z), centred on
(0, 1280, 0); the core, 4608 µm in radius, stands on the ground. The scale
is cut into its side at x = cos 0.75, z = -sin 0.75 of the radius.
"""

import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "viewer" / "manifesto" / "examples" / "volumes-aim3d-drill-core.json"
MODEL = "./examples/volumes/volume/drill-core.dfgvol"
BASE = "./examples/volumes/volume/drill-core"
DATE = "2026-12-10T00:00:00.000Z"
RADIUS = 4608.0
CENTER_Y = 1280.0

# The side with the scale: outwards, and a point on it.
SIDE = (math.cos(0.75), 0.0, -math.sin(0.75))
SIDE_POINT = [round(RADIUS * SIDE[0]), CENTER_Y, round(RADIUS * SIDE[2])]


def away(point, direction, distance):
    return [round(p + d * distance) for p, d in zip(point, direction)]


STOPS = [
    {
        "id": "core",
        "point": [0, 2560, 0],
        "view": {"position": [-8095, 5327, 16190], "target": [0, 1280, 0], "fov": 45},
        "label": {"en": "The whole core", "pl": "Cały rdzeń", "de": "Der ganze Bohrkern"},
        "text": {
            "en": "A drill core scanned at 10 µm, invented for this example: 1024 × 1024 × 256 voxels. Seen whole, the viewer draws its overview, a quarter as fine across - 256 voxels - and the core is cut in half lengthwise to show its inside.",
            "pl": "Rdzeń wiertniczy zeskanowany z rozdzielczością 10 µm, wymyślony na potrzeby tego przykładu: 1024 × 1024 × 256 wokseli. W całości przeglądarka rysuje jego podgląd, czterokrotnie mniej dokładny w poprzek - 256 wokseli - a rdzeń jest przecięty wzdłuż na pół, by pokazać wnętrze.",
            "de": "Ein mit 10 µm gescannter Bohrkern, für dieses Beispiel erfunden: 1024 × 1024 × 256 Voxel. Als Ganzes zeichnet der Viewer seine Übersicht, quer ein Viertel so fein - 256 Voxel -, und der Kern ist der Länge nach halbiert, um sein Inneres zu zeigen.",
        },
    },
    {
        "id": "section",
        "point": [-2600, 2560, 0],
        "view": {"position": [0, 1700, 9000], "target": [0, 1280, 0], "fov": 45},
        "label": {"en": "The section", "pl": "Przekrój", "de": "Der Schnitt"},
        "text": {
            "en": "The cut face: bands of stone, pores (the holes) and a hairline crack. Closer in, the viewer reads the part in view from the scan's OME-Zarr pyramid, at the finest level that fits - a moment after the camera stops.",
            "pl": "Powierzchnia przekroju: warstwy skały, pory (otwory) i włoskowate pęknięcie. Z bliska przeglądarka doczytuje widoczny fragment z piramidy OME-Zarr skanu, na najdokładniejszym poziomie, który się mieści - chwilę po zatrzymaniu kamery.",
            "de": "Die Schnittfläche: Gesteinsbänder, Poren (die Löcher) und ein Haarriss. Näher heran liest der Viewer den sichtbaren Teil aus der OME-Zarr-Pyramide des Scans, auf der feinsten Stufe, die passt - einen Moment nachdem die Kamera stillsteht.",
        },
    },
    {
        "id": "pores",
        "point": [1500, 2560, 0],
        "view": {"position": [600, 1400, 2600], "target": [600, 1280, 0], "fov": 45},
        "label": {"en": "Pores at full resolution", "pl": "Pory w pełnej rozdzielczości", "de": "Poren in voller Auflösung"},
        "text": {
            "en": "Every voxel of the scan: pores 40 µm across and the crack, one voxel wide, are sharp here; in the overview they were a blur of four voxels to one. Turn the view or move the section and the detail follows.",
            "pl": "Każdy woksel skanu: pory o średnicy 40 µm i pęknięcie szerokie na jeden woksel są tu ostre; w podglądzie rozmywały się, cztery woksele w jeden. Obróć widok albo przesuń przekrój, a szczegół podąży za nim.",
            "de": "Jedes Voxel des Scans: Poren von 40 µm und der ein Voxel breite Riss sind hier scharf; in der Übersicht verschwammen je vier Voxel zu einem. Dreh die Ansicht oder verschiebe den Schnitt, und das Detail folgt.",
        },
    },
    {
        "id": "scale",
        # On the top edge above the scale, not over it.
        "point": [SIDE_POINT[0], 2560, SIDE_POINT[2]],
        "view": {"position": away(SIDE_POINT, SIDE, 2400), "target": SIDE_POINT, "fov": 45},
        "label": {"en": "The scale on its side", "pl": "Podziałka na boku", "de": "Die Skala an der Seite"},
        "text": {
            "en": "Grooves cut into the side every 160 µm, 20 µm wide. The pyramid has five levels, each half the one before; the viewer keeps the chunks it read, so coming back is instant.",
            "pl": "Rowki wycięte w boku co 160 µm, szerokie na 20 µm. Piramida ma pięć poziomów, każdy o połowę mniej dokładny od poprzedniego; przeglądarka zachowuje odczytane kawałki, więc powrót jest natychmiastowy.",
            "de": "Rillen, alle 160 µm in die Seite geschnitten, 20 µm breit. Die Pyramide hat fünf Stufen, jede halb so fein wie die vorige; der Viewer behält die gelesenen Teile, die Rückkehr ist sofort da.",
        },
    },
]


def annotation(index, stop):
    return {
        "id": f"{BASE}/scene/annotation/tour-{index + 1:02d}-{stop['id']}",
        "type": "Annotation",
        "motivation": ["commenting"],
        "label": {lang: [text] for lang, text in stop["label"].items()},
        "created": DATE,
        "modified": DATE,
        "body": {
            "type": "Choice",
            "items": [
                {"type": "TextualBody", "value": text, "format": "text/plain", "language": [lang]}
                for lang, text in stop["text"].items()
            ],
        },
        "target": {
            "type": "SpecificResource",
            "source": {"id": f"{BASE}/scene", "type": "Scene"},
            "selector": [{"type": "PointSelector", "x": stop["point"][0], "y": stop["point"][1], "z": stop["point"][2]}],
        },
        "AIM3DViewer": {
            "groupId": "",
            "key": "",
            "object": "",
            "targetId": "m0:root",
            "point": stop["point"],
            "view": stop["view"],
        },
    }


def main():
    first = STOPS[0]["view"]
    manifest = {
        "@context": "http://iiif.io/api/presentation/4/context.json",
        "id": f"{BASE}/manifest.json",
        "type": "Manifest",
        "label": {
            "en": ["Drill core: full resolution where you look"],
            "pl": ["Rdzeń wiertniczy: pełna rozdzielczość tam, gdzie patrzysz"],
            "de": ["Bohrkern: volle Auflösung, wo du hinsiehst"],
        },
        "summary": {
            "en": ["A micro-CT larger than the viewer's overview: its section, pores and scale read from the full-resolution OME-Zarr pyramid as the tour comes close."],
            "pl": ["Mikro-CT większe niż podgląd przeglądarki: przekrój, pory i podziałka doczytywane z piramidy OME-Zarr w pełnej rozdzielczości, gdy wycieczka się zbliża."],
            "de": ["Ein Mikro-CT, größer als die Übersicht des Viewers: Schnitt, Poren und Skala werden aus der OME-Zarr-Pyramide in voller Auflösung gelesen, wenn die Tour näher kommt."],
        },
        "rights": "http://creativecommons.org/publicdomain/zero/1.0/",
        "items": [{
            "id": f"{BASE}/scene",
            "type": "Scene",
            "label": {"en": ["drill-core"]},
            "items": [{
                "id": f"{BASE}/scene/page/model",
                "type": "AnnotationPage",
                "items": [{
                    "id": f"{BASE}/scene/annotation/model",
                    "type": "Annotation",
                    "motivation": ["painting"],
                    "body": {"id": MODEL, "type": "Model", "format": "application/json"},
                    "target": {"id": f"{BASE}/scene", "type": "Scene"},
                }],
            }],
            "annotations": [{
                "id": f"{BASE}/scene/page/annotations",
                "type": "AnnotationPage",
                "items": [annotation(i, stop) for i, stop in enumerate(STOPS)],
            }],
        }],
        "AIM3DViewer": {
            "version": "1.4",
            "generatedAt": DATE,
            "camera": {
                "position": first["position"],
                "target": first["target"],
                "up": [0, 1, 0],
                "fov": 45,
                "zoom": 1,
                "distance": round(math.dist(first["position"], first["target"])),
                "perspectiveMode": "perspective",
            },
            # The isosurface of the stone: pores and the crack are holes in
            # it, the cut face is solid.
            "volume": {
                "mode": "iso",
                "isoChannel": 0,
                "iso": 0.3,
                "brightness": 1.1,
                "sampling": 1.5,
            },
            "viewer": {
                # The front half cut away: the plane z = 0, the back kept.
                "clipping": {
                    "mode": {"x": False, "y": False, "z": True},
                    "negated": {"x": False, "y": False, "z": False},
                    "constants": [0, 0, 0],
                    "outlineVisible": False,
                    "fillColor": "neutral",
                    "ghost": False,
                },
                "tour": {
                    "autostart": True,
                    "autoplay": True,
                    "stepDuration": 9,
                    "transitionDuration": 2.5,
                    "loop": True,
                },
            },
        },
    }
    OUT.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(OUT)


if __name__ == "__main__":
    main()
