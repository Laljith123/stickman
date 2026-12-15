"""EP18 bullet train + kingfisher: realistic path-traced sets, crayon cutouts, real lens focus.
blender -b --factory-startup --python pipeline/blender/ep18.py -- <scene> <sprite dir> <out.png> [scale%] [samples]"""
import bpy, bmesh, math, random, sys, os, time
from mathutils import Vector, Matrix, noise
A = sys.argv[sys.argv.index("--") + 1:]
SC, SPR, OUT = (A + ["", "", ""])[:3]
PCT = int(A[3]) if len(A) > 3 else 100
SMP = int(A[4]) if len(A) > 4 else 96
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
R = math.radians
rnd = random.Random(18)
HDR = os.path.join(bpy.utils.resource_path("LOCAL"), "datafiles", "studiolights", "world")


# ---------------------------------------------------------------- materials
def col(h):
    f = lambda v: v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4
    return tuple(f(int(h[i:i + 2], 16) / 255) for i in (1, 3, 5)) + (1,)


class N:
    """tiny node-tree wrapper"""
    def __init__(s, name):
        s.m = bpy.data.materials.new(name)
        s.m.use_nodes = True
        s.t = s.m.node_tree
        s.t.nodes.clear()
        s.out = s.t.nodes.new("ShaderNodeOutputMaterial")

    def n(s, typ, op=None, **inp):
        x = s.t.nodes.new("ShaderNode" + typ)
        if op: x.operation = op
        for k, v in inp.items():
            sk = x.inputs[int(k[1:])] if k[0] == "i" and k[1:].isdigit() else x.inputs[k.replace("_", " ")]
            if hasattr(v, "is_output"): s.t.links.new(v, sk)
            else: sk.default_value = v
        return x

    def l(s, a, b): s.t.links.new(a, b)

    def mix(s, fac, a, b): return s.n("MixShader", i0=fac, i1=a, i2=b).outputs[0]

    def end(s, sh): s.l(sh, s.out.inputs[0]); return s.m


def ramp(s, fac, stops):
    r = s.n("ValToRGB", i0=fac)
    e = r.color_ramp.elements
    while len(e) < len(stops): e.new(.5)
    for q, (p, c) in zip(e, stops): q.position = p; q.color = col(c)
    return r.outputs[0]


HAZE = ["#b9cfe4", 1.0]
def hazed(s, sh, k):
    """aerial perspective: fade to sky colour over distance k (m)"""
    if not k: return sh
    mr = s.n("MapRange", Value=s.n("CameraData").outputs["View Distance"], From_Min=k * .12, From_Max=k, To_Max=.8)
    return s.mix(mr.outputs[0], sh, s.n("Emission", Color=col(HAZE[0]), Strength=HAZE[1]).outputs[0])


MC = {}
def mat(name, c1, c2=None, rough=.6, scale=4., bump=0., metal=0., bscale=None, trans=0., haze=0., detail=8., stretch=None, coat=0.):
    if name in MC: return MC[name]
    s = N(name)
    p = s.n("BsdfPrincipled", Roughness=rough, Metallic=metal, Coat_Weight=coat)
    vec = s.n("TexCoord").outputs["Object"]
    if stretch: vec = s.n("Mapping", Vector=vec, Scale=stretch).outputs[0]
    if c2: s.l(ramp(s, s.n("TexNoise", Vector=vec, Scale=float(scale), Detail=float(detail), Roughness=.62).outputs[0], [(.32, c1), (.68, c2)]), p.inputs["Base Color"])
    else: p.inputs["Base Color"].default_value = col(c1)
    if bump:
        b = s.n("TexNoise", Vector=vec, Scale=float(bscale or scale * 6), Detail=10., Roughness=.65).outputs[0]
        s.l(s.n("Bump", Strength=bump, Distance=.05, Height=b).outputs[0], p.inputs["Normal"])
        s.l(s.n("MapRange", Value=b, To_Min=max(0., rough - .12), To_Max=min(1., rough + .12)).outputs[0], p.inputs["Roughness"])
    sh = p.outputs[0]
    if trans: sh = s.mix(trans, sh, s.n("BsdfTranslucent", Color=col(c2 or c1)).outputs[0])
    MC[name] = s.end(hazed(s, sh, haze))
    return s.m


def glass(name, c="#ffffff", rough=0.02):
    s = N(name)
    return s.end(s.mix(s.n("LightPath").outputs["Is Shadow Ray"], s.n("BsdfGlass", Color=col(c), Roughness=rough, IOR=1.45).outputs[0], s.n("BsdfTransparent").outputs[0]))


def emis(name, c, k):
    s = N(name)
    return s.end(s.n("Emission", Color=col(c), Strength=float(k)).outputs[0])


def leafmat(name, c1, c2, haze=0):
    s = N(name)
    ad = s.n("Math", "ADD", i0=s.n("ObjectInfo").outputs["Random"], i1=s.n("NewGeometry").outputs["Random Per Island"])
    c = ramp(s, s.n("Math", "MULTIPLY", i0=ad.outputs[0], i1=.5).outputs[0], [(.1, c1), (.9, c2)])
    sh = s.mix(.35, s.n("BsdfPrincipled", Base_Color=c, Roughness=.5).outputs[0], s.n("BsdfTranslucent", Color=c).outputs[0])
    return s.end(hazed(s, sh, haze))


# ---------------------------------------------------------------- geometry
def link(name, me):
    o = bpy.data.objects.new(name, me)
    S.collection.objects.link(o)
    return o


def add(name, verts, faces, m=None, smooth=False, mats=None, idx=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    for q in (mats or [m]): me.materials.append(q)
    if idx: me.polygons.foreach_set("material_index", idx)
    if smooth: me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    me.update()
    return link(name, me)


def inst(src, loc, rz=0., sc=1., rx=0., ry=0.):
    o = link(src.name, src.data)
    o.location = loc
    o.rotation_euler = (rx, ry, rz)
    o.scale = sc if isinstance(sc, tuple) else (sc,) * 3
    return o


def hide(o):
    o.hide_render = True
    return o


def box(p, s, m, bev=.01, rot=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=s, verts=bm.verts[:])
    if bev: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bev, min(s) * .3), segments=2, profile=.5, affect="EDGES")
    me = bpy.data.meshes.new("b")
    bm.to_mesh(me)
    me.materials.append(m)
    o = link("b", me)
    o.location = p
    o.rotation_euler = rot
    return o


