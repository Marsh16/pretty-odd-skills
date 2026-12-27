#!/usr/bin/env python3
"""Decorate a photo: draw SVG layers behind and in front of its subject.

Needs: pillow, Google Chrome. Subject and face detection need macOS 14 or later.
Example:
  edit_photo.py prep photo.jpg --work work
  edit_photo.py render --work work --front work/front.svg --out photo-christmas.jpg
"""
import argparse
import json
import os
import random
import re
import shutil
import subprocess
import sys
import tempfile
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageCms, ImageDraw, ImageEnhance, ImageOps

HERE = Path(__file__).resolve().parent
PREVIEW = 1600  # longest side of the preview; every layer is drawn in its coordinates
RENDER_MAX = 4096  # layers for larger photos are rendered at this size, then enlarged
CHROMES = [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "google-chrome", "google-chrome-stable", "chromium",
]
BULBS = ["#ff4d4d", "#ffd84d", "#4dd17a", "#4da3ff", "#ff8ad1"]


def open_photo(path):
    """Open a photo, using the macOS converter for formats Pillow cannot read."""
    try:
        image = Image.open(path)
        image.load()
        return image
    except OSError:
        if not path.is_file() or not shutil.which("sips"):
            sys.exit(f"Cannot read {path}")
    with tempfile.TemporaryDirectory() as folder:
        copy = Path(folder) / "photo.png"
        done = subprocess.run(["sips", "-s", "format", "png", str(path), "--out", str(copy)], capture_output=True)
        if done.returncode or not copy.exists():
            sys.exit(f"Cannot read {path}")
        image = Image.open(copy)
        image.load()
        return image


def prep(a):
    a.work.mkdir(parents=True, exist_ok=True)
    photo = ImageOps.exif_transpose(open_photo(a.photo))
    profile = photo.info.get("icc_profile") if photo.mode in ("RGB", "RGBA", "P") else None
    if "A" in photo.getbands() or "transparency" in photo.info:
        photo = photo.convert("RGBA")
        flat = Image.new("RGBA", photo.size, "white")
        flat.alpha_composite(photo)
        photo = flat
    photo = photo.convert("RGB")
    photo.save(a.work / "base.png", icc_profile=profile)

    preview = photo.copy()
    preview.thumbnail((PREVIEW, PREVIEW), Image.LANCZOS)
    scale = photo.width / preview.width
    preview.save(a.work / "preview.jpg", quality=90, icc_profile=profile)

    subject = a.work / "subject.png"
    if subject.exists():
        subject.unlink()
    faces = []
    if shutil.which("swift"):
        done = subprocess.run(["swift", str(HERE / "look.swift"), str(a.work / "base.png"), str(subject)],
                              capture_output=True, text=True)
        if done.returncode:
            print(f"No subject or face detection: {done.stderr.strip()[-300:]}", file=sys.stderr)
        else:
            faces = [{k: round(v if k == "tilt" else v / scale, 1) for k, v in face.items()}
                     for face in json.loads(done.stdout)]

    grid = preview.copy()
    draw = ImageDraw.Draw(grid)
    for n in range(0, max(grid.size), 100):
        for line in ((n, 0, n, grid.height), (0, n, grid.width, n)):
            draw.line(line, fill="white" if n % 500 else "yellow")
        for spot in ((n + 3, 2), (3, n + 2)):
            draw.text(spot, str(n), fill="yellow", stroke_width=2, stroke_fill="black")
    for face in faces:
        x, y = face["x"], face["y"]
        draw.rectangle((x, y, x + face["width"], y + face["height"]), outline="red", width=3)
    grid.save(a.work / "grid.jpg", quality=85)

    info = {"width": preview.width, "height": preview.height, "photo": list(photo.size),
            "subject": subject.exists(), "faces": faces}
    (a.work / "info.json").write_text(json.dumps(info, indent=2))
    print(json.dumps(info, indent=2))


