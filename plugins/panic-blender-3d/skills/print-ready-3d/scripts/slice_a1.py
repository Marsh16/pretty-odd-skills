#!/usr/bin/env python3
"""Slice an STL for the Bambu Lab A1 with Bambu Studio. No extra packages needed.

Example: slice_a1.py button.stl --layer "0.12mm Fine" --copies 4
Writes <name>.gcode.3mf, and with --show-z an SVG of the real toolpath at that height.
"""
import argparse
import json
import math
import re
import shutil
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

APP = Path("/Applications/BambuStudio.app/Contents")


def load(folder, name):
    """Read a Bambu preset and everything it inherits, as one flat preset."""
    path = folder / f"{name}.json"
    if not path.exists():
        options = sorted(p.stem for p in folder.glob("*@BBL A1*.json") if "@BBL A1M" not in p.stem)
        sys.exit(f"No preset called '{name}'. Options:\n  " + "\n  ".join(options))
    own = json.loads(path.read_text())
    flat = load(folder, own["inherits"]) if own.get("inherits") else {}
    for extra in own.get("include", []):
        flat.update({k: v for k, v in load(folder, extra).items() if k not in ("name", "instantiation")})
    flat.update(own)
    flat.pop("inherits", None)
    flat.pop("include", None)
    return flat