def lathe(prof, m, p=(0, 0, 0), seg=40, rot=(0, 0, 0), sc=1.):
    v = [(r * math.cos(k / seg * math.tau), r * math.sin(k / seg * math.tau), z) for r, z in prof for k in range(seg)]
    f = [(i * seg + k, i * seg + (k + 1) % seg, (i + 1) * seg + (k + 1) % seg, (i + 1) * seg + k) for i in range(len(prof) - 1) for k in range(seg)]
    o = add("l", v, f, m, True)
    o.location = p
    o.rotation_euler = rot
    o.scale = (sc,) * 3
    return o


def cyl(p, r, h, m, rot=(0, 0, 0), seg=24):
    return lathe([(r, 0), (r, h)], m, p, seg, rot)


def rock(name, m, sub=4, amp=.35, seed=0):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
    for v in bm.verts:
        d = v.co.normalized()
        v.co = d * (1 + amp * noise.fractal(d * 1.3 + Vector((seed * 7, 0, 0)), 1, 2, 5))
        v.co.z *= .62
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    me.materials.append(m)
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    return hide(link(name, me))


def grid(x0, x1, y0, y1, nx, ny, fn, m, cut=None):
    v = [(x, y, fn(x, y)) for y in (y0 + (y1 - y0) * j / ny for j in range(ny + 1)) for x in (x0 + (x1 - x0) * i / nx for i in range(nx + 1))]
    f = []
    for j in range(ny):
        for i in range(nx):
            a = j * (nx + 1) + i
            if cut and cut(x0 + (x1 - x0) * (i + .5) / nx, y0 + (y1 - y0) * (j + .5) / ny): continue
            f.append((a, a + 1, a + nx + 2, a + nx + 1))
    return add("ground", v, f, m, True)


def tuft(name, m, blades=45, h=.35, spread=.16, w=.008, seed=1):
    r = random.Random(seed)
    v, f = [], []
    for _ in range(blades):
        a, d, b = r.random() * math.tau, r.random() ** .5 * spread, r.random() * math.tau
        x, y, H = d * math.cos(a), d * math.sin(a), h * (.5 + r.random() * .6)
        ln, px, py, k0 = H * (.2 + r.random() * .6), -math.sin(b) * w, math.cos(b) * w, len(v)
        for q in range(5):
            t = q / 4
            W, cx, cy, z = 1 - t ** 1.5, x + math.cos(b) * ln * t * t, y + math.sin(b) * ln * t * t, H * t * (1 - .25 * t * t)
            v += [(cx - px * W, cy - py * W, z), (cx + px * W, cy + py * W, z)]
        f += [(k0 + q * 2, k0 + q * 2 + 1, k0 + q * 2 + 3, k0 + q * 2 + 2) for q in range(4)]
    return hide(add(name, v, f, m))


def tree(name, bark, leaf, h=8., seed=1, n=9000, ls=.11, conifer=False):
    r = random.Random(seed)
    v, f, mi = [], [], []

    def tube(a, b, ra, rb, sg=6):
        a, b = Vector(a), Vector(b)
        d = (b - a).normalized()
        u = d.orthogonal().normalized()
        w = d.cross(u)
        k0 = len(v)
        for c, rr in ((a, ra), (b, rb)):
            for q in range(sg): v.append(tuple(c + (u * math.cos(q / sg * math.tau) + w * math.sin(q / sg * math.tau)) * rr))
        for q in range(sg): f.append((k0 + q, k0 + (q + 1) % sg, k0 + sg + (q + 1) % sg, k0 + sg + q)); mi.append(0)

    def lf(c, s):
        d = Vector((r.gauss(0, 1), r.gauss(0, 1), r.gauss(0, .6))).normalized()
        u = Matrix.Rotation(r.random() * 6.28, 3, d) @ d.orthogonal().normalized()
        w, k0, c = d.cross(u), len(v), Vector(c)
        v.extend(tuple(q) for q in (c - u * s, c + w * s * .5, c + u * s, c - w * s * .5))
        f.append((k0, k0 + 1, k0 + 2, k0 + 3)); mi.append(1)
    tube((0, 0, 0), (0, 0, h * .96), h * .028, h * .004, 9)
    if conifer:
        br = 110
        for i in range(br):
            t = (i / br) ** .9
            z, L, a = h * (.12 + .86 * t), h * .2 * (1 - t) ** .8 + .12, i * 2.4 + r.random()
            e = (math.cos(a) * L, math.sin(a) * L, z - L * (.25 + .2 * r.random()))
            tube((0, 0, z), e, .03 * (1 - t) + .006, .004, 4)
            for _ in range(int(n / br * (1.5 - t))):
                q = r.random() ** .6
                wd = .16 * L * (1.1 - q) + .05
                lf((e[0] * q + r.gauss(0, wd), e[1] * q + r.gauss(0, wd), z + (e[2] - z) * q - abs(r.gauss(0, .12))), ls * (.6 + r.random() * .7))
    else:
        cl = [((0, 0, h * .9), h * .15)]
        for i in range(15):
            a, z = i * 2.4, h * (.42 + .5 * r.random())
            L = h * .26 * max(.2, 1.15 - abs(z / h - .62) * 1.7) * (.6 + .5 * r.random())
            e = (math.cos(a) * L, math.sin(a) * L, z + h * .05)
            tube((0, 0, z - h * .16), e, h * .012, h * .003, 5)
            cl.append((e, h * .13 * (.8 + r.random() * .5)))
        for e, rr in cl:
            for _ in range(n // len(cl)):
                lf(Vector(e) + Vector((r.gauss(0, 1), r.gauss(0, 1), r.gauss(0, .8))).normalized() * rr * r.random() ** .4, ls * (.6 + .8 * r.random()))
    return hide(add(name, v, f, None, mats=[bark, leaf], idx=mi))


EM = [1.0]
def sprite(name, loc, s=1., rot=0., bird=False, k=.32):
    """crayon PNG on a cutout plane: lit by the scene, casts a shadow, goes out of focus like everything else"""
    m = N(name)
    tx = m.n("TexImage")
    tx.image = bpy.data.images.load(os.path.abspath(os.path.join(SPR, name + ".png")))
    tx.interpolation = "Cubic"
    hs = m.n("HueSaturation", Saturation=1.18, Color=tx.outputs[0]).outputs[0]
    body = m.mix(k, m.n("BsdfDiffuse", Color=hs).outputs[0], m.n("Emission", Color=hs, Strength=EM[0]).outputs[0])
    m.end(m.mix(tx.outputs[1], m.n("BsdfTransparent").outputs[0], body))
    P = 1.8 / 760
    w, h = 1240 * P * s, 1180 * P * s
    z0 = -h / 2 if bird else -100 * P * s
    me = bpy.data.meshes.new(name)
    me.from_pydata([(-w / 2, 0, z0), (w / 2, 0, z0), (w / 2, 0, z0 + h), (-w / 2, 0, z0 + h)], [], [(0, 1, 2, 3)])
    uv = me.uv_layers.new()
    for i, q in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): uv.data[i].uv = q
    me.materials.append(m.m)
    o = link(name, me)
    o.location = loc
    c = S.camera.location
    o.rotation_euler = (0, rot, math.atan2(c.x - loc[0], -(c.y - loc[1])))
    return o


