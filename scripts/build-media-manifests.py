#!/usr/bin/env python3
"""Write the example manifests of the viewer's sounds and 2D images
(viewer/manifesto/examples/), each showing one of the example files with
settings that show what the tools are for:

    images-aim3d-inscription-relief.json   the worn inscription in relief
    images-aim3d-rock-art-dstretch.json    the faded rock art, decorrelation
                                           stretch against the original
    images-aim3d-manuscript-equalize.json  the faded page, equalised
    images-aim3d-survey-map-iiif.json      the survey map from its IIIF
                                           image service (deep zoom),
                                           sharpened, against the original
    images-aim3d-survey-map-tour.json      a tour of the survey map: six
                                           stops, each a comment on a
                                           detail and a view zoomed in on it
                                           (the tiles of full resolution)
    sounds-aim3d-bird-call.json            the soundscape: the bird call in a
                                           loop, in a church's reverberation
    sounds-aim3d-low-pass.json             the soundscape seen on a linear
                                           axis, heard through a low-pass

The scene shows the file itself: a painting annotation with an Image or
Sound body (the survey map: an Image with its service, the static tiles of
scripts/build-iiif-tiles.py). The files come from
scripts/generate-image-samples.py and scripts/generate-audio-samples.py.

Usage: python3 scripts/build-media-manifests.py
"""

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "viewer" / "manifesto" / "examples"
VERSION = "1.3"
GENERATED = "2026-11-11T00:00:00.000Z"
RIGHTS = "http://creativecommons.org/publicdomain/zero/1.0/"

FORMATS = {".png": "image/png", ".jpg": "image/jpeg", ".wav": "audio/wav", ".ogg": "audio/ogg"}

MANIFESTS = [
    ("images-aim3d-inscription-relief.json", "./examples/images/inscription.png", "Image",
     "Worn inscription in relief (2D image)", {"image": {"relief": 0.85, "reliefAngle": 120, "sharpen": 0.4}}),
    ("images-aim3d-rock-art-dstretch.json", "./examples/images/rock-art.jpg", "Image",
     "Faded rock art, decorrelation stretch against the original (2D image)", {"image": {"dstretch": True, "compare": True, "split": 0.35}}),
    ("images-aim3d-manuscript-equalize.json", "./examples/images/manuscript.jpg", "Image",
     "Faded manuscript, equalised (2D image)", {"image": {"equalize": True, "channel": "luminance", "contrast": 1.2}}),
    ("images-aim3d-survey-map-iiif.json", "./examples/images/iiif/survey-map/full/1024,768/0/default.jpg", "Image",
     "Survey map from its IIIF image service, deep zoom (2D image)",
     {"image": {"autoLevels": True, "sharpen": 0.5, "compare": True, "split": 0.55}}),
    ("sounds-aim3d-bird-call.json", "./examples/audio/soundscape.wav", "Sound",
     "Soundscape: the bird call in a loop, in a church (audio)",
     {"audio": {"range": 70, "playback": {"loop": True, "region": {"start": 2.9, "end": 4.6}, "reverb": "church", "reverbMix": 0.45}}}),
    ("sounds-aim3d-low-pass.json", "./examples/audio/soundscape.ogg", "Sound",
     "Soundscape: a linear frequency axis, through a low-pass filter (audio)",
     {"audio": {"frequencyScale": "linear", "heightScale": 0.6, "playback": {"filter": {"type": "lowpass", "frequency": 700, "q": 1}}}}),
]


# An image served by an IIIF image service: the service, besides the file.
SERVICES = {
    "./examples/images/iiif/survey-map/full/1024,768/0/default.jpg": {
        "service": {"id": "./examples/images/iiif/survey-map", "type": "ImageService3", "profile": "level0"},
        "width": 4096, "height": 3072,
    },
}


