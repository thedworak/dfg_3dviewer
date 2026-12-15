#!/usr/bin/env python3
"""Write tests/fixtures/dicom/: small synthetic DICOM series in the
compressed and multi-frame forms the viewer reads in the browser
(viewer/dicom-reader.js, viewer/dicom-codecs.js), each with the values it
must decode to. Made up here (a cylinder of "bone" in "water"), no scan of
anyone.

    rle/            4 CT slices, RLE Lossless, signed 16-bit (pixel
                    representation 1), rescale 1 / 0
    jpeg-lossless/  4 CT slices, JPEG Lossless SV1 (process 14, first-order
                    prediction), unsigned 16-bit with intercept -1024 -
                    encoded by the small encoder below
    jpeg-baseline/  4 slices, JPEG baseline (8-bit, lossy; Pillow)
    enhanced-ct.dcm one Enhanced CT file of 6 frames, RLE, its frames stored
                    in reverse order along the slice normal (their
                    positions in the per-frame functional groups), the
                    orientation, pixel spacing and rescale in the shared ones,
                    the stack turned 15° about z
    expected.json   for each: rows, columns, the slices' rescaled values in
                    stack order (flattened, as integers; for the lossy JPEG
                    the values before encoding)

Deterministic: fixed UIDs and values. Needs numpy and pydicom (and Pillow
for jpeg-baseline/).

Usage: python3 scripts/build-dicom-codec-fixtures.py [output folder]
"""

import io
import json
import math
import sys
from pathlib import Path

import numpy as np
import pydicom
from pydicom.dataset import Dataset, FileMetaDataset
from pydicom.encaps import encapsulate
from pydicom.sequence import Sequence
from pydicom.uid import ExplicitVRLittleEndian, JPEGBaseline8Bit, JPEGLosslessSV1, RLELossless

OUT = Path(__file__).resolve().parent.parent / "tests" / "fixtures" / "dicom"
ROWS, COLUMNS, SLICES = 48, 64, 4
CT_IMAGE = "1.2.840.10008.5.1.4.1.1.2"
ENHANCED_CT = "1.2.840.10008.5.1.4.1.1.2.1"
ROOT = "1.2.826.0.1.3680043.10.1077."


def phantom(slices, signed=True):
    """Hounsfield units: water 0, a bone cylinder ~1000 growing with z, air
    -1000 in the corners."""
    z, y, x = np.mgrid[0:slices, 0:ROWS, 0:COLUMNS]
    r = np.hypot(x - COLUMNS / 2, y - ROWS / 2)
    hu = np.where(r < 8 + 2 * z, 1000 + 40 * z, 0) + (x + y) % 7
    hu = np.where(r > 30, -1000, hu)
    return hu.astype(np.int16 if signed else np.int32)


def base(series, number, sop_class=CT_IMAGE, syntax=ExplicitVRLittleEndian, instance=1):
    meta = FileMetaDataset()
    meta.MediaStorageSOPClassUID = sop_class
    meta.MediaStorageSOPInstanceUID = f"{ROOT}{number}.{instance}"
    meta.TransferSyntaxUID = syntax
    ds = Dataset()
    ds.file_meta = meta
    ds.SOPClassUID = sop_class
    ds.SOPInstanceUID = meta.MediaStorageSOPInstanceUID
    ds.Modality = "CT"
    ds.SeriesInstanceUID = f"{ROOT}{number}"
    ds.StudyInstanceUID = f"{ROOT}0"
    ds.SeriesNumber = number
    ds.SeriesDescription = series
    ds.PatientName = "Phantom"
    ds.Rows, ds.Columns = ROWS, COLUMNS
    ds.SamplesPerPixel = 1
    ds.PhotometricInterpretation = "MONOCHROME2"
    ds.RescaleType = "HU"
    return ds