# ---------------------------------------------------------------- camera and light
def camera(pos, tgt, lens=50, focus=None, fstop=2.0):
    c = bpy.data.cameras.new("c")
    o = link("c", c)
    pos, tgt = Vector(pos), Vector(tgt)
    o.location = pos
    o.rotation_euler = (tgt - pos).to_track_quat("-Z", "Y").to_euler()
    c.lens, c.sensor_fit, c.sensor_height, c.clip_start, c.clip_end = lens, "VERTICAL", 36, .02, 3000
    S.camera = o
    c.dof.use_dof = True
    c.dof.focus_distance = (Vector(focus) - pos).dot((tgt - pos).normalized())
    c.dof.aperture_fstop = fstop
    c.dof.aperture_blades = 9


def sun(az, el, k, c="#ffffff", ang=.9):
    l = bpy.data.lights.new("sun", "SUN")
    l.energy, l.angle, l.color = k, R(ang), col(c)[:3]
    o = link("sun", l)
    o.rotation_euler = Vector((math.sin(R(az)) * math.cos(R(el)), math.cos(R(az)) * math.cos(R(el)), math.sin(R(el)))).to_track_quat("Z", "Y").to_euler()


def area(p, t, size, k, c="#ffffff"):
    l = bpy.data.lights.new("a", "AREA")
    l.energy, l.size, l.color = k, size, col(c)[:3]
    o = link("a", l)
    o.location = p
    o.rotation_euler = (Vector(t) - Vector(p)).to_track_quat("-Z", "Y").to_euler()
    o.visible_camera = False


def world(hdr=None, k=1., rz=0., sky=None):
    w = bpy.data.worlds.new("w")
    S.world = w
    w.use_nodes = True
    t = w.node_tree
    t.nodes.clear()
    nn = lambda q: t.nodes.new("ShaderNode" + q)
    o, bg, tc = nn("OutputWorld"), nn("Background"), nn("TexCoord")
    L = t.links.new
    L(bg.outputs[0], o.inputs[0])
    bg.inputs[1].default_value = k
    if hdr:
        e, mp = nn("TexEnvironment"), nn("Mapping")
        e.image = bpy.data.images.load(os.path.join(HDR, hdr))
        mp.inputs["Rotation"].default_value = (0, 0, R(rz))
        L(tc.outputs["Generated"], mp.inputs[0]); L(mp.outputs[0], e.inputs[0]); L(e.outputs[0], bg.inputs[0])
        return
    hz, zn, cloud = sky
    sp, r, mp, nz, cr, mx = nn("SeparateXYZ"), nn("ValToRGB"), nn("Mapping"), nn("TexNoise"), nn("ValToRGB"), nn("Mix")
    L(tc.outputs["Generated"], sp.inputs[0]); L(sp.outputs[2], r.inputs[0])
    r.color_ramp.elements[0].color = col(hz)
    r.color_ramp.elements[1].color = col(zn)
    r.color_ramp.elements[1].position = .5
    mp.inputs["Scale"].default_value = (1.6, 1.6, 5)
    L(tc.outputs["Generated"], mp.inputs[0]); L(mp.outputs[0], nz.inputs["Vector"])
    nz.inputs["Scale"].default_value, nz.inputs["Detail"].default_value, nz.inputs["Roughness"].default_value = 2.2, 9, .58
    cr.color_ramp.elements[0].position, cr.color_ramp.elements[1].position = .5, .72
    L(nz.outputs[0], cr.inputs[0])
    mx.data_type = "RGBA"
    L(cr.outputs[0], mx.inputs[0]); L(r.outputs[0], mx.inputs[6])
    mx.inputs[7].default_value = col(cloud)
    L(mx.outputs[2], bg.inputs[0])