def manifest(url, kind, label, block):
    service = SERVICES.get(url)
    base = service["service"]["id"] if service else url
    scene = f"{base}/scene"
    body = {"id": url, "type": kind}
    media = FORMATS.get(Path(url).suffix)
    if media:
        body["format"] = media
    if service:
        body.update({"width": service["width"], "height": service["height"], "service": [service["service"]]})
    return {
        "@context": "http://iiif.io/api/presentation/4/context.json",
        "id": f"{base}/manifest.json",
        "type": "Manifest",
        "label": {"en": [label]},
        "rights": RIGHTS,
        "items": [{
            "id": scene,
            "type": "Scene",
            "label": {"en": [Path(base).stem if service else Path(url).stem]},
            "items": [{
                "id": f"{scene}/page/model",
                "type": "AnnotationPage",
                "items": [{
                    "id": f"{scene}/annotation/model",
                    "type": "Annotation",
                    "motivation": ["painting"],
                    "body": body,
                    "target": {"id": scene, "type": "Scene"},
                }],
            }],
            "annotations": [{"id": f"{scene}/page/annotations", "type": "AnnotationPage", "items": []}],
        }],
        "AIM3DViewer": {"version": VERSION, "generatedAt": GENERATED, **block},
    }


# The survey map's tour. The image is a plane of one unit per pixel, centred:
# pixel (px, py) is at x = px - 2048, y = 1536 - py. Each stop: the pixel
# the view looks at, the camera's distance from the map (a view about 0.83
# times as high), the label and the comment in en, pl, de. The marker's point
# is beside the detail (MARKERS), not on it.
MAP_URL = "./examples/images/iiif/survey-map/full/1024,768/0/default.jpg"
TOUR_STOPS = [
    ("sheet", (2048, 1536), 4300,
     ("The whole sheet", "Cały arkusz", "Das ganze Blatt"),
     ("An estate survey of 1832, invented for this example: 4096 by 3072 pixels, shown first as a 1024-pixel overview. "
      "Zoom in anywhere and the viewer fetches only the tiles of the part in view, at the resolution the screen needs.",
      "Pomiar majątku z 1832 roku, wymyślony na potrzeby tego przykładu: 4096 na 3072 piksele, najpierw pokazane jako podgląd "
      "szeroki na 1024 piksele. Po powiększeniu przeglądarka pobiera tylko kafle widocznej części, w rozdzielczości, jakiej potrzebuje ekran.",
      "Eine Gutsvermessung von 1832, für dieses Beispiel erfunden: 4096 mal 3072 Pixel, zuerst als 1024 Pixel breite Übersicht. "
      "Beim Vergrößern lädt der Viewer nur die Kacheln des sichtbaren Teils, in der Auflösung, die der Bildschirm braucht.")),
    ("cartouche", (3790, 2852), 1100,
     ("The cartouche", "Kartusz", "Die Kartusche"),
     ("The title, the year and the scale of chains. In the overview they are a pale box; zoomed in, they read.",
      "Tytuł, rok i podziałka w łańcuchach. W podglądzie to blady prostokąt; w powiększeniu da się je przeczytać.",
      "Titel, Jahr und Kettenmaßstab. In der Übersicht ein blasses Feld; vergrößert sind sie lesbar.")),
    ("field-96", (1294, 1235), 480,
     ("Field 96", "Działka 96", "Flurstück 96"),
     ("Each field has its number and its area in acres and roods: 25 a. 2 r. here. At the overview's size the figures "
      "are a few pixels high; the full-resolution tiles make them legible.",
      "Każda działka ma swój numer i powierzchnię w akrach i rodach: tu 25 a. 2 r. W rozmiarze podglądu cyfry mają kilka "
      "pikseli wysokości; kafle w pełnej rozdzielczości czynią je czytelnymi.",
      "Jedes Flurstück trägt seine Nummer und Fläche in Acres und Roods: hier 25 a. 2 r. In der Übersicht sind die Ziffern "
      "wenige Pixel hoch; die Kacheln in voller Auflösung machen sie lesbar.")),
    ("woods", (1602, 2025), 640,
     ("Woods", "Lasy", "Wälder"),
     ("Fields 142 and 143 are hatched: woodland. The hatching's lines are a pixel wide - sharpening or the edges filter "
      "work on the tiles as on the whole image.",
      "Działki 142 i 143 są kreskowane: las. Kreski mają piksel szerokości - wyostrzanie i filtr krawędzi działają na "
      "kaflach tak jak na całym obrazie.",
      "Die Flurstücke 142 und 143 sind schraffiert: Wald. Die Schraffur ist ein Pixel breit - Schärfen und Kantenfilter "
      "wirken auf den Kacheln wie auf dem ganzen Bild.")),
    ("river", (2500, 1563), 900,
     ("The river", "Rzeka", "Der Fluss"),
     ("The river's two banks and the strokes of its current: the fields stop where it meanders through the estate.",
      "Dwa brzegi rzeki i kreski jej nurtu: działki kończą się tam, gdzie meandruje przez majątek.",
      "Die beiden Ufer des Flusses und die Striche seiner Strömung: die Flurstücke enden, wo er durch das Gut mäandert.")),
    ("grid", (130, 120), 380,
     ("The grid", "Siatka", "Das Gitter"),
     ("The grid's columns are numbered along the top, its rows lettered down the side, one square every 256 pixels: "
      "a place on the map is named like A 00.",
      "Kolumny siatki są ponumerowane u góry, wiersze oznaczone literami z boku, kwadrat co 256 pikseli: miejsce na "
      "mapie nazywa się np. A 00.",
      "Die Spalten des Gitters sind oben nummeriert, die Zeilen seitlich mit Buchstaben, ein Quadrat alle 256 Pixel: "
      "ein Ort auf der Karte heißt etwa A 00.")),
]
LANGUAGES = ("en", "pl", "de")
MARKERS = {"cartouche": (3090, 2760), "field-96": (1294, 1172), "woods": (1602, 1912), "grid": (150, 150)}