def draw_snow(count, info, seed):
    """Return snow as (behind, in front). Flakes in front stay off faces."""
    rng = random.Random(seed)
    width, height = info["width"], info["height"]
    unit = max(width, height) / 1600
    behind, front = [], []
    for n in range(count):
        near = n % 6 == 0
        x, y = rng.uniform(0, width), rng.uniform(0, height)
        r = rng.uniform(6, 13) * unit if near else rng.uniform(1.5, 5) * unit
        if near and any(f["x"] - r < x < f["x"] + f["width"] + r and f["y"] - r < y < f["y"] + f["height"] + r
                        for f in info["faces"]):
            continue
        blur = ' filter="url(#soft)"' if near else ""
        (front if near else behind).append(
            f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}" fill="#fff" '
            f'opacity="{rng.uniform(.45, .7) if near else rng.uniform(.6, .95):.2f}"{blur}/>')
    return "".join(behind), "".join(front)


def draw_lights(swags, info):
    """Return a string of glowing bulbs that hangs along the top edge."""
    width, unit = info["width"], max(info["width"], info["height"]) / 1600
    span, sag, top = width / swags, min(110 * unit, info["height"] * .12), 8 * unit
    per_swag = max(3, round(span / (75 * unit)))
    wire, bulbs = f"M0 {top:.1f}", []
    for swag in range(swags):
        x = swag * span
        wire += f" Q{x + span / 2:.1f} {top + 2 * sag:.1f} {x + span:.1f} {top:.1f}"
        for n in range(per_swag):
            t = (n + .5) / per_swag
            y = top + 4 * sag * t * (1 - t)
            color = BULBS[(swag * per_swag + n) % len(BULBS)]
            size = 46 * unit
            bulbs.append(f'<circle cx="{x + t * span:.1f}" cy="{y + size * .55:.1f}" r="{size:.1f}" '
                         f'fill="{color}" opacity=".45" filter="url(#glow)"/>'
                         f'<use href="#bulb" x="{x + t * span - size / 2:.1f}" y="{y - size * .08:.1f}" '
                         f'width="{size:.1f}" height="{size:.1f}" color="{color}"/>')
    return f'<path d="{wire}" fill="none" stroke="#1d3b2a" stroke-width="{4 * unit:.1f}"/>' + "".join(bulbs)


def layer_body(path, info):
    """Return the contents of a layer file, checking that it uses preview coordinates."""
    if not path:
        return ""
    match = re.search(r"<svg\b([^>]*)>(.*)</svg>", path.read_text(), re.S)
    if not match:
        sys.exit(f"{path} is not an SVG")
    want = f'0 0 {info["width"]} {info["height"]}'
    box = re.search(r'viewBox="([^"]*)"', match.group(1))
    if not box or " ".join(box.group(1).split()) != want:
        sys.exit(f'{path} needs viewBox="{want}"')
    return match.group(2)


def rasterize(body, info, size, profile):
    """Render SVG content to a transparent image of `size`, in the photo's color profile."""
    chrome = os.environ.get("CHROME") or next((c for c in CHROMES if shutil.which(c)), None)
    if not chrome:
        sys.exit("Google Chrome not found. Set CHROME to its full path.")
    scale = min(1, RENDER_MAX / max(size))
    width, height = (max(1, round(n * scale)) for n in size)
    parts = re.search(r"<defs>.*</defs>", (HERE / "parts.svg").read_text(), re.S).group(0)
    unit = max(info["width"], info["height"]) / 1600
    filters = (f'<filter id="soft" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="{2.5 * unit}"/></filter>'
               f'<filter id="glow" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="{16 * unit}"/></filter>')
    page = (f'<!doctype html><meta charset="utf-8"><style>body{{margin:0;background:transparent}}svg{{display:block}}</style>'
            f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="{width}" '
            f'height="{height}" viewBox="0 0 {info["width"]} {info["height"]}" preserveAspectRatio="none">'
            f'{parts}<defs>{filters}</defs>{body}</svg>')
    folder = tempfile.mkdtemp()
    try:
        source, shot = Path(folder) / "layer.html", Path(folder) / "layer.png"
        source.write_text(page)
        # The window is larger than the drawing because headless Chrome can lose some of its height.
        done = subprocess.run(
            [chrome, "--headless", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
             "--force-color-profile=srgb", "--default-background-color=00000000",
             f"--user-data-dir={folder}/chrome", f"--window-size={max(width, 600)},{height + 200}",
             f"--screenshot={shot}", source.as_uri()], capture_output=True, text=True, timeout=120)
        if not shot.exists():
            sys.exit(f"Chrome could not draw the layer: {done.stderr[-500:]}")
        layer = Image.open(shot).convert("RGBA").crop((0, 0, width, height))
    finally:
        # Chrome can still be closing its profile, so leftovers are not an error.
        shutil.rmtree(folder, ignore_errors=True)
    if profile:
        alpha = layer.getchannel("A")
        layer = ImageCms.profileToProfile(layer.convert("RGB"), ImageCms.createProfile("sRGB"),
                                          ImageCms.ImageCmsProfile(BytesIO(profile)))
        layer.putalpha(alpha)
    return layer if layer.size == size else layer.resize(size, Image.LANCZOS)


