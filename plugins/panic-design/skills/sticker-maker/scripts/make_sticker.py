#!/usr/bin/env python3
"""Turn transparent art into sticker files with a die-cut border.

Needs: pillow
Example: make_sticker.py art.png --out stickers --for whatsapp telegram
"""
import argparse
import io
import math
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageColor, ImageDraw, ImageFilter, ImageOps

WORK = 1024  # longest side of the art for chat stickers, before the final resize
MASK_MAX = 1400  # border shapes are worked out at this size or smaller


def grow(mask, radius):
    """Widen a mask by `radius` pixels with round corners."""
    grown = mask.copy()
    for ring in (radius, radius * 0.75, radius * 0.5, radius * 0.25):
        steps = max(8, math.ceil(2 * math.pi * ring / 1.5))
        for step in range(steps):
            angle = 2 * math.pi * step / steps
            moved = Image.new("L", mask.size)
            moved.paste(mask, (round(ring * math.cos(angle)), round(ring * math.sin(angle))))
            grown = ImageChops.lighter(grown, moved)
    return grown


def fill_holes(mask):
    """Fill see-through areas that the border fully surrounds."""
    small = mask.copy()
    small.thumbnail((400, 400))
    small = ImageOps.expand(small.point(lambda v: 255 if v > 127 else 0), 1, 0)
    ImageDraw.floodfill(small, (0, 0), 128)
    holes = small.point(lambda v: 255 if v == 0 else 0).crop((1, 1, small.width - 1, small.height - 1))
    holes = holes.filter(ImageFilter.MaxFilter(3)).resize(mask.size, Image.BILINEAR)
    return ImageChops.lighter(mask, holes)


def die_cut(art, border, color, keep_holes):
    """Add a solid border `border` pixels wide around the art."""
    pad = math.ceil(border) + 4
    canvas = Image.new("RGBA", (art.width + 2 * pad, art.height + 2 * pad))
    canvas.paste(art, (pad, pad))
    if border <= 0:
        return canvas.crop(canvas.getchannel("A").getbbox())
    alpha = canvas.getchannel("A")
    scale = min(1, MASK_MAX / max(canvas.size))
    if scale < 1:
        alpha = alpha.resize(tuple(round(n * scale) for n in canvas.size), Image.LANCZOS)
    mask = grow(alpha, border * scale)
    if not keep_holes:
        mask = fill_holes(mask)
    # A light blur and contrast pass gives a smooth edge.
    mask = mask.filter(ImageFilter.GaussianBlur(1.5)).point(lambda v: max(0, min(255, (v - 96) * 4)))
    if scale < 1:
        mask = mask.resize(canvas.size, Image.BICUBIC)
    base = Image.new("RGBA", canvas.size, color + (0,))
    base.putalpha(mask)
    base.alpha_composite(canvas)
    return base.crop(base.getchannel("A").getbbox())


def fit(image, side):
    scale = side / max(image.size)
    size = tuple(max(1, round(n * scale)) for n in image.size)
    return image.resize(size, Image.LANCZOS)


def on_square(image, side, margin):
    image = fit(image, side - 2 * margin)
    canvas = Image.new("RGBA", (side, side))
    canvas.paste(image, ((side - image.width) // 2, (side - image.height) // 2))
    return canvas


def save_webp(image, path, limit):
    for quality in range(95, 4, -10):
        data = io.BytesIO()
        image.save(data, "WEBP", quality=quality, method=6)
        if data.tell() <= limit:
            path.write_bytes(data.getvalue())
            return
    sys.exit(f"Cannot get {path.name} under {limit // 1000} KB. Simplify the art.")


def save_png(image, path, limit):
    for candidate in (image, *(image.quantize(n, method=Image.Quantize.FASTOCTREE) for n in (256, 128, 64))):
        data = io.BytesIO()
        candidate.save(data, "PNG", optimize=True)
        if data.tell() <= limit:
            path.write_bytes(data.getvalue())
            return
    sys.exit(f"Cannot get {path.name} under {limit // 1000} KB. Simplify the art.")


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("art", nargs="+", type=Path, help="images with a transparent background")
    p.add_argument("--out", type=Path, default=Path("stickers"))
    p.add_argument("--for", dest="targets", nargs="+", default=["whatsapp"],
                   choices=["whatsapp", "telegram", "imessage", "print"])
    p.add_argument("--border", type=float, default=4, help="border width, percent of the longest side (0 for none)")
    p.add_argument("--color", default="white", help="border color, such as white or #FCEE0C")
    p.add_argument("--inches", type=float, default=3, help="longest side of the print file")
    p.add_argument("--keep-holes", action="store_true", help="leave gaps inside the art transparent")
    p.add_argument("--tray", action="store_true", help="also make the WhatsApp pack icon from the first image")
    a = p.parse_args()
    if not 0 <= a.border <= 20:
        p.error("--border must be from 0 to 20")
    if not 0 < a.inches <= 24:
        p.error("--inches must be above 0 and at most 24")
    if len({path.stem for path in a.art}) != len(a.art):
        p.error("each image needs a different file name")
    try:
        color = ImageColor.getrgb(a.color)[:3]
    except ValueError:
        p.error(f"unknown color: {a.color}")
    a.out.mkdir(parents=True, exist_ok=True)

    for index, path in enumerate(a.art):
        try:
            art = ImageOps.exif_transpose(Image.open(path)).convert("RGBA")
        except OSError as error:
            sys.exit(f"Cannot read {path}: {error}")
        alpha = art.getchannel("A")
        if alpha.getextrema()[1] < 128:
            sys.exit(f"{path} is empty or almost fully transparent.")
        if alpha.getextrema()[0] > 127:
            sys.exit(f"{path} has no transparent background. Cut out the subject first.")
        art = art.crop(alpha.point(lambda v: 255 if v > 8 else 0).getbbox())
        sticker = die_cut(fit(art, WORK), WORK * a.border / 100, color, a.keep_holes)

        made = []
        if "whatsapp" in a.targets:
            made.append(a.out / f"{path.stem}-whatsapp.webp")
            save_webp(on_square(sticker, 512, 16), made[-1], 100_000)
        if "telegram" in a.targets:
            made.append(a.out / f"{path.stem}-telegram.webp")
            save_webp(fit(sticker, 512), made[-1], 512_000)
        if "imessage" in a.targets:
            made.append(a.out / f"{path.stem}-imessage.png")
            save_png(on_square(sticker, 618, 12), made[-1], 500_000)
        if "print" in a.targets:
            side = round(a.inches * 300)
            big = die_cut(fit(art, side), side * a.border / 100, color, a.keep_holes)
            made.append(a.out / f"{path.stem}-print.png")
            fit(big, side).save(made[-1], dpi=(300, 300))
            if max(art.size) < side * 0.8:
                print(f"Warning: {path.name} is only {max(art.size)} px, so a {a.inches:g} inch print may look soft.")
        if a.tray and index == 0:
            made.append(a.out / "tray.png")
            save_png(on_square(sticker, 96, 2), made[-1], 50_000)
        for f in made:
            with Image.open(f) as result:
                print(f"{f}  {result.width}x{result.height}  {f.stat().st_size / 1000:.0f} KB")


if __name__ == "__main__":
    main()