def survey_map_tour():
    service = SERVICES[MAP_URL]
    base = service["service"]["id"]
    scene = f"{base}/scene"
    tour = manifest(MAP_URL, "Image", "Survey map: a tour of its details, deep zoom (2D image)", {
        "camera": {"position": [0, 0, 4300], "target": [0, 0, 0], "up": [0, 1, 0], "fov": 45, "zoom": 1,
                   "distance": 4300, "perspectiveMode": "perspective"},
        "viewer": {"tour": {"autostart": True, "autoplay": True, "stepDuration": 8, "transitionDuration": 2.5, "loop": True}},
        "image": {"sharpen": 0.3},
    })
    tour["id"] = f"{base}/manifest-tour.json"
    tour["label"] = {"en": ["Survey map: a tour of its details"], "pl": ["Mapa pomiarowa: wycieczka po szczegółach"],
                     "de": ["Vermessungskarte: ein Rundgang durch ihre Details"]}
    tour["summary"] = {
        "en": ["A large map from its IIIF image service: six stops, each zoomed in on a detail only the full-resolution tiles show."],
        "pl": ["Duża mapa z serwisu obrazów IIIF: sześć przystanków, każdy z powiększeniem szczegółu, który pokazują dopiero kafle w pełnej rozdzielczości."],
        "de": ["Eine große Karte aus ihrem IIIF-Bilddienst: sechs Stationen, jede vergrößert auf ein Detail, das erst die Kacheln in voller Auflösung zeigen."],
    }
    items = []
    for index, (key, (px, py), distance, labels, texts) in enumerate(TOUR_STOPS, start=1):
        x, y = px - 2048, 1536 - py
        mx, my = MARKERS.get(key, (px, py))
        mx, my = mx - 2048, 1536 - my
        items.append({
            "id": f"{scene}/annotation/tour-{index:02d}-{key}",
            "type": "Annotation",
            "motivation": ["commenting"],
            "label": {lang: [label] for lang, label in zip(LANGUAGES, labels)},
            "created": GENERATED,
            "modified": GENERATED,
            "body": {"type": "Choice", "items": [
                {"type": "TextualBody", "value": text, "format": "text/plain", "language": [lang]}
                for lang, text in zip(LANGUAGES, texts)
            ]},
            "target": {
                "type": "SpecificResource",
                "source": {"id": scene, "type": "Scene"},
                "selector": [{"type": "PointSelector", "x": mx, "y": my, "z": 0}],
            },
            "AIM3DViewer": {
                "groupId": "", "key": "", "object": "", "targetId": "m0:root",
                "point": [mx, my, 0],
                "view": {"position": [x, y, distance], "target": [x, y, 0], "fov": 45},
            },
        })
    tour["items"][0]["annotations"][0]["items"] = items
    return tour


def main():
    for name, url, kind, label, block in MANIFESTS:
        path = OUT / name
        path.write_text(json.dumps(manifest(url, kind, label, block), indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"wrote {path}")
    path = OUT / "images-aim3d-survey-map-tour.json"
    path.write_text(json.dumps(survey_map_tour(), indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"wrote {path}")


if __name__ == "__main__":
    main()
