"""Box Fort Banditz asset kit: small helpers for building models in Blender from code.

Every asset is built from coloured parts, merged into ONE mesh with:
  - vertex colours (COLOR_0): rgb = the painted colour; alpha = 1 normal, 0 = glows at night,
    0.5 = takes the player's colour (rgb is then a grey: white = the full colour, darker = a darker shade);
  - box-projected UVs (TEXCOORD_0) in metres, for a tiling grain texture;
  - its origin at the centre of its base, facing +Z in the game (Blender -Y).
Blender is Z up, metres. Models are written facing +X and turned at export.
"""
import math
import random

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector, noise

STYLES = {
    # seg: sphere segments; bev: bevel width scale; wonk: vertex jitter (m); tilt: random part tilt (deg)
    "toy": dict(seg=24, bev=1.0, bevseg=3, wonk=0.0, tilt=0.0, flat=False, dirt=0.0, vary=0.0),
    "card": dict(seg=16, bev=0.35, bevseg=1, wonk=0.012, tilt=2.5, flat=False, dirt=0.30, vary=0.06),
    "comic": dict(seg=8, bev=0.0, bevseg=1, wonk=0.0, tilt=4.0, flat=True, dirt=0.0, vary=0.0),
}


def lin(h):
    """'#rrggbb' (sRGB) -> linear rgb."""
    h = h.lstrip("#")
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return out


def rot(x=0, y=0, z=0):
    return Euler((math.radians(x), math.radians(y), math.radians(z))).to_matrix().to_4x4()


def tr(loc=(0, 0, 0), r=(0, 0, 0), scale=(1, 1, 1)):
    if isinstance(scale, (int, float)):
        scale = (scale,) * 3
    s = Matrix.Diagonal((*scale, 1))
    return Matrix.Translation(loc) @ rot(*r) @ s


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