# ---------------------------------------------------------------- train and track
def train(nose, L, loc=(0, 0, 0), beak=False):
    """nose tip at the origin pointing -Y, body to +Y. Rings use fixed angles, so stripes flow along the nose."""
    W, H, ZB = 3.35, 3.3, .42
    white = mat("tg", "#c9d0d8", "#bcc5cf", .2, 3, coat=.8) if beak else mat("tw", "#e9edf2", "#dfe5ec", .22, 3, coat=.6)
    blue = mat("tp", "#2c3f86", "#243470", .18, coat=.8) if beak else mat("tb", "#123f9c", "#0f3488", .2, coat=.7)
    dark, grey, lamp = mat("twin", "#05070a", rough=.04, coat=1.), mat("tgr", "#5a6068", "#42474e", .5, 8), emis("tl", "#fff3d0", 22)
    ns, prof = 72, []
    for i in range(ns):
        a = i / ns * math.tau
        e = 2 / 3.6
        prof.append((math.copysign(abs(math.sin(a)) ** e, math.sin(a)) * W / 2, math.copysign(abs(math.cos(a)) ** e, math.cos(a))))
    ys = [nose * (q / 60) ** 1.7 for q in range(61)]
    y = nose
    while y < L: ys += [y + .55, y + .56, y + 1.3, y + 1.31, y + 1.86]; y += 1.86

    def ring(y):
        u = min(1., y / nose)
        if beak:
            q = u * u * (3 - 2 * u)
            z0 = ZB + .85 * (1 - u) ** 1.4
            return .05 + .95 * math.sin(u * math.pi / 2) ** .75, z0, max(z0 + .12, ZB + .95 + (H - .95) * (.12 * u ** .6 + .88 * q))
        q = (1 - (1 - u) ** 2) ** .5
        return .3 + .7 * q, ZB + .3 * (1 - u) ** 2, ZB + H * (.3 + .7 * q ** 1.15)
    v = []
    for y in ys:
        wd, z0, z1 = ring(y)
        v += [(px * wd, y, (z0 + z1) / 2 + pz * (z1 - z0) / 2) for px, pz in prof]
    f, idx = [], []
    for j in range(len(ys) - 1):
        for i in range(ns):
            f.append((j * ns + i, j * ns + (i + 1) % ns, (j + 1) * ns + (i + 1) % ns, (j + 1) * ns + i))
            pz, y, m = (prof[i][1] + prof[(i + 1) % ns][1]) / 2, (ys[j] + ys[j + 1]) / 2, 0
            if -.2 < pz < .02: m = 1
            if pz < -.75: m = 3
            if y > nose + .3 and .1 < pz < .48 and .56 < (y - nose) % 1.86 < 1.31: m = 2
            if y < nose and pz > (.8 if beak else .6) and (.6 < y / nose < .76 if beak else .42 < y / nose < .68): m = 2
            idx.append(m)
    c0 = len(v)
    v.append((0, -.03, sum(q[2] for q in v[:ns]) / ns))
    for i in range(ns): f.append((c0, (i + 1) % ns, i)); idx.append(0)
    o = add("train", v, f, None, True, [white, blue, dark, grey], idx)
    o.location = loc
    X, Y, Z = loc
    yy = nose * (.3 if beak else .1)
    wd, z0, z1 = ring(yy)
    for k in (-1, 1): box((X + k * wd * W * .33, Y + yy, Z + z0 + (z1 - z0) * .62), (.42, .5, .2), lamp, .08)
    for q in range(int(nose) + 2, int(L), 4): box((X, Y + q, Z + .3), (2.6, 2.4, .6), grey, .05)
    return o


def track(x, y0, y1, m_rail, m_slab):
    box((x, (y0 + y1) / 2, .08), (2.9, y1 - y0, .16), m_slab, .03)
    for k in (-1, 1):
        box((x + k * .72, (y0 + y1) / 2, .22), (.075, y1 - y0, .13), m_rail, .02)
        for y in range(int(y0), int(y1)): box((x + k * .72, y, .17), (.34, .16, .06), m_rail, .01)


def nature(hz=150):
    bark = mat("bark", "#3a2a1f", "#5a4432", .9, 6, .6, haze=hz)
    tr = [tree("cedar%d" % i, bark, leafmat("cedar%d" % i, "#16361c", "#3f6b2c", hz), 9 + i, 11 + i, 15000, .1, True) for i in range(3)]
    tr += [tree("oak%d" % i, bark, leafmat("oak%d" % i, ["#2c5a1e", "#466f1f"][i], ["#6d9a34", "#9aa83a"][i], hz), 7, 31 + i, 14000, .12) for i in range(2)]
    gr = [tuft("g%d" % i, leafmat("gr%d" % i, "#3f6420", "#93a848"), 60, .42, .2, .007, i) for i in range(4)]
    return tr, gr


def forest(seed, n, hfn, trees, xr, yr, skip=lambda x, y: False):
    r, c = random.Random(seed), 0
    while c < n:
        x, y = r.uniform(*xr), r.uniform(*yr)
        if skip(x, y): continue
        c += 1
        k = .75 + r.random() * .6
        inst(r.choice(trees), (x, y, hfn(x, y) - .2), r.random() * 6, (k, k, k * (.9 + r.random() * .3)))


def grass(gr, n, xr, yr, hfn, s=1., seed=3):
    r = random.Random(seed)
    for _ in range(n):
        x, y = r.uniform(*xr), r.uniform(*yr)
        inst(r.choice(gr), (x, y, hfn(x, y) - .01), r.random() * 6.3, s * (.55 + r.random() * .8))


# ---------------------------------------------------------------- scenes
def mountain(x, y):
    d, side = max(0, y - 9.5), max(0, abs(x + .9) - 4.2)
    z = 13 * min(1, d / 22) + 3.0 * min(1, max(0, side - .3) / 5) * min(1, max(0, (y + 6) / 12))
    return z * (.85 + .35 * noise.fractal(Vector((x * .06, y * .06, 0)), 1, 2, 4)) + (.25 * noise.noise(Vector((x * .4, y * .4, 3))) if side > .5 or d > 4 else 0)


def hillz(x, y):
    return max(10.5, mountain(x, y) + 4) if y > 9.6 and abs(x + .9) < 5.6 else mountain(x, y)