def slice_series(folder, series, number, values, syntax, encode, signed, intercept=0, bits=16):
    folder.mkdir(parents=True, exist_ok=True)
    for z in range(values.shape[0]):
        ds = base(series, number, syntax=syntax, instance=z + 1)
        ds.InstanceNumber = z + 1
        ds.ImagePositionPatient = [0, 0, 2.5 * z]
        ds.ImageOrientationPatient = [1, 0, 0, 0, 1, 0]
        ds.PixelSpacing = [0.5, 0.5]
        ds.SliceThickness = 2.5
        ds.BitsAllocated = ds.BitsStored = bits
        ds.HighBit = bits - 1
        ds.PixelRepresentation = 1 if signed else 0
        ds.RescaleIntercept, ds.RescaleSlope = intercept, 1
        stored = values[z] - intercept
        ds.PixelData = encapsulate([encode(stored)])
        ds["PixelData"].is_undefined_length = True
        ds["PixelData"].VR = "OB"
        # Files without an extension, as scanners write them.
        ds.save_as(folder / f"IM{z + 1:04d}", enforce_file_format=True)


def packbits(data):
    """A PackBits segment: runs of 3 or more the same byte replicated,
    the rest in literal runs of up to 128."""
    out, i, n = bytearray(), 0, len(data)
    while i < n:
        run = 1
        while i + run < n and run < 128 and data[i + run] == data[i]:
            run += 1
        if run >= 3:
            out += bytes([(257 - run) & 0xFF, data[i]])
            i += run
            continue
        start = i
        while i < n and i - start < 128 and not (i + 2 < n and data[i] == data[i + 1] == data[i + 2]):
            i += 1
        out += bytes([i - start - 1]) + bytes(data[start:i])
    if len(out) % 2:
        out.append(0)
    return bytes(out)


def rle(stored, signed=True):
    """RLE Lossless: a 64-byte header, then the most significant byte of
    every pixel as one segment, the least significant as the next."""
    frame = stored.astype(">i2" if signed else ">u2").view(np.uint8).reshape(-1, 2)
    segments = [packbits(frame[:, 0].tobytes()), packbits(frame[:, 1].tobytes())]
    header = [len(segments)] + [0] * 15
    at = 64
    for k, segment in enumerate(segments):
        header[k + 1] = at
        at += len(segment)
    return np.array(header, dtype="<u4").tobytes() + b"".join(segments)


# JPEG lossless, process 14, selection value 1 (the left neighbour), 16-bit.

def jpeg_lossless(stored):
    samples = stored.astype(np.int64) & 0xFFFF
    rows, cols = samples.shape
    out = bytearray(b"\xff\xd8")
    out += b"\xff\xc3" + (11).to_bytes(2, "big") + bytes([16]) + rows.to_bytes(2, "big") + cols.to_bytes(2, "big")
    out += bytes([1, 1, 0x11, 0])
    # One Huffman table: the 17 categories, each a 5-bit code.
    counts = [0] * 16
    counts[4] = 17
    out += b"\xff\xc4" + (3 + 16 + 17).to_bytes(2, "big") + bytes([0x00]) + bytes(counts) + bytes(range(17))
    out += b"\xff\xda" + (8).to_bytes(2, "big") + bytes([1, 1, 0x00, 1, 0, 0])
    bits = []
    for y in range(rows):
        for x in range(cols):
            if x == 0 and y == 0:
                predicted = 1 << 15
            elif y == 0:
                predicted = samples[y, x - 1]
            elif x == 0:
                predicted = samples[y - 1, x]
            else:
                predicted = samples[y, x - 1]
            diff = int(samples[y, x] - predicted) & 0xFFFF
            if diff >= 0x8000:
                diff -= 0x10000
            category = 16 if diff == -0x8000 else abs(diff).bit_length()
            bits.append((category, 5))
            if 0 < category < 16:
                extra = diff if diff > 0 else diff + (1 << category) - 1
                bits.append((extra & ((1 << category) - 1), category))
    data = bytearray()
    accumulator, count = 0, 0
    for value, length in bits:
        accumulator = (accumulator << length) | value
        count += length
        while count >= 8:
            count -= 8
            byte = (accumulator >> count) & 0xFF
            data.append(byte)
            if byte == 0xFF:
                data.append(0)
    if count:
        byte = ((accumulator << (8 - count)) | ((1 << (8 - count)) - 1)) & 0xFF
        data.append(byte)
        if byte == 0xFF:
            data.append(0)
    out += data + b"\xff\xd9"
    return bytes(out)