class Kit:
    def __init__(self, style, seed=1):
        self.style = style
        self.S = STYLES[style]
        self.rng = random.Random(seed)
        self.parts = []  # (mesh, colour, alpha, smooth)

    # ---- low level -------------------------------------------------------------------------------------------
    def add(self, bm, col, M=None, smooth=None, bevel=0.0, sub=0, glow=0.0, team=False):
        me = bpy.data.meshes.new("p")
        bm.to_mesh(me)
        bm.free()
        bevel *= self.S["bev"]
        if bevel > 0 or sub:
            ob = bpy.data.objects.new("t", me)
            bpy.context.scene.collection.objects.link(ob)
            if bevel > 0:
                m = ob.modifiers.new("b", "BEVEL")
                m.width = bevel
                m.segments = self.S["bevseg"]
                m.limit_method = "ANGLE"
            if sub:
                m = ob.modifiers.new("s", "SUBSURF")
                m.levels = sub
            dg = bpy.context.evaluated_depsgraph_get()
            me2 = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
            bpy.data.objects.remove(ob)
            me = me2
        if M is not None:
            me.transform(M)
        if smooth is None:
            smooth = not self.S["flat"]
        self.parts.append((me, col, 0.0 if glow else 0.5 if team else 1.0, smooth))
        return me

    def jig(self, amount=1.0):
        """A small random tilt, for hand-made looks."""
        t = self.S["tilt"] * amount
        r = self.rng.uniform
        return rot(r(-t, t), r(-t, t), r(-t, t))

    # ---- primitives ------------------------------------------------------------------------------------------
    def sphere(self, loc, scale, col, r=(0, 0, 0), seg=None, **k):
        seg = seg or self.S["seg"]
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=max(4, seg // 2), radius=1)
        return self.add(bm, col, tr(loc, r, scale), **k)

    def dome(self, loc, scale, col, r=(0, 0, 0), cut=0.0, seg=None, keep_top=True, band=None, **k):
        """A sphere with everything below `cut` (unit sphere z) removed; band=(lo,hi) keeps a ring."""
        seg = seg or self.S["seg"]
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=max(6, seg // 2), radius=1)
        lo, hi = band if band else (cut, 2)
        dead = [v for v in bm.verts if v.co.z < lo - 1e-4 or v.co.z > hi + 1e-4]
        bmesh.ops.delete(bm, geom=dead, context="VERTS")
        return self.add(bm, col, tr(loc, r, scale), **k)

    def box(self, loc, size, col, r=(0, 0, 0), bevel=0.0, jig=0.0, **k):
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts:
            v.co.x *= size[0]
            v.co.y *= size[1]
            v.co.z *= size[2]
        M = Matrix.Translation(loc) @ rot(*r)
        if jig:
            M = M @ self.jig(jig)
        k.setdefault("smooth", False)
        return self.add(bm, col, M, bevel=bevel, **k)

    def cyl(self, loc, r1, r2, depth, col, r=(0, 0, 0), seg=None, **k):
        seg = seg or self.S["seg"]
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r1, radius2=r2, depth=depth)
        return self.add(bm, col, tr(loc, r), **k)

    def tube(self, pts, rad, col, seg=None, steps=None, closed=False, **k):
        """A tube along a path. rad: one radius or a list (one per point)."""
        seg = seg or max(6, self.S["seg"] // 2)
        pts = [Vector(p) for p in pts]
        rads = rad if isinstance(rad, (list, tuple)) else [rad] * len(pts)
        if steps is None:
            steps = 0 if self.S["flat"] else 4
        if steps and len(pts) > 2 and not closed:
            pts, rads = _catmull(pts, rads, steps)
        n = len(pts)
        bm = bmesh.new()
        rings = []
        up = None
        for i, p in enumerate(pts):
            a = pts[(i - 1) % n] if (closed or i > 0) else p
            b = pts[(i + 1) % n] if (closed or i < n - 1) else p
            t = (b - a).normalized()
            if up is None:
                up = Vector((0, 0, 1)) if abs(t.z) < 0.9 else Vector((1, 0, 0))
            up = (up - t * up.dot(t)).normalized()
            side = t.cross(up)
            rings.append([bm.verts.new(p + (up * math.cos(j * math.tau / seg) + side * math.sin(j * math.tau / seg)) * rads[i])
                          for j in range(seg)])
        last = n if closed else n - 1
        for i in range(last):
            a, b = rings[i], rings[(i + 1) % n]
            for j in range(seg):
                bm.faces.new((a[j], a[(j + 1) % seg], b[(j + 1) % seg], b[j]))
        if not closed:
            bm.faces.new(list(reversed(rings[0])))
            bm.faces.new(rings[-1])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        return self.add(bm, col, None, **k)

    def ring(self, loc, R, r, col, rot3=(0, 0, 0), n=None, **k):
        """A torus: radius R, tube radius r, around Z before rot3."""
        n = n or self.S["seg"]
        M = tr(loc, rot3)
        pts = [M @ Vector((R * math.cos(i * math.tau / n), R * math.sin(i * math.tau / n), 0)) for i in range(n)]
        return self.tube(pts, r, col, closed=True, steps=0, **k)

    def poly(self, pts, col, thick=0.0, **k):
        """A flat polygon (pts in order), optionally thickened along its normal."""
        bm = bmesh.new()
        vs = [bm.verts.new(p) for p in pts]
        f = bm.faces.new(vs)
        if thick:
            ext = bmesh.ops.extrude_face_region(bm, geom=[f])
            nrm = f.normal.copy()
            bm.normal_update()
            nrm = f.normal.copy()
            for e in ext["geom"]:
                if isinstance(e, bmesh.types.BMVert):
                    e.co += nrm * thick
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        k.setdefault("smooth", False)
        return self.add(bm, col, None, **k)

    # ---- finish ----------------------------------------------------------------------------------------------
    def finish(self, name, path, height_for_dirt=0.4, uv_scale=1.0):
        S = self.S
        bm = bmesh.new()
        cl = bm.loops.layers.float_color.new("Col")
        uvl = bm.loops.layers.uv.new("UVMap")
        for me, col, alpha, smooth in self.parts:
            n0 = len(bm.faces)
            bm.from_mesh(me)
            bm.faces.ensure_lookup_table()
            c = lin(col) if isinstance(col, str) else list(col)
            v = 1 if alpha == 0.5 else 1 + self.rng.uniform(-S["vary"], S["vary"])
            c = [min(1, x * v) for x in c]
            for f in bm.faces[n0:]:
                f.smooth = smooth
                for lp in f.loops:
                    lp[cl] = (*c, alpha)
            bpy.data.meshes.remove(me)
        if S["wonk"]:
            for v in bm.verts:
                v.co += noise.noise_vector(v.co * 3.1) * S["wonk"]
        bm.normal_update()
        for f in bm.faces:
            n = f.normal
            ax = max(range(3), key=lambda i: abs(n[i]))
            for lp in f.loops:
                p = lp.vert.co
                uv = (p.y, p.z) if ax == 0 else (p.x, p.z) if ax == 1 else (p.x, p.y)
                lp[uvl].uv = (uv[0] * uv_scale, uv[1] * uv_scale)
                if S["dirt"] and lp[cl][3] > 0.75:
                    # painted grime near the ground and under overhangs
                    g = min(1.0, max(0.0, p.z / height_for_dirt))
                    g = g * g * (3 - 2 * g)
                    d = 1 - S["dirt"] * (1 - g) - (0.10 if n.z < -0.5 else 0)
                    c = lp[cl]
                    lp[cl] = (c[0] * d, c[1] * d * 0.98, c[2] * d * 0.94, c[3])
        for e in bm.edges:
            if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(38):
                e.smooth = False
        # models are written facing +X; the game wants +Z (Blender -Y)
        bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=rot(0, 0, -90).to_3x3())
        bmesh.ops.triangulate(bm, faces=bm.faces)
        tris = len(bm.faces)
        me = bpy.data.meshes.new(name)
        bm.to_mesh(me)
        bm.free()
        me.color_attributes.active_color = me.color_attributes["Col"]
        me.color_attributes.render_color_index = 0
        ob = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(ob)
        for o in bpy.context.scene.objects:
            o.select_set(o is ob)
        bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=True, export_yup=True,
                                  export_vertex_color="ACTIVE", export_all_vertex_colors=False,
                                  export_active_vertex_color_when_no_material=True, export_materials="NONE",
                                  export_texcoords=True, export_normals=True)
        bpy.data.objects.remove(ob)
        bpy.data.meshes.remove(me)
        self.parts = []
        return tris


def _catmull(pts, rads, steps):
    out, ro = [], []
    n = len(pts)
    for i in range(n - 1):
        p0, p1, p2, p3 = pts[max(i - 1, 0)], pts[i], pts[i + 1], pts[min(i + 2, n - 1)]
        for s in range(steps):
            t = s / steps
            t2, t3 = t * t, t * t * t
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3))
            ro.append(rads[i] + (rads[i + 1] - rads[i]) * t)
    out.append(pts[-1])
    ro.append(rads[-1])
    return out, ro