def tunnel():
    HAZE[0] = "#c3d6e6"
    hz, xc = 170, -.9
    tr, gr = nature(hz)
    conc = mat("conc", "#8f8c84", "#b5b1a6", .85, 1.3, .25, bscale=14, detail=12)
    conc2 = mat("conc2", "#a29d92", "#c0bbb0", .85, 2, .25)
    rail, slab, pole = mat("rail", "#6a5a50", "#8c8078", .32, 10, metal=.9), mat("slab", "#807d76", "#9c988e", .9, 3, .3), mat("pole", "#7d8288", "#979ca1", .45, 4, metal=.8)
    grid(-45, 45, -14, 75, 220, 220, hillz, mat("soil", "#4a4a2a", "#66703a", .95, 2, .5, haze=hz), cut=lambda x, y: 9.0 < y < 10.1 and abs(x - xc) < 5.8)
    # portal wall with arch, and the bore behind it
    seg, rx, rz, cz, W, H = 40, 2.75, 2.5, 2.9, 5.7, 8.1
    arch = [(xc - rx, 0)] + [(xc - rx * math.cos(t / seg * math.pi), cz + rz * math.sin(t / seg * math.pi)) for t in range(seg + 1)] + [(xc + rx, 0)]

    def outp(p):
        dx, dz = p[0] - xc, p[1] - cz
        if dz <= 0: return (xc + math.copysign(W, dx), p[1])
        k = min(W / max(1e-6, abs(dx)), (H - cz) / max(1e-6, dz))
        return (xc + dx * k, cz + dz * k)
    n = len(arch)
    v = [(p[0], 9.4, p[1]) for p in arch] + [(q[0], 9.4, q[1]) for q in map(outp, arch)] + [(p[0], 39.4, p[1]) for p in arch]
    f = [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)] + [(i, i + 1, 2 * n + i + 1, 2 * n + i) for i in range(n - 1)]
    # corner triangles the radial mapping leaves open
    for k in (-1, 1): box((xc + k * (W - .6), 9.5, H - 1.4), (1.2, .1, 2.8), conc, 0)
    add("portal", v, f, conc)
    box((xc, 26, 3), (6, .2, 7), emis('void', '#000000', 0), 0)
    box((xc, 9.4, H + .1), (11.8, 1, .45), conc, .06)
    for k in (-1, 1): box((xc + k * 5.75, 8.7, 4), (.6, 2.0, 8.2), conc, .08)
    for i in range(0, seg + 1, 2):
        t = i / seg * math.pi
        box((xc - (rx + .2) * math.cos(t), 9.32, cz + (rz + .2) * math.sin(t)), (.42, .25, .37), conc2, .03, (0, t - math.pi / 2, 0))
    track(xc, -14, 40, rail, slab)
    box((xc, 0, -.02), (6.4, 60, .06), mat("ballast", "#6a655e", "#8a857c", .95, 12, .9, bscale=40), 0)
    st = [rock("st%d" % i, mat("stn", "#5f5b55", "#9a958b", .9, 3), 2, .3, i) for i in range(3)]
    for _ in range(1800): inst(rnd.choice(st), (xc + rnd.choice((-1, 1)) * rnd.uniform(1.5, 3.0), rnd.uniform(-9, 9), .02), rnd.random() * 6, .04 + rnd.random() * .05)
    for y in (-3, 4.5):
        cyl((xc - 3.4, y, 0), .11, 6.6, pole)
        box((xc - 1.9, y, 6.3), (3.2, .09, .09), pole)
    box((xc, 0, 5.75), (.02, 24, .02), pole, 0)
    for k in range(8): cyl((1.15, -9 + k * 2.2, 0), .035, 1.1, pole)
    for z in (.5, .95): box((1.15, -1.5, z), (.03, 17, .03), pole, 0)
    forest(5, 240, hillz, tr, (-30, 30), (11, 70))
    forest(6, 26, mountain, tr, (-18, 18), (-1, 10), lambda x, y: abs(x - xc) < 7.4)
    grass(gr, 1700, (1.3, 6.5), (-10, 9), mountain, .8)
    grass(gr, 900, (-9, -4.8), (-5, 9), mountain)
    grass(gr, 600, (-8, 7), (10, 13), hillz, 1.6)
    world(sky=("#dfe9f2", "#4f8fd6", "#ffffff"), k=.9)
    sun(120, 38, 4.2, "#ffe6bf")
    camera((2.9, -11.0, 1.45), (.15, 0, 2.35), 43, (1.95, -5.2, 1), 1.0)
    train(5.2, 44, (xc, 3.4, 0))
    EM[0] = .9
    sprite("nak_ears", (1.85, -5.2, 0))
    v, f = [], []
    for _ in range(70):
        c, u = Vector((rnd.uniform(-3.5, 3.4), rnd.uniform(-8, 3), rnd.uniform(.2, 5))), Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized() * .05
        w, k = u.orthogonal() * .5, len(v)
        v += [tuple(c - u), tuple(c + w), tuple(c + u), tuple(c - w)]
        f.append((k, k + 1, k + 2, k + 3))
    add("fly", v, f, leafmat("fly", "#5a7a26", "#b8a040"))


def room():
    """old wooden house; the hillside is outside the open window"""
    HAZE[0] = "#cfdff0"
    tr, gr = nature(60)
    wood, wood2 = mat("wd", "#5a3820", "#7d5230", .42, 1.2, .2, bscale=20, stretch=(8, 8, 1)), mat("wd2", "#6b4526", "#8f6238", .4, 1.2, .2, bscale=20, stretch=(1, 10, 10))
    pl, paper = mat("plaster", "#c9b48e", "#d8c6a2", .95, 2, .3, bscale=30), mat("shoji", "#f4ead2", "#fbf4e2", .9, 3, trans=.5)
    s = N("tatami")
    wv = s.n("TexWave", Vector=s.n("TexCoord").outputs["Object"], Scale=32., Distortion=.6).outputs[1]
    nb = s.n("Bump", Strength=.35, Distance=.01, Height=wv).outputs[0]
    s.end(s.n("BsdfPrincipled", Roughness=.7, Base_Color=ramp(s, wv, [(0, "#a89a56"), (1, "#c9bd7c")]), Normal=nb).outputs[0])
    for i in range(-3, 4):
        for j in range(-3, 2):
            box((i * .95, j * 1.9 + .6, -.03), (.94, 1.89, .06), s.m, .005)
            box((i * .95 + .47, j * 1.9 + .6, .001), (.05, 1.9, .012), mat("hem", "#20361f", rough=.8), 0)
    y = 1.9
    for x0, x1, z0, z1 in ((-3.2, -1.25, 0, 3), (1.25, 3.2, 0, 3), (-1.25, 1.25, 0, .55), (-1.25, 1.25, 2.25, 3)): box(((x0 + x1) / 2, y, (z0 + z1) / 2), (x1 - x0, .12, z1 - z0), pl, 0)
    for x in (-1.25, 0, 1.25): box((x, y - .02, 1.4), (.09, .16, 1.75), wood, .012)
    for z in (.55, 1.4, 2.25): box((0, y - .03, z), (2.62, .14, .07 if z == 1.4 else .11), wood2, .012)
    for x in (-3.0, 3.0): box((x, 0, 1.5), (.12, 6, 3), pl, 0)
    for x in (-2.4, -1.32, 1.32, 2.4): box((x, y - .07, 1.5), (.13, .13, 3), wood, .015)
    box((0, y - .08, 2.42), (6, .1, .14), wood2, .01)
    box((0, 0, 3.0), (6.2, 6, .08), wood2, 0)
    for k in range(-4, 5): box((k * .62, 0, 2.94), (.07, 6, .09), wood2, .01)
    for sx in (-1, 1):
        for j in range(2):
            cx = sx * (1.72 + j * .72)
            box((cx, y - .12, 1.1), (.66, .012, 2.1), paper, 0)
            for q in range(5): box((cx - .32 + q * .16, y - .13, 1.1), (.018, .02, 2.1), wood, 0)
            for q in range(8): box((cx, y - .13, .08 + q * .295), (.66, .02, .018), wood, 0)
    tbl = mat("lacq", "#2a120c", "#3a1a10", .18, 2, coat=.6, stretch=(1, 8, 8))
    box((0, .75, .34), (1.15, .6, .05), tbl, .015)
    for x in (-.5, .5):
        for yy in (.52, .98): box((x, yy, .16), (.06, .06, .32), tbl, .01)
    cer, tea = mat("cer", "#e9e4d6", "#f6f1e6", .16, 6, coat=.6), glass("tea", "#a8742c", 0.)
    cup = [(0, 0), (.032, 0), (.045, .02), (.05, .09), (.046, .09), (.04, .02), (0, .015)]
    for p_, rt in (((-.12, -.15, .5), (.5, .3, 0)), ((.1, .05, .66), (-.4, -.5, 0))): lathe(cup, cer, p_, 32, rt)
    lathe([(0, 0), (.08, 0), (.12, .06), (.11, .12), (.04, .15), (0, .16)], mat("pot", "#23313f", "#2f4354", .3, 5, .2), (0, .7, .52), 36, (.22, .1, 0))
    ball = [(0, -1), (.5, -.86), (.86, -.5), (1, 0), (.86, .5), (.5, .86), (0, 1)]
    for _ in range(34): lathe(ball, tea, (rnd.choice((-.12, .1)) + rnd.gauss(0, .07), -.1 + rnd.gauss(0, .06), .66 + abs(rnd.gauss(0, .12))), 10, (0, 0, 0), .005 + rnd.random() * .009)

    def h(x, yy): return -1.2 + max(0, yy - 7) * .42 + .5 * noise.noise(Vector((x * .3, yy * .3, 0)))
    grid(-30, 30, 2.4, 50, 60, 60, h, mat("so2", "#50612c", "#6f7c3c", .95, 1, .3))
    forest(9, 90, h, tr, (-18, 18), (8, 40))
    grass(gr, 400, (-3, 3), (3, 8), h, 2.)
    world(sky=("#e6eef6", "#6fa6e0", "#ffffff"), k=1.2)
    sun(28, 40, 5.5, "#ffe2b0")
    area((0, 1.7, 1.5), (0, -1, 1), 2, 60, "#ffeccb")
    area((-1.6, -3.4, 2.7), (0, .5, .8), 1.6, 75, "#ffd9a6")
    camera((0, -4.9, 1.3), (0, .6, 1.1), 34, (0, -1.2, 1), 1.0)
    EM[0] = .8
    sprite("gran", (-.55, -1.3, 0), .78)
    sprite("neigh", (.55, -1.1, 0), .78)