def toolpath_svg(gcode, z, path, width):
    """Draw the extrusions of the layer closest to height z."""
    layers, now, x, y = {}, None, 0.0, 0.0
    kind = ""
    for line in gcode.splitlines():
        if line.startswith("; Z_HEIGHT:"):
            now = float(line.split(":")[1])
        elif line.startswith("; FEATURE:"):
            kind = line.split(":")[1].strip()
        elif re.match(r"G[0123] ", line):
            v = {w[0]: float(w[1:]) for w in line.split(";")[0].split()[1:] if re.fullmatch(r"[A-Z]-?\d*\.?\d+", w)}
            nx, ny = v.get("X", x), v.get("Y", y)
            if now is not None and v.get("E", 0) > 0 and (nx, ny) != (x, y) and kind != "Custom":
                points = [(x, y)]
                if line[1] in "23" and "I" in v:
                    cx, cy = x + v["I"], y + v.get("J", 0)
                    a, b = math.atan2(y - cy, x - cx), math.atan2(ny - cy, nx - cx)
                    if line[1] == "2" and b >= a:
                        b -= 2 * math.pi
                    if line[1] == "3" and b <= a:
                        b += 2 * math.pi
                    r = math.hypot(x - cx, y - cy)
                    points += [(cx + r * math.cos(a + (b - a) * i / 12), cy + r * math.sin(a + (b - a) * i / 12)) for i in range(1, 12)]
                layers.setdefault(now, []).append((kind, points + [(nx, ny)]))
            x, y = nx, ny
    if not layers:
        sys.exit("Found no toolpath in the G-code.")
    height = min(layers, key=lambda h: abs(h - z))
    moves = [m for m in layers[height] if m[0] not in ("Skirt", "Brim", "Prime tower")]
    xs = [p[0] for _, m in moves for p in m]
    ys = [p[1] for _, m in moves for p in m]
    w, h = max(xs) - min(xs) + 2, max(ys) - min(ys) + 2
    lines = "".join(
        f'<polyline points="{" ".join(f"{px - min(xs) + 1:.3f},{max(ys) - py + 1:.3f}" for px, py in m)}" '
        f'stroke="{"#d6336c" if "wall" in k.lower() else "#f3a6bd"}"/>' for k, m in moves)
    path.write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="{1000 * h / w:.0f}" viewBox="0 0 {w:.2f} {h:.2f}">'
                    f'<rect width="100%" height="100%" fill="white"/><g fill="none" stroke-width="{width}" stroke-linecap="round">{lines}</g></svg>')
    print(f"Toolpath at {height} mm: {path}")


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("stl", type=Path)
    p.add_argument("--nozzle", default="0.4", choices=["0.2", "0.4", "0.6", "0.8"])
    p.add_argument("--layer", help='layer preset, such as "0.12mm Fine" (default: the standard one for the nozzle)')
    p.add_argument("--filament", default="Bambu PLA Basic", help='such as "Bambu PETG HF"')
    p.add_argument("--plate", default="Textured PEI Plate")
    p.add_argument("--copies", type=int, default=1)
    p.add_argument("--supports", action="store_true")
    p.add_argument("--set", nargs="*", default=[], metavar="KEY=VALUE", help="change process settings, such as wall_loops=3")
    p.add_argument("--show-z", type=float, help="also draw the toolpath at this height in mm")
    a = p.parse_args()
    if not a.stl.is_file():
        p.error(f"no such file: {a.stl}")
    if a.copies < 1:
        p.error("--copies must be 1 or more")
    if not (APP / "MacOS/BambuStudio").exists():
        sys.exit("Bambu Studio is not in /Applications. Install it from bambulab.com first.")

    presets = APP / "Resources/profiles/BBL"
    machine = load(presets / "machine", f"Bambu Lab A1 {a.nozzle} nozzle")
    # 0.4 mm presets usually have no nozzle in the name, but some do.
    def named(folder, base):
        full = f"{base} @BBL A1"
        with_nozzle = f"{full} {a.nozzle} nozzle"
        return with_nozzle if (folder / f"{with_nozzle}.json").exists() else full
    process_name = named(presets / "process", a.layer) if a.layer else machine["default_print_profile"]
    process = load(presets / "process", process_name)
    filament = load(presets / "filament", named(presets / "filament", a.filament))
    for preset in (process, filament):
        if machine["name"] not in preset.get("compatible_printers", []):
            sys.exit(f"'{preset['name']}' does not fit the {machine['name']}.")
    process["enable_support"] = "1" if a.supports else "0"
    for item in a.set:
        key, _, value = item.partition("=")
        if key not in process:
            sys.exit(f"Unknown process setting: {key}")
        process[key] = [value] * len(process[key]) if isinstance(process[key], list) else value

    out = a.stl.resolve().with_suffix(".gcode.3mf")
    out.unlink(missing_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        files = {}
        for kind, preset in (("machine", machine), ("process", process), ("filament", filament)):
            files[kind] = Path(tmp) / f"{kind}.json"
            files[kind].write_text(json.dumps(preset))
        command = [APP / "MacOS/BambuStudio", "--datadir", tmp, "--debug", "1",
                   "--load-settings", f"{files['machine']};{files['process']}",
                   "--load-filaments", files["filament"], "--curr-bed-type", a.plate,
                   "--arrange", "1", "--ensure-on-bed", "--clone-objects", str(a.copies),
                   "--slice", "0", "--outputdir", tmp, "--export-3mf", out.name, a.stl.resolve()]
        run = subprocess.run([str(c) for c in command], capture_output=True, text=True, timeout=600)
        result, made = Path(tmp) / "result.json", Path(tmp) / out.name
        note = json.loads(result.read_text()).get("error_string", "") if result.exists() else ""
        if run.returncode == 0 and made.exists():
            shutil.copyfile(made, out)
    if not out.exists():
        sys.exit(f"Slicing failed ({run.returncode}): {note}\n{(run.stdout + run.stderr)[-1500:]}")

    with zipfile.ZipFile(out) as z:
        plates = [n for n in z.namelist() if re.fullmatch(r"Metadata/plate_\d+\.gcode", n)]
        if not plates:
            sys.exit("The 3MF has no G-code in it.")
        gcode = z.read(plates[0]).decode()
        info = z.read("Metadata/slice_info.config").decode()
    def find(pattern, source=gcode):
        match = re.search(pattern, source)
        return match.group(1).strip() if match else "?"
    print(f"Sliced: {out}")
    print(f"Printer: {find(r'; printer_settings_id = (.*)')} | {process['name']} | {filament['name']} | {find(r'; curr_bed_type = (.*)')}")
    print(f"Time: {find(r'total estimated time: ([^;]*)')} | Filament: {find(r'used_g=.([0-9.]+)', info)} g | "
          f"Copies: {a.copies} | Plates: {len(plates)} | Layers: {find(r'; total layer number: (.*)')}")
    # Every A1 slice carries timelapse notices. They don't affect the print.
    for warning in sorted(set(re.findall(r'<warning msg="([^"]*)"', info))):
        if "timelapse" not in warning:
            print("Warning:", warning)
    if a.show_z is not None:
        toolpath_svg(gcode, a.show_z, a.stl.resolve().with_name(a.stl.stem + "-toolpath.svg"), a.nozzle)


if __name__ == "__main__":
    main()
