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
            elif isinstance(value, tuple):
                value = [float(item) for item in value]
            elif isinstance(value, bytes):
                value = value.rstrip(b"\x00").decode("ascii", "replace")
            elif not isinstance(value, int):
                value = float(value)
            exif[name] = value
    if gps:
        exif["gps"] = {"hasCoordinates": 2 in gps and 4 in gps}
        if 27 in gps:
            raw = gps[27]
            exif["gps"]["method"] = raw[8:].rstrip(b"\x00").decode("ascii", "replace") if isinstance(raw, bytes) else str(raw).rstrip("\x00")
    return {**file, "exif": exif or None}


if __name__ == "__main__":
    print(json.dumps(metadata(Path(sys.argv[1])), indent=2, ensure_ascii=False))
