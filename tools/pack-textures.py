# Regenerate the optional CC0 detail pack. Requires Python and Pillow.
import base64
import io
import json
import urllib.request
from PIL import Image
from pathlib import Path

materials = ("blue_plaster_weathered", "red_sandstone_pavement", "teak_veneer", "dry_ground_01", "concrete_floor_worn_001")
size = 512

def https_url(url):
    if not url.startswith("https://"):
        raise ValueError("Texture sources must use HTTPS")
    return url


class TextureRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return super().redirect_request(req, fp, code, msg, headers, https_url(newurl))


opener = urllib.request.build_opener(TextureRedirect())


def load(value):
    request = urllib.request.Request(https_url(value), headers={"User-Agent": "RajSee Villa offline material pack"})
    with opener.open(request, timeout=30) as response:
        return response.read()

def read(maps, key):
    return Image.open(io.BytesIO(load(maps[key]["1k"]["jpg"]["url"]))).resize((size, size), Image.Resampling.LANCZOS)

def encode(img, quality):
    data = io.BytesIO()
    img.save(data, format="JPEG", quality=quality, subsampling=0, optimize=True)
    return "data:image/jpeg;base64," + base64.b64encode(data.getvalue()).decode()

if __name__ == "__main__":
    items = []
    for name in materials:
        maps = json.loads(load("https://api.polyhaven.com/files/" + name))
        luminance = read(maps, "Diffuse").convert("L")
        x, y, _ = read(maps, "nor_gl").convert("RGB").split()
        roughness = read(maps, "Rough").convert("L")
        detail = Image.merge("RGB", (x, y, roughness))
        items.append([encode(luminance, 85), encode(detail, 86)])
        print(name, *(len(s) for s in items[-1]), flush=True)
    destination = Path(__file__).resolve().parents[1] / "src" / "advanced" / "texture-data.js"
    destination.write_text("// Generated Poly Haven CC0 detail maps. See docs/realistic-view.md.\nRajSee.adv.textureMaps = " + json.dumps(items, indent=2) + ";\n", encoding="utf-8", newline="\n")
