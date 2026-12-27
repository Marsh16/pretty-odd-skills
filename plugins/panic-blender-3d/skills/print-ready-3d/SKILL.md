---
name: print-ready-3d
description: "Design a 3D model in Blender and slice it for the Bambu Lab A1, from an idea, sketch, photo, logo or chat. Gives a .blend file to edit and a sliced .gcode.3mf ready to print. Use when the user says 'make a 3D print', 'design something for my Bambu', 'custom button, charm, keychain, tag, stand or box', 'print this', or 'slice this STL'. Not for renders, game assets or animation."
---

# Print-ready 3D

Turn a request into a part that prints well the first time. Tools are in `${CLAUDE_SKILL_DIR}/scripts`. Needs Blender 4.5 or later and Bambu Studio.

## 1. Read the request

Pull these from the message, sketch or chat:

- **Size** in mm, and which side it measures. If it isn't clear, treat it as the widest side, and say so.
- **Job:** what it touches, carries or gets attached to. Sewn, worn, washed, hung?
- **Must-haves:** holes, names, logos, and anything drawn on top of a photo.
- **Colors:** assume one, unless the user has an AMS and wants more.

Ask only when a wrong guess would waste a print. Copy names and spelling exactly. A brand on a reference photo shows the style wanted; don't copy that brand's name or logo.

If a logo is small or blurry, redraw it as a few clean shapes. Don't trace the pixels.

## 2. Design for the printer

Starting points for a 0.4 mm nozzle:

| Feature | Use |
| --- | --- |
| Engraved or raised line | at least 0.5 mm wide, 0.4 to 0.8 mm deep |
| Gap between lines or letters | at least 0.9 mm, so a full wall fits between them |
| Lowercase text | size 4.5 or more, bold rounded font |
| Wall | at least 1.2 mm |
| Thin part that sticks out | at least 1.6 mm wide and 2 mm thick |
| Holes | add 0.2 mm, they print a little small |
| Parts that fit together | 0.2 mm gap for snug, 0.4 mm for loose |
| Overhang | up to 45 degrees without supports |

- Put a large flat face on the bed and the detail on top. Avoid supports if the shape allows it.
- Keep holes at least 1.5 mm from an edge if thread or a ring will pull on them.
- The printer takes 256 x 256 x 256 mm.
- For finer text, use a 0.2 mm nozzle if the user has one.
- To resize a model with text or small detail, rebuild it at the new size. Scaling shrinks lines and gaps below what the nozzle can draw.
- The sliced nozzle size must match the one on the printer. The A1 takes 0.2, 0.4, 0.6 and 0.8 mm. A value like 0.08 or 0.12 is a layer height.

## 3. Build it

Make a project folder outside this skill. Write `model.py` there with sizes as named values at the top, so changes are easy:

```python
import os, sys
sys.path.insert(0, os.environ["PRINTKIT"])
from printkit import *

WIDTH, THICK, DEPTH = 30, 3, 0.6
new_scene()
tag = disc(0, 0, WIDTH / 2, 0, THICK)
hole = disc(0, 11, 1.7, -1, THICK + 1)
name = text("hello", 6, THICK - DEPTH, THICK + 1, y=-2, gap=0.9,
            font="/System/Library/Fonts/Supplemental/Arial Rounded Bold.ttf")
finish(cut(tag, hole, *name), os.path.dirname(os.path.abspath(__file__)), "tag")
```

Shapes: `disc`, `prism` (any 2D outline), `capsule`, `stroke` (line drawing), `lathe` (spun profile), `text` (straight, or curved with `arc`). Combine them with `union` and `cut`. Make cutters stick out past the surface, never end exactly on it. For anything else, use `bpy` directly and still end with `finish`.

Build and slice, chained so a failed check never gets sliced:

```sh
export PRINTKIT="${CLAUDE_SKILL_DIR}/scripts"
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup \
  --python-exit-code 1 -P model.py \
  && python3 "$PRINTKIT/slice_a1.py" tag.stl --layer "0.12mm Fine" --show-z 2.7
```

`finish` stops with `NOT PRINTABLE` if the mesh is open, inside out or too big. Fix the model, don't skip the check.

Slicer options:

- `--layer`: `"0.20mm Standard"` for most things (default), `"0.12mm Fine"` for small detail.
- `--filament`: `"Bambu PLA Basic"` (default). Use `"Bambu PETG HF"` for things that get warm or wet.
- `--nozzle`, `--plate`, `--copies`, `--supports`, `--set wall_loops=3`.

It assumes a 0.4 mm nozzle, PLA and the textured plate. Ask if you don't know what is loaded, or state it in your summary.

## 4. Look before you hand over

1. Open both preview images. Does it match the request, with every must-have?
2. Use `--show-z` at a height inside the engraving, turn the SVG into an image, and look at it. This is what the nozzle really draws. Letters that merge or vanish here will print that way, even if the 3D preview looks perfect.
3. Read the size line. Check it against the size asked for, and that steep overhang is near 0 or supports are on.

Fix and rebuild until all three are right.

## 5. Hand over

Give full paths:

- `<name>.blend`: open in Blender to edit.
- `<name>.gcode.3mf`: open in Bambu Studio, check the preview, and print.

Then in a few lines: final size, print time, grams, nozzle, filament and plate it was sliced for, and any guess you made. Suggest one test print before a batch. Don't send anything to the printer yourself.

Point out safety limits when they matter: PLA softens in a hot car or a hot wash, and small parts are a choking risk on toys for young children.
