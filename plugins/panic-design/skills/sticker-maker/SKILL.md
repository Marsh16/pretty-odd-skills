---
name: sticker-maker
description: "Make stickers from an idea, a photo or existing art: draws or cuts out the subject, adds a die-cut border, and exports files sized for WhatsApp, Telegram, iMessage or print. Use when the user says 'make a sticker', 'sticker pack', 'turn this photo into a sticker', 'WhatsApp sticker', or wants die-cut art. Not for app icons, logos or animated stickers."
---

# Sticker maker

Turn an idea or a picture into finished sticker files. Scripts are in `${CLAUDE_SKILL_DIR}/scripts`.

## 1. Settle the basics

Work these out from the request. Ask only if a wrong guess would waste the work.

- **Subject:** an idea to draw, a photo to cut out, or art that already exists.
- **Where it goes:** WhatsApp by default.
- **How many:** one, unless the user asks for a pack. For a pack, list the poses or feelings in one line each before you draw.

## 2. Get art with a transparent background

**From an idea:** draw it as an SVG on a square canvas with no background.

- One subject and one clear feeling. It must read at 100 px, so use big shapes and few details.
- Bold, even outlines, 3 to 6 flat colors, and a strong silhouette. Exaggerate the face or pose.
- Text: 1 to 3 words, large. Convert it to paths or use a font that is installed.
- Don't draw the outer white border. The script adds it.
- For a pack, keep the same character, palette and line width in every sticker.

Render the SVG to a 1024 px transparent PNG with a tool the machine has, such as `rsvg-convert -w 1024 art.svg -o art.png`, or headless Chrome:

```sh
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless \
  --user-data-dir="$(mktemp -d)" --default-background-color=00000000 \
  --window-size=1024,1024 --screenshot=/full/path/art.png file:///full/path/art.svg
```

Set `width="1024" height="1024"` on the SVG for the Chrome route.

**From a photo:** cut out the subject on the device (macOS 14 or later):

```sh
swift "${CLAUDE_SKILL_DIR}/scripts/cutout.swift" photo.jpg art.png
```

It keeps every clear subject in the photo. If it picks up too much, crop the photo first. On other systems, ask before you upload a personal photo to a background removal service.

**From existing art:** if it already has a transparent background, go to step 3.

## 3. Make the stickers

Set up Python once:

```sh
python3 -m venv ~/.cache/sticker-maker
~/.cache/sticker-maker/bin/pip install pillow
```

Then:

```sh
~/.cache/sticker-maker/bin/python "${CLAUDE_SKILL_DIR}/scripts/make_sticker.py" \
  art.png --out stickers --for whatsapp telegram
```

| `--for` | File |
| --- | --- |
| `whatsapp` | 512x512 WebP with a 16 px margin, up to 100 KB |
| `telegram` | WebP, longest side 512 px, up to 512 KB |
| `imessage` | 618x618 PNG, up to 500 KB |
| `print` | PNG at 300 DPI, longest side set by `--inches` (default 3) |

Options:

- `--border 4`: border width as a percent of the longest side. Try 3 for detailed art, 6 for chunky art, 0 for none.
- `--color white`: any color name or hex value.
- `--keep-holes`: keep gaps inside the art see-through, such as the middle of a donut.
- `--tray`: also make the 96x96 WhatsApp pack icon.

Pass several images at once to make a pack.

## 4. Look at the result

Open every sticker and check it on a light and a dark background, and at about 100 px:

- The subject and feeling are clear at small size.
- The border is even, with no stray specks or leftover background.
- Nothing is cut off, and any text is readable.

Fix the art and run the script again. Don't hand over a sticker you haven't looked at.

## 5. Hand over

Give the full path of the files and how to use them:

- **WhatsApp:** a loose WebP file is not a sticker pack. For one sticker, use WhatsApp's own sticker creator with the art. A full pack goes through a sticker maker app and needs 3 to 30 stickers.
- **Telegram:** send the files to the official `@Stickers` bot.
- **iMessage:** the files go into a sticker pack app in Xcode.
- **Print:** send the PNG to the print shop and ask if they need a separate cut line or bleed.

If the user plans to sell or publish the stickers, point out any art, character, logo or person they may need permission to use.