def river():
    HAZE[0] = "#bcd0b0"
    tr, gr = nature(45)
    s = N("water")
    pos = s.n("NewGeometry").outputs["Position"]
    n1 = s.n("TexNoise", Vector=pos, Scale=5., Detail=3.).outputs[0]
    dist = s.n("VectorMath", "DISTANCE", i0=pos, i1=(.16, 0, 0)).outputs["Value"]
    sn = s.n("Math", "SINE", i0=s.n("Math", "MULTIPLY", i0=dist, i1=34.).outputs[0]).outputs[0]
    fall = s.n("MapRange", Value=dist, From_Max=1.5, To_Min=1., To_Max=0.).outputs[0]
    a = s.n("Math", "MULTIPLY", i0=s.n("Math", "MULTIPLY", i0=sn, i1=fall).outputs[0], i1=.45).outputs[0]
    nb = s.n("Bump", Strength=.5, Distance=.02, Height=s.n("Math", "ADD", i0=a, i1=n1).outputs[0]).outputs[0]
    s.end(s.mix(s.n("LightPath").outputs["Is Shadow Ray"], s.n("BsdfGlass", Color=col("#d3e6da"), Roughness=.01, IOR=1.33, Normal=nb).outputs[0], s.n("BsdfTransparent", Color=col("#cfe2d4")).outputs[0]))
    add("water", [(-20, -6, 0), (20, -6, 0), (20, 14, 0), (-20, 14, 0)], [(0, 1, 2, 3)], s.m)

    def bed(x, y): return -.55 + .12 * noise.fractal(Vector((x, y, 0)), 1, 2, 4) + max(0, y - 3.2) * .5 + max(0, abs(x) - 2.6) * .35
    grid(-14, 14, -5, 14, 160, 110, bed, mat("bed", "#4f4a36", "#8a7d5c", .9, 3, .6))
    st = [rock("rk%d" % i, mat("rk%d" % i, "#4b4a44", "#85827a", .75, 2.2, .5), 4, .32, i) for i in range(4)]
    ms = [rock("ms%d" % i, mat("moss", "#3f5a1e", "#6f7d4a", .95, 3.2, .9, bscale=26), 4, .3, 9 + i) for i in range(2)]
    for _ in range(420):
        x, y = rnd.uniform(-4, 4), rnd.uniform(-3.4, 4.2)
        inst(rnd.choice(st), (x, y, bed(x, y)), rnd.random() * 6, .05 + rnd.random() ** 2 * .22)
    for x, y, k in ((-1.5, 1.7, .55), (1.45, 1.4, .42), (-1.0, 2.7, .6), (1.9, 2.7, .75), (-2.3, .4, .5), (.5, 3.4, .5), (1.75, -.4, .3), (-1.15, -1.6, .22)): inst(rnd.choice(ms + st[:1]), (x, y, -.08), rnd.random() * 6, k)
    grass(gr, 800, (-6, 6), (4.0, 7.5), bed, 1.5)
    rd = tuft("reed", leafmat("reed", "#5a7a2a", "#a9b552"), 26, 1.5, .3, .012, 5)
    for x, y in ((-1.9, 3.2), (-1.4, 3.5), (2.0, 3.4), (2.6, 3.0), (-2.5, 2.8), (.2, 4.6), (-.4, 4.2)): inst(rd, (x, y, -.3), rnd.random() * 6, .8 + rnd.random() * .4)
    forest(8, 70, bed, tr, (-14, 14), (8, 22))
    for x in (-1, 1): inst(rd, (x * .85, -2.35, -.5), x, .75)
    world("forest.exr", 1.0, 60)
    sun(-35, 42, 5.0, "#ffe2ad", .6)
    camera((.1, -4.3, .95), (.05, 1.2, .72), 50, (.1, 0, .6), 1.2)
    EM[0] = .85
    sprite("bird_dive", (-.10, 0, .86), .42, R(62), True, .3)
    sprite("nak_bino", (-.95, 2.35, .18), .72)
    dr = glass("drop", "#ffffff", 0.)
    ball = [(0, -1), (.5, -.86), (.86, -.5), (1, 0), (.86, .5), (.5, .86), (0, 1)]
    for _ in range(150):
        a, h = rnd.random() * 6.28, abs(rnd.gauss(0, .16))
        d = .05 + h * .55 * rnd.random() + rnd.random() * .05
        lathe(ball, dr, (.16 + math.cos(a) * d, math.sin(a) * d, h + .01), 12, (0, 0, 0), .0035 + rnd.random() ** 2 * .012)
    lathe([(.07 + .012 * q, .004 + .05 * math.sin(q / 5 * math.pi) * (1 - q / 9)) for q in range(6)], dr, (.16, 0, 0), 48)