def tone(photo, a):
    if a.warmth:
        red, green, blue = photo.split()
        red = red.point(lambda v: min(255, round(v * (1 + a.warmth / 400))))
        blue = blue.point(lambda v: min(255, round(v * (1 - a.warmth / 400))))
        photo = Image.merge("RGB", (red, green, blue))
    for kind, value in ((ImageEnhance.Brightness, a.brightness), (ImageEnhance.Contrast, a.contrast),
                        (ImageEnhance.Color, a.saturation)):
        if value != 1:
            photo = kind(photo).enhance(value)
    return photo


def render(a):
    if not (a.work / "info.json").exists():
        sys.exit(f"{a.work} is not ready. Run prep first.")
    info = json.loads((a.work / "info.json").read_text())
    base = Image.open(a.work / "base.png")
    profile = base.info.get("icc_profile")
    photo = tone(base.convert("RGB"), a)
    snow_behind, snow_front = draw_snow(a.snow, info, a.seed)
    lights = draw_lights(a.lights, info) if a.lights else ""
    behind = snow_behind + lights + layer_body(a.back, info)
    front = layer_body(a.front, info) + snow_front

    result = photo.convert("RGBA")
    if behind:
        result.alpha_composite(rasterize(behind, info, photo.size, profile))
        if info["subject"] and not a.flat:
            mask = Image.open(a.work / "subject.png").convert("RGBA").getchannel("A")
            result.paste(photo, (0, 0), mask if mask.size == photo.size else mask.resize(photo.size))
    if front:
        result.alpha_composite(rasterize(front, info, photo.size, profile))

    result = result.convert("RGB")
    a.out.parent.mkdir(parents=True, exist_ok=True)
    options = {"quality": 95, "subsampling": 0} if a.out.suffix.lower() in (".jpg", ".jpeg") else {}
    result.save(a.out, icc_profile=profile, **options)
    result.thumbnail((PREVIEW, PREVIEW), Image.LANCZOS)
    result.save(a.work / "result.jpg", quality=90, icc_profile=profile)
    print(f"Saved {a.out.resolve()} ({photo.width}x{photo.height})\nCheck {(a.work / 'result.jpg').resolve()}")


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = p.add_subparsers(dest="command", required=True)
    one = sub.add_parser("prep", help="make the preview, the grid and the subject cutout")
    one.add_argument("photo", type=Path)
    one.add_argument("--work", type=Path, required=True)
    two = sub.add_parser("render", help="put the layers on the photo at full size")
    two.add_argument("--work", type=Path, required=True)
    two.add_argument("--out", type=Path, required=True)
    two.add_argument("--back", type=Path, help="SVG drawn behind the subject")
    two.add_argument("--front", type=Path, help="SVG drawn over everything")
    two.add_argument("--flat", action="store_true", help="ignore the cutout and draw the back layer over the subject")
    two.add_argument("--snow", type=int, default=0, metavar="N", help="add N snowflakes, 100 to 300 looks natural")
    two.add_argument("--seed", type=int, default=1, help="change the snow pattern")
    two.add_argument("--lights", type=int, default=0, metavar="N", help="hang a light string in N swags along the top")
    two.add_argument("--warmth", type=float, default=0, help="-100 (cool) to 100 (warm)")
    for name in ("brightness", "contrast", "saturation"):
        two.add_argument(f"--{name}", type=float, default=1, help="1 means no change")
    a = p.parse_args()
    if a.command == "render":
        if a.out.suffix.lower() not in (".jpg", ".jpeg", ".png", ".webp"):
            p.error("--out must end in .jpg, .png or .webp")
        if not 0 <= a.snow <= 5000 or not 0 <= a.lights <= 20 or not -100 <= a.warmth <= 100:
            p.error("--snow goes up to 5000, --lights up to 20, --warmth from -100 to 100")
    prep(a) if a.command == "prep" else render(a)


if __name__ == "__main__":
    main()
