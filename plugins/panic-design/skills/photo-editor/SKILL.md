---
name: photo-editor
description: "Edit a photo the user gives you: add Christmas or other holiday decorations, greeting text, snow, string lights, hats, frames or stickers, and adjust warmth, brightness, contrast or color. Exports at full size. Use when the user says 'edit this photo', 'make it Christmassy', 'add Merry Christmas', 'put a Santa hat on', 'add text to this picture', or wants a holiday card from a photo. Not for cut-out stickers (use sticker-maker), drawing an image from nothing, or removing things from a photo."
---

# Photo editor

Draw decorations on top of a real photo. The photo itself is never redrawn, so people and pets still look like themselves. Everything runs on this machine. Scripts are in `${CLAUDE_SKILL_DIR}/scripts`.

## 1. Settle the request

You need the photo's file path. If the user pasted a picture and you have no path, ask them to save it and give you the path.

Work out the rest yourself: the occasion, the exact words, the mood, and where it will be used. For "make it Christmassy", choose a greeting, one main decoration and one background effect. Ask only about names or wording you cannot guess.

**Limits**

- Hats, accessories, text, frames, background effects and color changes are fine.
- Don't reshape or repaint a real person's face or body, make them look like they did something they didn't, or add anything sexual or demeaning.
- Don't change the clothes of anyone who may be under 18. A hat on top is fine.
- This skill cannot invent realistic new content or erase objects. If the user needs that, say so. Ask before you upload a personal photo to any online tool.

## 2. Prepare the photo

Set up Python once:

```sh
python3 -m venv ~/.cache/photo-editor
~/.cache/photo-editor/bin/pip install pillow
```

Use a new work folder outside the user's project for each photo:

```sh
~/.cache/photo-editor/bin/python "${CLAUDE_SKILL_DIR}/scripts/edit_photo.py" prep photo.jpg --work work
```

It prints the preview size, whether it found a subject, and the box and tilt of each face. Open `work/preview.jpg` to judge the photo and `work/grid.jpg` to read positions. If there is a subject, open `work/subject.png` and check that the cutout is clean.

HEIC photos work on a Mac. Subject and face detection need macOS 14; without them, place things by the grid.

## 3. Draw the layers

Write one or both of these as SVG. The `viewBox` must be `0 0 <width> <height>` from the preview size.

- `back.svg` goes behind the subject: big text, lights, glows, background decorations.
- `front.svg` goes over everything: hats, greeting text, corner decorations, frames.

Ready-made parts work in both files. Each one is a 100x100 square:

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1600">
  <use href="#santa-hat" x="410" y="180" width="380" height="380" transform="rotate(-6 580 480)"/>
  <use href="#bauble" x="40" y="0" width="120" height="120" color="#c2185b"/>
</svg>
```

Parts: `santa-hat`, `holly`, `candy-cane`, and these, which take a `color`: `bulb`, `bauble`, `snowflake`, `star`, `gift`. Draw anything else yourself, in the same soft-shaded style.

**Santa hat on a face.** The brim runs from 8% to 82% of the hat's width, at 80% of its height. For a face box `x, y, width, height`:

- Hat size = 1.6 × face width.
- Hat x = face center − 0.45 × hat size. Hat y = face top − 0.75 × hat size.
- Rotate by the face's `tilt` around the middle of the brim.
- To make the tip fall to the left, mirror the hat.
- Keep the brim above the eyebrows. Pets and side views have no face box, so use the grid, and never cover the eyes.

**Text**

- Use a font that is installed. On a Mac: `Snell Roundhand`, `Savoye LET` or `SignPainter` for script, `Didot` or `Baskerville` for classic, `Futura` or `Phosphate` for bold.
- Put it in a calm part of the photo, never across a face, at least 5% from each edge.
- Make it readable with a soft shadow: `style="filter:drop-shadow(0 3px 6px #0009)"`.
- Behind the subject, use it only if the words can still be read.

**Taste:** pick 2 or 3 colors that suit the photo, leave empty space, and match the direction of the light. One strong idea beats ten small ones.

## 4. Render

```sh
~/.cache/photo-editor/bin/python "${CLAUDE_SKILL_DIR}/scripts/edit_photo.py" render --work work \
  --back work/back.svg --front work/front.svg --snow 150 --lights 3 --warmth 15 \
  --out photo-christmas.jpg
```

Every layer and effect is optional.

| Option | What it does |
| --- | --- |
| `--snow N` | N snowflakes, most of them behind the subject. 100 to 300 looks natural |
| `--seed N` | A different snow pattern |
| `--lights N` | A light string in N swags along the top, behind the subject |
| `--warmth` | −100 cool to 100 warm. Stay within 25 for a natural look |
| `--brightness`, `--contrast`, `--saturation` | 1 means no change. Stay between 0.85 and 1.2 |
| `--flat` | Ignore the cutout. Use it when the cutout is wrong |

Save next to the original under a new name. Never overwrite the original.

## 5. Look at the result

Open `work/result.jpg` and check it, then fix the layers and render again until all of this is true:

- Eyes and faces are clear, and hats sit on the head at the right size and tilt.
- The text is spelled right, easy to read and not cut off.
- The edge between the subject and the back layer is clean.
- It still looks good at phone size.

## 6. Hand over

Give the full path of the finished file and one line on what you added. Mention that location and camera details were removed from the copy. Offer one specific change, such as a different greeting or less snow.