def lab():
    wd = mat("bench", "#7a4f2c", "#a3723f", .38, 1.1, .15, bscale=18, stretch=(1, 9, 9), coat=.2)
    wall, steel, dk = mat("lw", "#5d6f6a", "#6d807a", .9, 2, .2), mat("steel", "#9aa0a6", "#b4b9be", .25, 20, metal=1.), mat("dkm", "#2a2d33", "#3a3e45", .5, 8)
    box((0, 2.6, 1.6), (9, .1, 3.4), wall, 0)
    box((0, 0, -.02), (10, 9, .04), mat("lf", "#5a5148", "#766b5e", .35, 1.5, .1), 0)
    box((-3.3, 0, 1.6), (.1, 8, 3.4), wall, 0)
    box((0, -.95, .84), (3.6, .8, .07), wd, .015)
    for x in (-1.6, 1.6): box((x, -.95, .4), (.1, .6, .8), dk, .02)
    box((0, -1.33, .52), (3.6, .05, .6), wd, .01)
    for x in (-1.2, 0, 1.2): box((x, -1.37, .6), (.9, .02, .3), mat('drw', '#8a5a32', '#a3723f', .35, 1.1, stretch=(1, 9, 9)), .01); cyl((x, -1.38, .62), .012, .06, steel, (R(90), 0, 0))
    z = 1.17  # miniature tunnel: clear tube on steel stands
    lathe([(.13, 0), (.13, 1.5), (.122, 1.5), (.122, 0), (.13, 0)], glass("tube", "#eef8fb", 0.), (-.3, -1.0, z), 64, (0, R(90), 0))
    for x in (-.25, .4, 1.05):
        box((x, -1.0, .96), (.05, .14, .2), dk, .01)
        lathe([(.137, 0), (.15, 0), (.15, .04), (.137, .04), (.137, 0)], steel, (x, -1.0, z), 48, (0, R(90), 0))
    W, B_, OR, DK = mat("mod", "#eef1f5", "#e3e8ee", .2, 3, coat=.8), mat("modb", "#2462c8", rough=.25, coat=.6), mat("modo", "#e6772a", rough=.3, coat=.5), mat("modk", "#24262c", rough=.25, coat=.6)
    beak = [(0, 0)] + [(.085 * math.sin(u / 20 * math.pi / 2) ** 1.25, u / 20 * .42) for u in range(1, 21)] + [(.085, .56), (0, .56)]
    blunt = [(.085 * math.sin(u / 12 * math.pi / 2), .1 * (1 - math.cos(u / 12 * math.pi / 2))) for u in range(13)] + [(.085, .26), (0, .26)]
    cone = [(0, 0), (.085, .2), (.085, .34), (0, .34)]
    mid = [(.085 * (u / 16) ** .5, u / 16 * .26) for u in range(17)] + [(.085, .38), (0, .38)]
    lathe(beak, W, (-.5, -1.0, z), 56, (0, R(90), 0))  # nose points left, half out of the tube
    lathe(beak[:13], B_, (-.502, -1.0, z), 56, (0, R(90), 0), 1.006)
    for x, pr, m in ((.42, blunt, DK), (.66, cone, OR), (-.62, mid, B_)):
        h = max(q[1] for q in pr)
        lathe([(r, h - q) for r, q in reversed(pr)], m, (x, -1.2, .878), 48)
    pap = mat("pap", "#f1ead8", "#f8f3e6", .9)
    box((0, -1.22, .88), (.5, .3, .004), pap, 0, (0, 0, .2))
    cyl((.1, -1.25, .89), .006, .19, OR, (0, R(90), .6))
    BK = [mat("bk%d" % i, c, rough=.6) for i, c in enumerate(("#7a2f28", "#2f4f74", "#8a7a3c", "#3f6a4a", "#c9b892", "#4a3a5a"))]
    for zz in (1.2, 1.75, 2.3, 2.85):
        box((-1.5, 2.4, zz), (2.6, .3, .04), wd, .01)
        x = -2.7
        while x < -.35:
            w, h = .04 + rnd.random() * .06, .22 + rnd.random() * .16
            box((x, 2.38, zz + .02 + h / 2), (w, .2, h), rnd.choice(BK), .004)
            x += w + .006
    for x in (.35, 1.25):
        box((x, 2.52, 2.0), (.8, .04, 1.2), emis("win", "#ffe9c4", 5), 0)
        box((x, 2.5, 2.0), (.04, .06, 1.2), dk, 0)
        box((x, 2.5, 2.0), (.8, .06, .04), dk, 0)
    lathe([(.03, .24), (.16, 0), (.15, 0), (.02, .22)], mat("lampm", "#1f6a4a", rough=.3, coat=.5), (-.95, -.3, 1.9), 40)
    lathe([(0, -.05), (.05, 0), (0, .05)], emis("lb", "#ffd08a", 45), (-.95, -.3, 1.94))
    cyl((-.95, -.3, .9), .012, 1.2, dk)
    world("interior.exr", .55, 40)
    area((2.6, -2.6, 2.8), (0, -.8, 1), 1.4, 130, "#fff0d8")
    area((-2.6, -.4, 2.6), (0, -.4, 1.2), 1.2, 110, "#ffcf9a")
    area((.8, 2.2, 2.2), (0, -.6, 1), 1.4, 60, "#ffe2b4")
    camera((.12, -4.4, 1.55), (.0, 0, 1.42), 47, (0, -.75, 1.4), 1.0)
    EM[0] = .85
    sprite("nak_idea", (.1, -.4, .28), .98)


