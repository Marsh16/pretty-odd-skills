"""Helpers for 3D-printable models in Blender. 1 unit = 1 mm, Z is up, the bed is Z = 0.
Needs Blender 4.5 or later.

Run a model script with:
  PRINTKIT=<this folder> Blender -b --factory-startup --python-exit-code 1 -P model.py
"""
import math
from pathlib import Path

import bmesh
import bpy
from mathutils import Matrix, Vector

SEGMENTS = 96


def new_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    units = bpy.context.scene.unit_settings
    units.system, units.scale_length, units.length_unit = "METRIC", 0.001, "MILLIMETERS"


def _add(name, bm):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def prism(points, z0, z1, name="prism"):
    """Extrude a closed 2D outline from z0 to z1."""
    bm = bmesh.new()
    face = bm.faces.new([bm.verts.new((x, y, z0)) for x, y in points])
    top = bmesh.ops.extrude_face_region(bm, geom=[face])["geom"]
    bmesh.ops.translate(bm, vec=(0, 0, z1 - z0), verts=[v for v in top if isinstance(v, bmesh.types.BMVert)])
    return _add(name, bm)


def disc(x, y, r, z0, z1, name="disc"):
    turn = 2 * math.pi / SEGMENTS
    return prism([(x + r * math.cos(i * turn), y + r * math.sin(i * turn)) for i in range(SEGMENTS)], z0, z1, name)


def capsule(a, b, width, z0, z1, name="capsule"):
    """A bar from a to b with round ends."""
    dx, dy, points = b[0] - a[0], b[1] - a[1], []
    # Fixed angles, so bars that share an end point share exact corners and join cleanly.
    for i in range(64):
        cx, cy = math.cos(i * math.pi / 32), math.sin(i * math.pi / 32)
        end = b if cx * dx + cy * dy >= 0 else a
        points.append((end[0] + width / 2 * cx, end[1] + width / 2 * cy))
    return prism(points, z0, z1, name)


def stroke(points, width, z0, z1, name="stroke"):
    """A line drawing through 2D points, as one solid."""
    return union(*[capsule(a, b, width, z0, z1, name) for a, b in zip(points, points[1:])])


def lathe(profile, name="lathe"):
    """Spin (radius, z) points around Z. The profile starts and ends at radius 0."""
    bm = bmesh.new()
    rings = []
    for r, z in profile:
        if r == 0:
            rings.append([bm.verts.new((0, 0, z))])
        else:
            turn = 2 * math.pi / SEGMENTS
            rings.append([bm.verts.new((r * math.cos(i * turn), r * math.sin(i * turn), z)) for i in range(SEGMENTS)])
    for low, high in zip(rings, rings[1:]):
        for i in range(SEGMENTS):
            j = (i + 1) % SEGMENTS
            corners = [low[i % len(low)], low[j % len(low)], high[j % len(high)], high[i % len(high)]]
            bm.faces.new(list(dict.fromkeys(corners)))
    return _add(name, bm)


def _glyph(char, size, z0, z1, font):
    curve = bpy.data.curves.new("text", "FONT")
    curve.body, curve.size, curve.resolution_u = char, size, 6
    curve.extrude = (z1 - z0) / 2
    if font:
        curve.font = bpy.data.fonts.load(str(font), check_existing=True)
    temp = bpy.data.objects.new("text", curve)
    bpy.context.scene.collection.objects.link(temp)
    mesh = bpy.data.meshes.new_from_object(temp.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(temp)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
    bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0, (z0 + z1) / 2))
    return _add("text", bm)


def text(body, size, z0, z1, x=0, y=0, font=None, gap=0.5, arc=None):
    """Centred text as a list of solids, one per letter. `gap` is the space between letters.

    arc=r bends the baseline around the origin at radius r: r > 0 reads along
    the top, r < 0 reads along the bottom. x and y are ignored for an arc.
    """
    glyphs, cursor = [], 0
    for char in body:
        if char == " ":
            cursor += size * 0.3
            continue
        obj = _glyph(char, size, z0, z1, font)
        xs = [v.co.x for v in obj.data.vertices]
        glyphs.append((obj, min(xs), max(xs), cursor))
        cursor += max(xs) - min(xs) + gap
    total = cursor - gap
    for obj, low, high, start in glyphs:
        middle = start + (high - low) / 2 - total / 2
        obj.data.transform(Matrix.Translation((-(low + high) / 2, 0, 0)))
        if arc is None:
            obj.data.transform(Matrix.Translation((x + middle, y, 0)))
        else:
            turn = Matrix.Rotation(-middle / arc, 4, "Z")
            obj.data.transform(turn @ Matrix.Translation((0, arc, 0)))
    return [g[0] for g in glyphs]


def _closed(obj):
    """Stop early: a boolean with an open mesh gives broken results."""
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0001)
    bad = sum(not e.is_manifold for e in bm.edges)
    bm.free()
    if bad:
        raise SystemExit(f"NOT PRINTABLE: '{obj.name}' is not a closed solid ({bad} bad edges). For text, try another font.")


