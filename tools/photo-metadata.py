"""Print verified file and camera fields for one source image (requires Pillow)."""
import hashlib
import json
import sys
from pathlib import Path

from PIL import Image


def metadata(path):
    with Image.open(path) as image:
        main = image.getexif()
        tags = {**main, **main.get_ifd(34665)}
        gps = main.get_ifd(34853)
        file = {"format": image.format, "pixels": list(image.size),
                "sha256": hashlib.sha256(path.read_bytes()).hexdigest()}

    # Numeric EXIF tags avoid depending on names that differ between Pillow versions.
    fields = {
        271: "make", 272: "model", 42036: "lensModel", 305: "software",
        36867: "dateTimeOriginal", 37521: "subsecondsOriginal", 36881: "offsetOriginal",
        274: "orientation", 37386: "focalLengthMm", 41989: "equivalent35mm",
        33434: "exposureSeconds", 33437: "fNumber", 34855: "iso",
        41988: "digitalZoom", 37385: "flashCode", 41987: "whiteBalanceCode",
    }
    exif = {}
    for tag, name in fields.items():
        if tag in tags:
            value = tags[tag]
            if isinstance(value, str):
                value = value.rstrip("\x00").strip()
            elif not isinstance(value, int):
                value = float(value)
            exif[name] = value
    if gps:
        # Some edited files keep hemisphere letters but discard the coordinates.
        location = {}
        for tag, name in [(1, "latitudeRef"), (3, "longitudeRef"), (29, "dateUTC")]:
            if tag in gps:
                location[name] = gps[tag]
        for tag, name in [(2, "latitudeDMS"), (4, "longitudeDMS"), (7, "timeUTC")]:
            if tag in gps:
                location[name] = [float(v) for v in gps[tag]]
        if 27 in gps:
            location["method"] = gps[27][8:].rstrip(b"\x00").decode("ascii", "replace")
        if 6 in gps:
            location["altitudeM"] = float(gps[6]) * (-1 if gps.get(5) in (1, b"\x01") else 1)
        if 17 in gps:
            location["imageDirection"] = float(gps[17])
            location["directionRef"] = gps.get(16)
        exif["gps"] = location
    return {**file, "exif": exif or None}


if __name__ == "__main__":
    print(json.dumps(metadata(Path(sys.argv[1])), indent=2, ensure_ascii=False))