def jpeg_baseline(stored):
    from PIL import Image  # noqa: PLC0415

    buffer = io.BytesIO()
    Image.fromarray(stored.astype(np.uint8), "L").save(buffer, "JPEG", quality=95)
    return buffer.getvalue()


def enhanced(path, values):
    """6 frames of one Enhanced CT file, stored from the top down, the stack
    turned 15° about z."""
    frames = values.shape[0]
    ds = base("Enhanced CT", 4, sop_class=ENHANCED_CT, syntax=RLELossless)
    ds.NumberOfFrames = frames
    ds.BitsAllocated = ds.BitsStored = 16
    ds.HighBit = 15
    ds.PixelRepresentation = 1
    angle = math.radians(15)
    c, s = math.cos(angle), math.sin(angle)
    shared = Dataset()
    orientation = Dataset()
    orientation.ImageOrientationPatient = [round(c, 6), round(s, 6), 0, round(-s, 6), round(c, 6), 0]
    shared.PlaneOrientationSequence = Sequence([orientation])
    measures = Dataset()
    measures.PixelSpacing = [0.5, 0.5]
    measures.SliceThickness = 1.25
    shared.PixelMeasuresSequence = Sequence([measures])
    transform = Dataset()
    transform.RescaleIntercept, transform.RescaleSlope, transform.RescaleType = 0, 1, "HU"
    shared.PixelValueTransformationSequence = Sequence([transform])
    ds.SharedFunctionalGroupsSequence = Sequence([shared])
    per_frame = []
    stored_order = list(range(frames))[::-1]
    for z in stored_order:
        item = Dataset()
        position = Dataset()
        position.ImagePositionPatient = [0, 0, 1.25 * z]
        item.PlanePositionSequence = Sequence([position])
        per_frame.append(item)
    ds.PerFrameFunctionalGroupsSequence = Sequence(per_frame)
    ds.PixelData = encapsulate([rle(values[z]) for z in stored_order], has_bot=True)
    ds["PixelData"].is_undefined_length = True
    ds["PixelData"].VR = "OB"
    ds.save_as(path, enforce_file_format=True)


def main():
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else OUT
    out.mkdir(parents=True, exist_ok=True)
    expected = {}
    values = phantom(SLICES)
    slice_series(out / "rle", "RLE", 1, values, RLELossless, rle, signed=True)
    expected["rle"] = {"rows": ROWS, "columns": COLUMNS, "values": values.ravel().tolist()}
    values = phantom(SLICES, signed=False)
    slice_series(out / "jpeg-lossless", "JPEG lossless", 2, values, JPEGLosslessSV1, jpeg_lossless, signed=False, intercept=-1024)
    expected["jpeg-lossless"] = {"rows": ROWS, "columns": COLUMNS, "values": values.ravel().tolist()}
    try:
        gray = (np.clip(phantom(SLICES), -1000, 1500) + 1000) // 10
        slice_series(out / "jpeg-baseline", "JPEG baseline", 3, gray, JPEGBaseline8Bit, jpeg_baseline, signed=False, bits=8)
        expected["jpeg-baseline"] = {"rows": ROWS, "columns": COLUMNS, "values": gray.ravel().tolist(), "lossy": True}
    except ImportError:
        print("skipped jpeg-baseline/: Pillow is not installed", file=sys.stderr)
    values = phantom(6)
    enhanced(out / "enhanced-ct.dcm", values)
    expected["enhanced-ct.dcm"] = {"rows": ROWS, "columns": COLUMNS, "values": values.ravel().tolist()}
    (out / "expected.json").write_text(json.dumps(expected, separators=(",", ":")) + "\n")
    for path in sorted(out.rglob("*")):
        if path.is_file():
            print(path.relative_to(out), path.stat().st_size)


if __name__ == "__main__":
    main()