def _boolean(target, tool, operation):
    mod = target.modifiers.new("bool", "BOOLEAN")
    mod.operation, mod.solver, mod.object = operation, "MANIFOLD", tool
    mesh = bpy.data.meshes.new_from_object(target.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    target.modifiers.clear()
    target.data = mesh
    bpy.data.objects.remove(tool)


def union(first, *others):
    for other in others:
        _closed(first)
        _closed(other)
        _boolean(first, other, "UNION")
    return first


def cut(target, *tools):
    for tool in tools:
        _closed(target)
        _closed(tool)
        _boolean(target, tool, "DIFFERENCE")
    return target


def check(obj, max_size=(256, 256, 256)):
    """Clean the mesh, sit it on the bed, and return (size, problems)."""
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.00001)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    low = Vector([min(v.co[i] for v in bm.verts) for i in range(3)])
    high = Vector([max(v.co[i] for v in bm.verts) for i in range(3)])
    bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0, -low.z))
    size, problems = high - low, []
    open_edges = sum(not e.is_manifold for e in bm.edges)
    if open_edges:
        problems.append(f"{open_edges} non-manifold edges: the mesh is not a closed solid")
    if bm.calc_volume(signed=True) <= 0:
        problems.append("volume is not positive: normals are flipped")
    if any(s > m for s, m in zip(size, max_size)):
        problems.append(f"too big for the printer: {tuple(round(s, 1) for s in size)} mm")
    left, parts = set(bm.verts), 0
    while left:
        parts, todo = parts + 1, [left.pop()]
        while todo:
            for e in todo.pop().link_edges:
                for v in e.verts:
                    if v in left:
                        left.remove(v)
                        todo.append(v)
    bm.normal_update()
    faces = [(f.calc_area(), f.normal.z, f.calc_center_median().z) for f in bm.faces]
    contact = sum(a for a, n, z in faces if n < -0.99 and z < 0.01)
    overhang = sum(a for a, n, z in faces if n < -0.72 and z > 0.01)
    print(f"Size: {size.x:.2f} x {size.y:.2f} x {size.z:.2f} mm | volume {bm.calc_volume() / 1000:.2f} cm3 | "
          f"shells: {parts} | bed contact {contact:.0f} mm2 | steep overhang {overhang:.1f} mm2")
    bm.to_mesh(obj.data)
    bm.free()
    return size, problems


def _preview(obj, path, direction):
    scene = bpy.context.scene
    camera = bpy.data.objects.new("camera", bpy.data.cameras.new("camera"))
    scene.collection.objects.link(camera)
    corners = [Vector(c) for c in obj.bound_box]
    middle = sum(corners, Vector()) / 8
    reach = max((c - middle).length for c in corners)
    direction = Vector(direction).normalized()
    camera.location = middle + direction * reach * 5
    camera.rotation_euler = (-direction).to_track_quat("-Z", "Y").to_euler()
    camera.data.type, camera.data.ortho_scale, camera.data.clip_end = "ORTHO", reach * 2.1, reach * 20
    scene.camera = camera
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.view_settings.view_transform = "Standard"
    scene.render.film_transparent = False
    if not scene.world:
        scene.world = bpy.data.worlds.new("world")
    scene.world.color = (0.9, 0.9, 0.9)
    shading = scene.display.shading
    shading.light, shading.color_type = "STUDIO", "MATERIAL"
    shading.show_cavity, shading.cavity_type, shading.show_shadows = True, "BOTH", True
    scene.render.resolution_x = scene.render.resolution_y = 1000
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(camera)


def finish(obj, folder, name, color=(0.95, 0.55, 0.65)):
    """Check the model, then save <name>.blend, two preview images and <name>.stl.

    A model that fails the check gets no STL, so it can't be sliced by mistake."""
    folder = Path(folder).resolve()
    folder.mkdir(parents=True, exist_ok=True)
    obj.name = name
    stl = folder / f"{name}.stl"
    for old in (stl, folder / f"{name}.gcode.3mf"):
        old.unlink(missing_ok=True)
    _, problems = check(obj)
    material = bpy.data.materials.new("filament")
    material.diffuse_color = (*color, 1)
    obj.data.materials.clear()
    obj.data.materials.append(material)
    _preview(obj, folder / f"{name}-top.png", (0, -0.001, 1))
    _preview(obj, folder / f"{name}-angle.png", (0.35, -1, 0.9))
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.wm.save_as_mainfile(filepath=str(folder / f"{name}.blend"))
    if problems:
        raise SystemExit("NOT PRINTABLE: " + "; ".join(problems))
    bpy.ops.wm.stl_export(filepath=str(stl), export_selected_objects=True)
    print(f"OK: saved {name}.blend and {name}.stl in {folder}")