def finale():
    HAZE[0] = "#f0c8a8"
    tr, gr = nature(260)
    conc, rail, pole = mat("conc", "#8f8c84", "#b5b1a6", .85, 1.3, .25, bscale=14, detail=12), mat("rail", "#6a5a50", "#8c8078", .32, 10, metal=.9), mat("pole", "#7d8288", "#979ca1", .45, 4, metal=.8)

    def h(x, y): return -.15 - min(3, max(0, abs(x + 2.2) - 4.6)) * .5 + max(0, y - 60) * .06
    grid(-160, 160, -14, 320, 120, 120, h, mat("fld", "#586a2a", "#8f8a3c", .95, .3, .4, haze=260))
    forest(4, 260, h, tr, (-70, 70), (16, 150), lambda x, y: abs(x + 2.2) < 7)

    def fuji(x, y):
        d = math.hypot(x - 30, y - 620)
        return max(-5, 250 * math.exp(-d / 150) - 16 + 7 * noise.fractal(Vector((x * .02, y * .02, 1)), 1, 2, 5) * min(1, d / 90))
    s = N("fuji")
    pos = s.n("NewGeometry").outputs["Position"]
    nz = s.n("TexNoise", Vector=pos, Scale=.04, Detail=8.).outputs[0]
    aa = s.n("Math", "ADD", i0=s.n("SeparateXYZ", Vector=pos).outputs[2], i1=s.n("Math", "MULTIPLY", i0=nz, i1=60.).outputs[0]).outputs[0]
    c = ramp(s, s.n("MapRange", Value=aa, From_Min=130., From_Max=190.).outputs[0], [(.2, "#5f6f94"), (.75, "#f2ecef")])
    s.end(s.mix(.5, s.n("BsdfPrincipled", Base_Color=c, Roughness=.9).outputs[0], s.n("Emission", Color=col("#d9a9a6"), Strength=.7).outputs[0]))
    grid(-500, 560, 330, 900, 160, 120, fuji, s.m)
    box((-2.2, 60, 0), (8, 150, .3), conc, .02)
    track(-2.6, -14, 130, rail, conc)
    box((.6, 28, .3), (.25, 70, .9), conc, .03)
    for y in range(2, 100, 12):
        cyl((-5.6, y, 0), .13, 7.5, pole)
        box((-4.2, y, 7.0), (3.2, .1, .1), pole)
    for z in (6.0, 6.7): box((-2.6, 45, z), (.025, 120, .025), pole, 0)
    grid(1.4, 9, -12, 30, 30, 60, lambda x, y: .02 + .05 * noise.noise(Vector((x, y, 0))), mat("dirt", "#5c5a30", "#80803e", .95, 3, .5))
    grass(gr, 1400, (1.5, 6), (-9, 8), lambda x, y: .02)
    fl = [hide(add("fl%d" % i, [(math.cos(k * math.tau / 10) * .035, math.sin(k * math.tau / 10) * .035, 0) for k in range(10)], [tuple(range(10))], mat("pt%d" % i, q, rough=.6, trans=.4))) for i, q in enumerate(("#f07aa8", "#ffe9f2", "#f6c33a"))]
    for _ in range(260): inst(rnd.choice(fl), (rnd.uniform(1.6, 4.5), rnd.uniform(-8.4, 3), .25 + rnd.random() * .25), rnd.random() * 6, .6 + rnd.random() * .6, rnd.uniform(-.6, .6), rnd.uniform(-.6, .6))
    train(15, 75, (-2.6, -3.2, 0), True)
    world(sky=("#ffc890", "#5f7fc0", "#ffe3cf"), k=1.0)
    sun(150, 16, 5.0, "#ffc489", 1.2)
    camera((2.6, -10.2, 1.4), (-1.4, 4, 2.0), 38, (1.6, -5.0, 1.1), 1.4)
    EM[0] = .9
    sprite("nak_proud", (1.45, -5.0, .02), .95)
    sprite("bird_sit", (2.08, -4.95, 1.75), .2, 0., True)


def setup_render(samples, pct, sc=None):
    # ---------------------------------------------------------------- render
    r, c = S.render, S.cycles
    r.engine = "CYCLES"
    c.samples, c.use_adaptive_sampling, c.adaptive_threshold, c.use_denoising = samples, True, .02, True
    c.max_bounces, c.transparent_max_bounces, c.caustics_reflective, c.caustics_refractive, c.sample_clamp_indirect = 8, 16, False, False, 8
    r.resolution_x, r.resolution_y, r.resolution_percentage = 1080, 1920, pct
    r.image_settings.file_format = "PNG"
    r.filepath = OUT
    pr = bpy.context.preferences.addons["cycles"].preferences
    for ty in ("OPTIX", "CUDA"):
        try:
            pr.compute_device_type = ty
            pr.get_devices()
            for d in pr.devices: d.use = d.type == ty or (d.type == "CPU" and os.environ.get("EP18_CPU") == "1")
            print("DEVICES", [(d.name, d.type) for d in pr.devices if d.use])
            if any(d.use for d in pr.devices): c.device = "GPU"; break
        except Exception as e: print("device", e)
    if os.environ.get("EP18_CPU") == "only":
        c.device = "CPU"; S.render.threads_mode = "FIXED"; S.render.threads = int(os.environ.get("EP18_THREADS", "12")); print("DEVICES CPU only", S.render.threads)
    for k in ("AgX", "Filmic"):
        try: S.view_settings.view_transform = k; break
        except TypeError: pass
    for k in ("AgX - Medium High Contrast", "Medium High Contrast"):
        try: S.view_settings.look = k; break
        except TypeError: pass
    S.view_settings.exposure = {"tunnel": .15, "room": .5, "river": .25, "lab": .35, "finale": .2}.get(sc, 0)


if __name__ == "__main__":
    globals()[SC]()
    setup_render(SMP, PCT, SC)
    t = time.time()
    bpy.ops.render.render(write_still=True)
    print("DONE", SC, round(time.time() - t), "s", S.cycles.device)
