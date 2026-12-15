"""EP19 "Oil on the Puddles": one realistic path-traced world (Panama Canal Zone camp, ~1905) with crayon cutout actors,
same look as EP18. One world, several camera positions along the planned one-take path.
blender -b --factory-startup --python pipeline/blender/ep19.py -- <shot> <sprite dir> <out.png> [scale%] [samples]
shots: puddle | cut | barrel | porch
"""
import bpy, math, os, random, sys, time
from mathutils import Vector, Matrix, noise
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ep18 as E
from ep18 import S, R, N, col, ramp, mat, glass, emis, leafmat, add, inst, hide, box, lathe, cyl, rock, grid, tuft, tree, world, sun, area, camera, sprite, forest, grass

SC, OUT = E.SC, E.OUT
rnd = random.Random(19)
sm = lambda u: (lambda t: t * t * (3 - 2 * t))(max(0., min(1., u)))
HZ = 520
# puddles on the camp street: (x, y, radius)
PUD = [(1.0, .4, 1.05), (-1.3, 3.2, .8), (.6, 6.5, 1.2), (-.4, 10.5, .9), (1.6, 13.5, .7), (-1.8, -1.6, .6), (6.1, 31.3, .8), (-7.4, -15.8, 2.6)]
CUT_Y = 64


# ================================================================ terrain
def cutz(x, y):
    d = abs(y - CUT_Y) + (1.2 if y > CUT_Y else .35) * noise.noise(Vector((x * .22, y * .1, 9)))
    if d >= 30: return 0.
    k = (30 - d) / 4.0
    lv = math.floor(k)
    return -3.2 * min(7.5, lv + sm(((k % 1) - .72) / .28))


def H(x, y):
    n = noise.fractal(Vector((x * .05, y * .05, 0)), 1, 2, 4)
    z = .05 * noise.noise(Vector((x * 1.4, y * 1.4, 2))) + .02 * noise.noise(Vector((x * 6, y * 6, 5)))
    if -12 < y < 26:
        for xr in (-.95, .95): z -= .05 * math.exp(-((x - xr) / .22) ** 2)
    for px, py, r in PUD:
        d = math.hypot(x - px, (y - py) * 1.25)
        z -= .1 * sm((r - d) / .35)
    side = sm((32 - y) / 6) if y > -10 else 1.
    if y < -8: z -= .0
    z += 24 * sm((abs(x) - 26) / 40) * (.75 + .5 * n) * (1 if y < 30 else sm((abs(x) - 60) / 40))  # jungle hills close every horizon
    z += 20 * sm((-y - 24) / 34) * (.8 + .4 * n)
    z += 2.2 * sm((abs(x) - 9) / 10) * (.7 + .6 * n) * sm((32 - y) / 6)
    z += cutz(x, y)
    z += 30 * sm((y - 96) / 40) * (.8 + .4 * n)
    return z


def ground_mat():
    s = N("ground")
    oc = s.n("TexCoord").outputs["Object"]
    z = s.n("SeparateXYZ", Vector=oc).outputs[2]
    nz = s.n("TexNoise", Vector=oc, Scale=1.6, Detail=10., Roughness=.62).outputs[0]
    nzb = s.n("TexNoise", Vector=oc, Scale=14., Detail=10., Roughness=.65).outputs[0]
    mud = ramp(s, s.n("Math", "ADD", i0=nz, i1=s.n("Math", "MULTIPLY", i0=nzb, i1=.35).outputs[0]).outputs[0], [(.45, "#5e4128"), (.7, "#8f6a44"), (.9, "#a88660")])
    clay = ramp(s, s.n("Math", "ADD", i0=nz, i1=s.n("Math", "MULTIPLY", i0=z, i1=.012).outputs[0]).outputs[0], [(.25, "#6a3f20"), (.45, "#94602f"), (.7, "#b98a52")])
    green = ramp(s, nz, [(.35, "#2c4a1a"), (.65, "#557a2a")])
    kc = s.n("MapRange", Value=z, From_Min=-.6, From_Max=-1.6).outputs[0]
    kg = s.n("MapRange", Value=z, From_Min=.5, From_Max=1.4).outputs[0]
    c1 = s.n("Mix", data_type="RGBA") if False else None
    m1 = s.n("MixRGB", Fac=kc, Color1=mud, Color2=clay).outputs[0]
    m2 = s.n("MixRGB", Fac=kg, Color1=m1, Color2=green).outputs[0]
    wet = s.n("MapRange", Value=nzb, To_Min=.35, To_Max=.8).outputs[0]
    p = s.n("BsdfPrincipled", Base_Color=m2, Roughness=wet, Normal=s.n("Bump", Strength=.55, Distance=.04, Height=nzb).outputs[0])
    return s.end(E.hazed(s, p.outputs[0], HZ))


def oil_water(name="oilwater", film=True):
    """muddy puddle water with a thin oil film: thin-film interference gives the rainbow sheen"""
    s = N(name)
    oc = s.n("TexCoord").outputs["Object"]
    sw = s.n("TexNoise", Vector=oc, Scale=1.3, Detail=4., Distortion=2.5).outputs[0]
    p = s.n("BsdfPrincipled", Base_Color=col("#1c1610"), Roughness=.02, IOR=1.4)
    try:
        s.l(s.n("MapRange", Value=sw, To_Min=180., To_Max=900.).outputs[0], p.inputs["Thin Film Thickness"])
        p.inputs["Thin Film IOR"].default_value = 1.5
    except KeyError:
        print("no thin film input")
    rip = s.n("TexNoise", Vector=oc, Scale=18., Detail=2.).outputs[0]
    s.l(s.n("Bump", Strength=.04, Distance=.01, Height=rip).outputs[0], p.inputs["Normal"])
    if not film: return s.end(p.outputs[0])
    nz = s.n("TexNoise", Vector=oc, Scale=1.1, Detail=3., Distortion=1.6).outputs[0]
    bands = s.n("Math", "FRACT", i0=s.n("Math", "MULTIPLY", i0=nz, i1=7.).outputs[0]).outputs[0]
    rb = ramp(s, bands, [(0, "#c23a8e"), (.2, "#e0862c"), (.38, "#e6d23c"), (.55, "#35b56a"), (.74, "#2a86d8"), (.9, "#6a3ac0"), (1, "#c23a8e")])
    sheen = s.n("AddShader", i0=s.n("BsdfGlossy", Color=rb, Roughness=.06).outputs[0], i1=s.n("Emission", Color=rb, Strength=.1).outputs[0]).outputs[0]
    k = s.n("MapRange", Value=sw, From_Min=.38, From_Max=.56, To_Min=.05, To_Max=.62).outputs[0]
    return s.end(s.mix(k, p.outputs[0], sheen))


def disc(name, x, y, z, r, m, sx=1., sy=1.):
    n = 48
    v = [(x + math.cos(k / n * math.tau) * r * sx, y + math.sin(k / n * math.tau) * r * sy, z) for k in range(n)]
    return add(name, v, [tuple(range(n))], m)


# ================================================================ vegetation
def palm(name, bark, leaf, h=9., seed=1, lean=.35):
    r = random.Random(seed)
    v, f, mi = [], [], []
    sg, nseg = 8, 16
    pts = [Vector((lean * h * (t / nseg) ** 2, 0, h * t / nseg)) for t in range(nseg + 1)]
    for i, c in enumerate(pts):
        rr = .2 * (1 - .45 * i / nseg) * (1.08 if i % 2 else 1)
        for q in range(sg): v.append(tuple(c + Vector((math.cos(q / sg * math.tau) * rr, math.sin(q / sg * math.tau) * rr, 0))))
    for i in range(nseg):
        for q in range(sg): f.append((i * sg + q, i * sg + (q + 1) % sg, (i + 1) * sg + (q + 1) % sg, (i + 1) * sg + q)); mi.append(0)
    top = pts[-1]
    for k in range(14):
        a = k / 14 * math.tau + r.random() * .3
        L, up = 3.0 + r.random() * 1.2, .6 + r.random() * .5
        d = Vector((math.cos(a), math.sin(a), 0))
        side = Vector((-d.y, d.x, 0))
        at = lambda t: top + d * L * t + Vector((0, 0, up * math.sin(t * math.pi * .8) * L * .45 - t * t * L * .5))
        for j in range(44):  # two rows of narrow drooping leaflets along the rib
            t = .06 + .94 * j / 43
            c, fw = at(t), (at(t + .02) - at(t)).normalized()
            for q in (-1, 1):
                ln = (.95 * math.sin(math.pi * min(1, .12 + t * .86)) + .12) * (.85 + r.random() * .3)
                o = (side * q + fw * .55 + Vector((0, 0, r.uniform(-.25, .05)))).normalized()
                w, k0 = fw * .035, len(v)
                m1, m2 = c + o * ln * .5 - Vector((0, 0, .06 * ln)), c + o * ln - Vector((0, 0, .42 * ln))
                v.extend(tuple(z) for z in (c - w * .6, c + w * .6, m1 + w, m1 - w, m2))
                f += [(k0, k0 + 1, k0 + 2, k0 + 3), (k0 + 3, k0 + 2, k0 + 4)]; mi += [1, 1]
        for j in range(10):  # the rib
            A_, B_, k0 = at(j / 10), at((j + 1) / 10), len(v)
            for c in (A_, B_):
                for z in (side * .025, Vector((0, 0, .03)), side * -.025): v.append(tuple(c + z))
            f += [(k0, k0 + 1, k0 + 4, k0 + 3), (k0 + 1, k0 + 2, k0 + 5, k0 + 4)]; mi += [0, 0]
    return hide(add(name, v, f, None, mats=[bark, leaf], idx=mi))


def banana(name, leaf, seed=1):
    r = random.Random(seed)
    v, f = [], []
    for k in range(7):
        a = k / 7 * math.tau + r.random()
        d = Vector((math.cos(a), math.sin(a), 0)); side = Vector((-d.y, d.x, 0))
        L = 1.4 + r.random() * .6
        prev = None
        for j in range(12):
            t = j / 11
            c = Vector((0, 0, .9 + .5 * t)) + d * L * t + Vector((0, 0, -t * t * L * .55))
            w = .28 * math.sin(math.pi * min(1, t * 1.05 + .03))
            k0 = len(v); v.extend(tuple(p) for p in (c + side * w, c - side * w))
            if prev is not None: f.append((prev, prev + 1, k0 + 1, k0))
            prev = k0
    return hide(add(name, v, f, leaf))


def jungle_skip(x, y):
    if abs(x) < 8.5 and -10 < y < 26: return True          # camp street + huts
    if abs(y - CUT_Y) < 31 and abs(x) < 64: return True                    # the cut
    if -14 < x < 7 and -19.5 < y < -8: return True           # the old French dig and the swamp
    if 18 < y < 36 and -60 < x < 17: return True            # open view from the camp to the cut
    return False


# ================================================================ camp buildings
def hut(x, y, face):
    """two-room wooden quarters on stilts with a screened porch facing the street (face = +1 / -1 in x)"""
    wd = mat("plank", "#8a6a48", "#b59167", .7, 1, .25, bscale=30, stretch=(1, 1, 22))
    wd2 = mat("plank2", "#e4dccb", "#cfc6b2", .75, 1, .2, bscale=30, stretch=(1, 1, 22))  # whitewashed
    tin = mat("tin", "#7c7f80", "#a09a8e", .45, 2, .3, metal=.6, bscale=4)
    rust = mat("rust", "#7a4a2a", "#9c6238", .8, 3, .4)
    scr = N("screen"); scr.end(scr.mix(.28, scr.n("BsdfTransparent").outputs[0], scr.n("BsdfDiffuse", Color=col("#5a5a48")).outputs[0]))
    W, D, Z = 4.2, 6.0, .9
    for sx in (-1, 1):
        for sy in (-1, 0, 1): box((x + sx * W * .45, y + sy * D * .45, Z / 2 - .1), (.18, .18, Z + .2), wd, .01)
    box((x, y, Z), (W, D, .14), wd, .01)
    box((x - face * .5, y, Z + 1.35), (W - 1.1, D - .2, 2.6), wd2, .01)
    px = x + face * (W / 2 - .55)
    box((px, y, Z + 2.62), (1.1, D, .1), wd, .01)
    for sy in (-1, -1 / 3, 1 / 3, 1): box((px + face * .5, y + sy * (D / 2 - .1), Z + 1.3), (.1, .1, 2.6), wd, .005)
    box((px + face * .5, y, Z + 1.3), (.02, D, 2.5), scr.m, 0)  # screened porch (Gorgas screened every house)
    box((px + face * .5, y, Z + .45), (.08, D, .08), wd, .005)
    for k in (-1, 1):
        box((x + k * 1.15, y, Z + 3.1), (2.75, D + .6, .06), tin, .005, (0, k * R(32), 0))
    box((x, y, Z + 3.82), (.2, D + .6, .1), rust, .01)
    for sz in range(3): box((x + face * (W / 2 + .2 + sz * .3), y + D / 2 - .7, Z - .15 - sz * .3), (.3, 1.0, .06), wd, .005)
    for wy in (-1.4, 1.4):
        box((x - face * .5 + face * (W - 1.1) / 2 + face * .01, y + wy, Z + 1.6), (.03, .9, .9), scr.m, 0)


def barrel(x, y, rot=0., water=True):
    st = mat("stave", "#6a4a2c", "#8f6a42", .75, 1, .3, bscale=40, stretch=(30, 30, 1))
    hoop = mat("hoop", "#3a3330", "#5a4a40", .5, 6, metal=.7)
    prof = [(0, 0), (.3, 0), (.34, .3), (.36, .5), (.34, .7), (.3, 1.0), (.28, 1.0), (.32, .7), (.34, .5), (.32, .3), (.28, .04), (0, .04)]
    lathe(prof, st, (x, y, 0), 40, (0, 0, rot))
    for z in (.12, .38, .64, .9): lathe([(.345 - abs(z - .5) * .09, z), (.345 - abs(z - .5) * .09, z + .04)], hoop, (x, y, 0), 40)
    if water: disc("bw", x, y, .9, .3, WATER[1])


WATER = [None, None]  # oiled puddle, plain water


def steam_shovel(x, y, z, rot=0.):
    iron, dk, rustm = mat("iron", "#2a2826", "#3e3a36", .55, 4, .3, metal=.5, haze=HZ), mat("cab", "#3a3a36", "#4c4a44", .7, 3, haze=HZ), mat("rust2", "#6a3a22", "#8a5030", .85, 3, .4, haze=HZ)
    objs = [box((0, 0, .6), (2.6, 7.0, .5), iron), box((0, -.6, 1.9), (2.6, 3.8, 2.2), dk), box((0, -1.0, 3.25), (2.8, 4.2, .2), rustm),
            cyl((0, -2.2, 3.2), .22, 2.2, iron), box((0, 2.6, 2.6), (.4, .4, 5.0), iron, .02, (R(-35), 0, 0)),
            box((0, 4.4, 1.0), (1.4, 1.2, 1.2), rustm, .05), box((0, 3.2, 1.7), (.25, .25, 3.0), iron, .02, (R(-60), 0, 0))]
    for k in (-1, 1):
        for yy in range(-3, 4): objs.append(cyl((k * 1.0, yy * .9, .35), .35, .18, iron, (0, R(90), 0), 16))
    piv = bpy.data.objects.new("shovel", None); S.collection.objects.link(piv)
    for o in objs: o.parent = piv
    piv.location, piv.rotation_euler = (x, y, z), (0, 0, rot)


def rails(y, z, x0=-90, x1=90):
    rl, sl = mat("crail", "#4a3a30", "#6a5a50", .4, 10, metal=.8, haze=HZ), mat("tie", "#4a3a2a", "#6a5038", .9, 3, haze=HZ)
    for k in (-1, 1): box(((x0 + x1) / 2, y + k * .72, z + .12), (x1 - x0, .08, .1), rl, 0)
    for xx in range(int(x0), int(x1), 1): box((xx, y, z + .04), (.2, 2.2, .1), sl, 0)


# ================================================================ set dressing: no empty background anywhere
def flag(x, y, z, c, w=.7, h=.45):
    cyl((x, y, 0), .03, z, mat("fpole", "#8a7a60"))
    add("flag", [(x + w * i / 8, y + .08 * math.sin(i * .9), z - h * j - .05 - .02 * i) for i in range(9) for j in range(2)], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(8)], mat("fl" + c, c, rough=.8, trans=.3))


def bunting(a, b, sag=.7, n=16):
    a, b = Vector(a), Vector(b)
    cs = ["#d2402f", "#f0c030", "#2f86c8", "#3fa05a", "#f4ecd8"]
    pt = lambda t: a.lerp(b, t) - Vector((0, 0, sag * 4 * t * (1 - t)))
    sd = (b - a).normalized()
    for i in range(n):
        p = pt((i + .5) / n)
        add("bt", [tuple(p - sd * .15), tuple(p + sd * .15), tuple(p - Vector((0, 0, .34)))], [(0, 1, 2)], mat("bt%d" % (i % 5), cs[i % 5], rough=.8, trans=.3))
        q, u = pt(i / n), pt((i + 1) / n)
        add("rope", [tuple(q), tuple(u), tuple(u + Vector((0, 0, .015))), tuple(q + Vector((0, 0, .015)))], [(0, 1, 2, 3)], mat("rope", "#8a7850"))


def laundry(a, b):
    a, b = Vector(a), Vector(b)
    sd = (b - a).normalized()
    for q in (a, b): cyl((q.x, q.y, 0), .04, q.z, mat("fpole", "#8a7a60"))
    for i, c in enumerate(("#e8e2d0", "#c2503a", "#4d8fc4", "#e0a02c", "#e8e2d0", "#3fa05a")):
        p, w, h = a.lerp(b, (i + .7) / 6.4), .26, .5 + .2 * (i % 3)
        add("cl", [tuple(p + sd * (w * (2 * u / 5 - 1)) + Vector((.05 * math.sin(u * 1.7 + i), .05 * math.cos(u * 1.3), -h * v))) for v in range(2) for u in range(6)], [(u, u + 1, u + 7, u + 6) for u in range(5)], mat("cl" + c, c, rough=.9, trans=.35))


def crate(x, y, k=.6, rz=0., z=0.):
    m, d = mat("crate", "#9a7444", "#bd9560", .8, 2, .2, stretch=(1, 14, 1)), mat("crate2", "#6a4c2a", "#80603a", .8, 3)
    z += H(x, y) if not z else 0
    box((x, y, z + k / 2), (k, k, k), m, .01, (0, 0, rz))
    for q in (.06, .94): box((x, y, z + k * q), (k * 1.04, k * 1.04, k * .1), d, .006, (0, 0, rz))


def tent(x, y, rz=0.):
    c = mat("canvas", "#d9cca4", "#c4b588", .9, 2, .2, trans=.25)
    o = add("tent", [(-1.4, -1.8, 0), (1.4, -1.8, 0), (0, -1.8, 2.1), (-1.4, 1.8, 0), (1.4, 1.8, 0), (0, 1.8, 2.1)], [(0, 2, 5, 3), (2, 1, 4, 5), (3, 5, 4)], c)
    o.location, o.rotation_euler = (x, y, H(x, y)), (0, 0, rz)


def flowerpot(x, y, k, c):
    tc = mat("terra", "#a8532e", "#c46a3e", .8, 4, .1)
    lathe([(0, 0), (.14, 0), (.19, .3), (.21, .3), (.21, .36), (.17, .36), (.17, .3), (0, .3)], tc, (x, y, H(x, y)), 32, sc=k)
    lathe([(0, 0), (.24, 0), (.26, .05), (.23, .05), (.22, .02)], tc, (x, y, H(x, y)), 32, sc=k)
    disc("pw", x, y, H(x, y) + .325 * k, .17 * k, WATER[1])
    lm, r = leafmat("potleaf", "#2f6a24", "#7ab040"), random.Random(int(x * 100 + y * 10))
    for _ in range(16):
        a, L = r.random() * 6.28, r.uniform(.25, .5) * k
        d = Vector((math.cos(a) * r.uniform(.2, .7), math.sin(a) * r.uniform(.2, .7), 1)).normalized()
        sd, b = Vector((-d.y, d.x, 0)).normalized() * .035 * k, Vector((x, y, H(x, y) + .3 * k))
        add("pl", [tuple(b), tuple(b + d * L * .5 + sd), tuple(b + d * L), tuple(b + d * L * .5 - sd)], [(0, 1, 2, 3)], lm)
        if r.random() < .6:
            f = b + d * L
            add("pf", [tuple(f)] + [tuple(f + Vector((math.cos(q * 1.047) * .06 * k * (1.3 if q % 2 else .8), math.sin(q * 1.047) * .06 * k, .05 * k))) for q in range(6)], [(0, q + 1, (q + 1) % 6 + 1) for q in range(6)], mat("pf" + c, c, rough=.6, trans=.4))


def cross(x, y, rz, k=1.):
    m = mat("crossw", "#a59a84", "#c4baa2", .9, 2, .3, stretch=(1, 1, 12))
    z = H(x, y)
    for o in (box((x, y, z + .42 * k), (.09 * k, .05, .95 * k), m, .006), box((x, y, z + .6 * k), (.5 * k, .05, .09 * k), m, .006)): o.rotation_euler = (rnd.uniform(-.1, .1), rnd.uniform(-.12, .12), rz)


def dump_train(y, z, x0, n):
    ir, rd, dirt = mat("iron", "#2a2826"), mat("wag", "#7a3a24", "#94503a", .75, 3, .3, haze=HZ), rock("dirt", mat("heap", "#8a5a34", "#b07a4a", .95, 3, .5, haze=HZ), 3, .3, 5)
    for i in range(n):
        x = x0 + i * 4.4
        box((x, y, z + 1.0), (3.8, 2.2, 1.0), rd, .04)
        inst(dirt, (x, y, z + 1.5), i, (1.7, 1.0, .7))
        for k in (-1.2, 1.2):
            for q in (-.9, .9): cyl((x + k, y + q - .08, z + .4), .34, .16, ir, (R(-90), 0, 0), 16)
    x = x0 - 5.2  # locomotive
    lathe([(0, 0), (.85, 0), (.85, 3.6), (0, 3.6)], ir, (x - 2.2, y, z + 1.6), 28, (0, R(90), 0))
    box((x + 2.2, y, z + 1.9), (1.9, 2.2, 2.6), ir, .05); box((x + 2.2, y, z + 3.3), (2.3, 2.5, .15), rd, .03)
    cyl((x - 1.7, y, z + 2.2), .26, 1.5, ir); lathe([(.26, 0), (.45, .35), (.4, .4)], ir, (x - 1.7, y, z + 3.6), 24)
    lathe([(.4, 0), (.4, .3), (.2, .5), (0, .52)], mat("brass", "#c8962c", rough=.25, metal=1.), (x, y, z + 2.35), 24)
    for k in range(4):
        for q in (-.95, .95): cyl((x - 1.6 + k * 1.15, y + q - .08, z + .55), .5, .16, rd, (R(-90), 0, 0), 20)


def vat(x, y):
    """big open rain tank, large enough for the camera to dive into"""
    st = mat("stave", "#6a4a2c")
    sx, sz = 2.2, 1.35
    prof = [(0, 0), (.3, 0), (.34, .3), (.36, .5), (.34, .7), (.32, 1.0), (.295, 1.0), (.32, .7), (.34, .5), (.32, .3), (.28, .04), (0, .04)]
    o = lathe(prof, st, (x, y, 0), 64); o.scale = (sx, sx, sz)
    for z in (.1, .42, .74, .93): h = lathe([(.352 - abs(z - .5) * .05, z), (.352 - abs(z - .5) * .05, z + .045)], mat("hoop", "#3a3330"), (x, y, 0), 64); h.scale = (sx, sx, sz)
    s = N("vatwater")  # from above: dark water; from below: glowing rippled green ceiling
    oc = s.n("TexCoord").outputs["Object"]
    rip = s.n("TexNoise", Vector=oc, Scale=9., Detail=2., Distortion=2.2).outputs[0]
    up = s.n("BsdfPrincipled", Base_Color=col("#20302a"), Roughness=.03, Normal=s.n("Bump", Strength=.08, Distance=.02, Height=rip).outputs[0]).outputs[0]
    dn = s.n("Emission", Color=ramp(s, rip, [(.35, "#2f8f86"), (.5, "#7fd8c0"), (.64, "#b8f0d8")]), Strength=1.2).outputs[0]
    s.end(s.mix(s.n("NewGeometry").outputs["Backfacing"], up, dn))
    disc("vw", x, y, .9 * sz, .312 * sx, s.m)


def ship():
    """white-and-black steamer for the 1914 opening, bow toward -x"""
    hull, red, wh, buff, dk = mat("shull", "#1e2430", "#262d3a", .4, 1, haze=HZ), mat("sred", "#a03226", "#b0402e", .6, haze=HZ), mat("swh", "#eee6d4", "#e0d6c0", .5, 1, haze=HZ), mat("sbuff", "#d8962e", "#c88424", .5, haze=HZ), mat("sdk", "#9a7848", "#b08c5a", .7, haze=HZ)
    out, n = [], 40
    def lay(z0, z1, w0, w1, m):
        v, f = [], []
        for i in range(n + 1):
            t = i / n
            k = min(1, (math.sin(min(1, t / .28) * math.pi / 2)) ** .8) * (1 if t < .85 else 1 - .35 * ((t - .85) / .15) ** 2)
            sh = 1.6 * max(0, .3 - t) / .3 + .6 * max(0, t - .8) / .2 if z1 > 2 else 0
            v += [(44 * t - (1.4 * (1 - t) if z1 > 2 else 0), -w1 * k - .02, z1 + sh), (44 * t, -w0 * k - .02, z0), (44 * t, w0 * k + .02, z0), (44 * t - (1.4 * (1 - t) if z1 > 2 else 0), w1 * k + .02, z1 + sh)]
        for i in range(n):
            for q in range(4): f.append((4 * i + q, 4 * i + (q + 1) % 4, 4 * i + 4 + (q + 1) % 4, 4 * i + 4 + q))
        f += [(0, 1, 2, 3), (4 * n + 3, 4 * n + 2, 4 * n + 1, 4 * n)]
        out.append(add("hull", v, f, m))
    lay(-1, 1.0, 3.2, 3.6, red); lay(1.0, 4.6, 3.6, 4.0, hull); lay(4.6, 4.95, 4.02, 4.04, wh)
    for x, z, sx, sy in ((22, 6.2, 20, 6.4), (21, 8.4, 15, 5.4), (16, 10.4, 5, 5.0)):
        out.append(box((x, 0, z), (sx, sy, 2.1), wh, .08)); out.append(box((x, 0, z + 1.1), (sx + 1, sy + .8, .14), sdk := dk, .02))
        for i in range(int(sx / 1.1)):
            for q in (-1, 1): out.append(box((x - sx / 2 + .8 + i * 1.1, q * (sy / 2 + .01), z + .2), (.5, .05, .6), mat("swin", "#22364a", rough=.1), 0))
    for x in (23,):
        out.append(cyl((x, 0, 9.4), 1.15, 5.6, buff, (0, R(4), 0), 32)); out.append(cyl((x + .39, 0, 14.2), 1.2, 1.0, hull, (0, R(4), 0), 32))
    for x in (7, 37):
        out.append(cyl((x, 0, 4.6), .16, 13, buff))
        for q in (-1, 1): out.append(box((x + q * 2, 0, 9), (.1, .1, 7), buff, 0, (0, q * R(38), 0)))
    cs = ["#d2402f", "#f0c030", "#2f86c8", "#f4ecd8", "#3fa05a"]
    for i in range(44):  # dressed overall with signal flags
        t = (i + .5) / 44
        x = -1 + 46 * t
        z = 6 + 11.4 * min(1, t / .17, (1 - t) / .17) - 1.8 * max(0, math.sin((t - .17) / .66 * math.pi)) * (.17 < t < .83)
        out.append(add("sf", [(x, 0, z), (x + .75, 0, z), (x + .75, .1, z - .7), (x, .1, z - .7)], [(0, 1, 2, 3)], mat("bt%d" % (i % 5), cs[i % 5], rough=.8, trans=.3)))
    sm_ = rock("puff", mat("smoke", "#6a6a6c", "#9a9a9a", 1., 2, .4), 3, .5, 3)
    for i in range(11): out.append(inst(sm_, (24 + i * 1.7, i * .25, 16 + i * 1.0), i, .7 + i * .24))
    piv = bpy.data.objects.new("ship", None); S.collection.objects.link(piv)
    for o in out: o.parent = piv
    return piv, out


LATE, EARLY = [], []  # shown only after / before the canal opens
def dress(gr, st, pal, ban):
    bush = [tree("bush%d" % i, mat("jbark", "#4a3a2a"), leafmat("bush%d" % i, ["#24561c", "#33701f", "#4a7a22"][i], ["#5f9a30", "#86b03a", "#a4bc4a"][i], HZ), 2.6, 200 + i, 5200, .17) for i in range(3)]
    fl = [rock("hib%d" % i, mat("hib%d" % i, c, rough=.6, trans=.3), 1, .5, i) for i, c in enumerate(("#e0403a", "#f08ab0", "#f2c030"))]
    def wall(pts, n, jit, k=(.8, 1.5)):
        for _ in range(n):
            i = rnd.randrange(len(pts) - 1); t = rnd.random()
            x, y = (pts[i][q] + (pts[i + 1][q] - pts[i][q]) * t + rnd.uniform(-jit, jit) for q in (0, 1))
            inst(rnd.choice(bush), (x, y, H(x, y) - .5), rnd.random() * 6.3, rnd.uniform(*k))
            if rnd.random() < .5: inst(rnd.choice(ban), (x + rnd.uniform(-1, 1), y + rnd.uniform(-1, 1), H(x, y)), rnd.random() * 6.3, rnd.uniform(.9, 1.6))
            for _ in range(3): inst(rnd.choice(fl), (x + rnd.uniform(-1, 1), y + rnd.uniform(-1, 1), H(x, y) + rnd.uniform(.7, 1.8)), rnd.random() * 6, rnd.uniform(.05, .1))
    wall([(-9.6, 26), (-9.6, -7)], 60, .9); wall([(9.8, 26), (9.8, -8)], 60, .9)           # behind the huts
    wall([(-9, -7), (-15, -9), (-15.5, -19), (-6, -21), (7, -21), (9, -14), (9.5, -8)], 130, 1.0)  # round the French dig and swamp
    wall([(-58, 97), (58, 97)], 130, 2.2, (1.2, 2.4)); wall([(-26, 30), (-13, 27)], 16, 1.5); wall([(13, 27), (30, 30)], 16, 1.5)
    # camp life
    for a, b in (((-3.3, 4.6, 3.9), (3.4, 4.6, 3.9)), ((-3.3, 12.2, 3.9), (3.4, 12.0, 3.9)), ((-3.3, 19.4, 3.9), (3.4, 18.2, 3.7)), ((1.2, 33.4, 3.4), (9.4, 33.2, 3.4))): bunting(a, b)
    for x in (1.2, 9.4): cyl((x, 33.3, 0), .05, 3.5, mat("fpole", "#8a7a60"))
    laundry((-3.3, 4.7, 1.9), (-5.8, 4.9, 1.9)); laundry((3.6, 8.3, 1.9), (6.4, 8.3, 1.9)); laundry((-3.2, 13.0, 1.9), (-5.8, 13.0, 1.9)); laundry((4.0, -.6, 1.9), (7.4, -1.2, 1.9))
    for x, y, k in ((-3.1, 4.9, .6), (-2.8, 5.6, .45), (3.1, 8.0, .6), (2.9, 8.8, .5), (-2.9, 12.6, .6), (3.0, -.9, .65), (3.6, -1.6, .5), (3.2, 16.6, .6), (-3.0, 20.8, .7), (-3.8, 21.4, .6), (8.6, 30.6, .7), (9.3, 31.3, .55), (.4, 30.2, .6), (-.6, 31.0, .7), (-.3, 30.6, .45), (4.6, -10.6, .6), (5.3, -11.2, .5)): crate(x, y, k, rnd.random())
    crate(3.1, 8.0, .42, .4, H(3.1, 8.0) + .6); crate(-.6, 31, .45, .5, H(-.6, 31) + .7)
    for x, y, rz in ((-7.6, 25.2, .5), (-4.4, 26.6, -.2), (8.6, 22.5, .3), (10.8, 26.4, -.5), (-11.5, 28.4, .2), (4.6, -6.6, 1.2)): tent(x, y, rz)
    for x, y, c in ((-2.9, -.9, "#2f86c8"), (3.2, 9.0, "#d2402f"), (-2.9, 15.9, "#f0c030"), (1.4, 33.2, "#d2402f"), (9.4, 32.8, "#2f86c8"), (-1.5, 33.0, "#f0c030"), (-5, 33, "#3fa05a"), (12.5, 33, "#f0c030")): flag(x, y, 4.4, c)
    for i, (x, y, c) in enumerate(((3.05, 2.45, "#e0403a"), (2.75, 2.95, "#f2c030"), (3.2, 3.2, "#f08ab0"), (-3.1, 3.4, "#f08ab0"), (-3.05, 8.6, "#e0403a"), (3.15, 10.9, "#f2c030"), (3.2, 13.4, "#e0403a"))): flowerpot(x, y, 1.45 if i < 3 else 1.1, c)
    vat(2.55, 4.5)
    lan = emis("lantern", "#ffc46a", 14)
    for x, ys in ((-3.42, (-1.9, 3.9, 6.2, 11.9, 14.2, 19.9)), (3.42, (1.1, 6.9, 9.6, 15.4))):
        for y in ys: lathe([(0, 0), (.06, .02), (.07, .1), (.05, .18), (0, .2)], lan, (x, y, 2.9), 16); cyl((x, y, 3.08), .08, .03, mat("hoop", "#3a3330"))
    pw = mat("tpole", "#5a4632", "#6e583e", .9, 2, .3)
    for y in (-7, 2.4, 11.2, 21.5, 30):  # telegraph line
        cyl((-2.75, y, 0), .07, 6.4, pw, seg=12); box((-2.75, y, 5.9), (1.3, .08, .1), pw, .01)
        for q in (-.5, 0, .5): box((-2.75 + q, y + 4.6, 5.98), (.015, 9.2, .015), mat("hoop", "#3a3330"), 0)
    # ground clutter so the mud is never bare
    lf = [hide(add("leaf%d" % i, [(0, 0, 0), (.07, .05, .02), (.2, 0, .01), (.07, -.05, .02)], [(0, 1, 2, 3)], mat("dl%d" % i, c, rough=.7))) for i, c in enumerate(("#8a6a24", "#5f7a2a", "#a8742c", "#6a4a24"))]
    clear = lambda x, y: any(math.hypot(x - px, y - py) < r_ + .05 for px, py, r_ in PUD)
    for _ in range(3200):
        x, y = rnd.uniform(-13, 12), rnd.uniform(-20, 33.8)
        if not clear(x, y): inst(rnd.choice(lf), (x, y, H(x, y) + .012), rnd.random() * 6.3, rnd.uniform(.4, 1.1))
    for _ in range(1500):
        x, y = rnd.uniform(-14, 8), rnd.uniform(-20.5, -5)
        if clear(x, y) or rnd.random() < (.55 if -3 < x < 4 else 0): continue
        inst(rnd.choice(gr), (x, y, H(x, y) - .01), rnd.random() * 6.3, rnd.uniform(.5, 1.4))
    for _ in range(260):
        x, y = rnd.uniform(-12, 8), rnd.uniform(-20, -5)
        if not clear(x, y): inst(rnd.choice(st), (x, y, H(x, y)), rnd.random() * 6, .03 + rnd.random() ** 2 * .16)
    # the abandoned French dig: rusted excavator swallowed by plants, tracks, crosses
    MC = E.MC  # swap in rusted versions of the shovel materials
    keep = {k: MC.pop(k) for k in ("iron", "cab", "rust2") if k in MC}
    MC["iron"] = mat("iron_f", "#5a2f1c", "#84472a", .9, 3, .6); MC["cab"] = mat("cab_f", "#6a3a22", "#96583a", .9, 2, .6); MC["rust2"] = mat("rust_f", "#4a2a1a", "#7a4226", .95, 4, .6)
    steam_shovel(1.4, -17.2, H(1.4, -17.2) - .25, R(62))
    MC.update(keep)
    for x, y, k in ((-.6, -16.0, 1.2), (2.8, -15.6, 1.), (3.9, -18.0, 1.4), (-1.8, -18.4, 1.5), (.9, -18.9, 1.6)): inst(rnd.choice(ban), (x, y, H(x, y)), rnd.random() * 6, k)
    inst(bush[1], (1.0, -17.6, 1.9), 1., .55); inst(bush[2], (2.4, -16.9, 2.4), 2., .4)
    for i in range(15): x, y = -5.2 + (i % 5) * .95 + rnd.uniform(-.12, .12), -14.3 - (i // 5) * 1.15 + rnd.uniform(-.15, .15); cross(x, y, rnd.uniform(-.2, .2), rnd.uniform(.85, 1.1))
    barrel(4.4, -12.4, 0., False); barrel(5.1, -12.9, 0., False)
    # swamp: reeds, lily pads, dead trunks, green mist
    sw = N("swampw"); oc = sw.n("TexCoord").outputs["Object"]
    sw.end(sw.n("BsdfPrincipled", Roughness=.06, Base_Color=ramp(sw, sw.n("TexNoise", Vector=oc, Scale=2.2, Detail=6.).outputs[0], [(.4, "#1c2a14"), (.55, "#4a6a24"), (.7, "#7a9a34")])).outputs[0])
    disc("swamp", -7.4, -15.8, -.04, 2.65, sw.m, 1, .8)
    rd = tuft("reed19", leafmat("reed19", "#4a7a2a", "#a8b84a"), 26, 1.7, .3, .014, 5)
    for i in range(34):
        a = i / 34 * 6.28
        if not .9 < a < 2.2: inst(rd, (-7.4 + math.cos(a) * rnd.uniform(2.0, 2.9), -15.8 + math.sin(a) * rnd.uniform(1.6, 2.3), -.1), a, rnd.uniform(.7, 1.1))
    pad = mat("pad", "#3f7a30", "#64a040", .5, 3)
    for i in range(26): disc("pad", -7.4 + rnd.uniform(-1.8, 1.8), -15.8 + rnd.uniform(-1.3, 1.3), -.03 + i * .0012, rnd.uniform(.1, .24), pad)
    ms = N("mist"); u = ms.n("TexCoord").outputs["UV"]; ow = ms.n("NewGeometry").outputs["Position"]
    ds = ms.n("VectorMath", "DISTANCE", i0=u, i1=(.5, .5, 0)).outputs["Value"]
    al = ms.n("Math", "MULTIPLY", i0=ms.n("MapRange", Value=ds, From_Min=.1, From_Max=.5, To_Min=.5, To_Max=0.).outputs[0], i1=ms.n("MapRange", Value=ms.n("TexNoise", Vector=ow, Scale=1.1, Detail=4.).outputs[0], From_Min=.35, From_Max=.7).outputs[0]).outputs[0]
    ms.end(ms.mix(al, ms.n("BsdfTransparent").outputs[0], ms.n("Emission", Color=col("#a8d05a"), Strength=.7).outputs[0]))
    for x, y, z, w in ((-7.2, -16.4, .9, 5), (-8.2, -17.2, 1.4, 6), (-6.4, -15.6, .6, 3.6), (-9.4, -15.8, 1.2, 4)):
        o = add("mist", [(-w / 2, 0, -w / 4), (w / 2, 0, -w / 4), (w / 2, 0, w / 4), (-w / 2, 0, w / 4)], [(0, 1, 2, 3)], ms.m)
        uv = o.data.uv_layers.new()
        for i, q in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): uv.data[i].uv = q
        o.location, o.rotation_euler = (x, y, z), (0, 0, -.5); o.visible_shadow = False
    # the cut: spoil trains on both walls, then (late) water and the steamer
    for yy, x0, n in ((CUT_Y + 8, -34, 9), (CUT_Y + 20, -14, 8), (CUT_Y + 28, -44, 8)): rails(yy, H(0, yy)); dump_train(yy, H(0, yy), x0, n)
    cw = N("canalw"); oc = cw.n("TexCoord").outputs["Object"]
    cw.end(cw.n("BsdfPrincipled", Base_Color=col("#1f6a6a"), Roughness=.07, Normal=cw.n("Bump", Strength=.35, Distance=.15, Height=cw.n("TexNoise", Vector=oc, Scale=.9, Detail=5.).outputs[0]).outputs[0]).outputs[0])
    LATE.append(box((0, CUT_Y, -9.1), (260, 60, .1), cw.m, 0))
    piv, parts = ship(); piv.location = (-30, CUT_Y - 5, -9.4); LATE.extend(parts); LATE.append(piv)
    bd = mat("bird", "#c8402e", "#e0a030", .7)
    for i in range(16):
        x, y, z, k, rz = rnd.uniform(-16, 14), rnd.uniform(-34, 60), rnd.uniform(9, 17), rnd.uniform(.5, .9), rnd.random() * 6
        o = add("bird", [(0, -.2, 0), (0, .25, 0), (.8, .05, .3), (-.8, .05, .3), (1.3, -.2, .18), (-1.3, -.2, .18)], [(0, 2, 1), (0, 1, 3), (0, 4, 2), (0, 3, 5)], bd); o.location, o.rotation_euler, o.scale = (x, y, z), (0, 0, rz), (k,) * 3


# ================================================================ world
def build():
    E.HAZE[0] = "#8fb3a6"
    E.HAZE[1] = .75
    WATER[0], WATER[1] = oil_water(), oil_water("plainwater", False)
    g = grid(-110, 110, -70, 160, 360, 400, H, ground_mat())
    for i, (px, py, r) in enumerate(PUD): disc("pud%d" % i, px, py, -.045, r + .05, WATER[0], 1, .8)
    # muddy water in the bottom of the cut
    s = N("cutwater"); s.end(s.n("BsdfPrincipled", Base_Color=col("#6a4a2a"), Roughness=.08).outputs[0])
    box((0, CUT_Y, -23.0), (200, 6, .1), s.m, 0)
    # camp
    for y in (1.0, 9.0, 17.0): hut(-5.6, y, 1)
    for y in (4.0, 12.5): hut(5.6, y, -1)
    for bx, by in ((2.4, 1.4), (-3.0, 7.0), (3.0, 10.2), (-3.0, 15.0)): barrel(bx, by)
    # duckboard planks across the mud
    pk = mat("duck", "#6a5034", "#8a6a44", .8, 1, .3, stretch=(1, 20, 1))
    for i in range(4, 10): box((-2.2 + .02 * rnd.random(), -2.0 + i * .34, .03), (1.0, .26, .05), pk, .01, (0, 0, rnd.uniform(-.05, .05)))
    # oil cans and a pile of them by the first hut
    can = mat("can", "#b8462a", "#8a3420", .55, 3, .2)
    for cx, cy in ((-3.2, -.2), (-3.5, .1), (-3.0, .3), (-3.4, -.5)): lathe([(0, 0), (.13, 0), (.13, .3), (.05, .36), (0, .36)], can, (cx, cy, .9 if cx < -3.3 else 0), 24)
    # rails and steam shovels down in the cut
    for lv, sx in ((1, -9), (3, -26), (5, -8)):
        yy = CUT_Y - 30 + 4 * lv + 2
        z = H(0, yy)
        rails(yy, z)
        steam_shovel(sx, yy, z, R(90 if lv % 2 else -90))
    # vegetation
    bark = mat("pbark", "#6a5a44", "#8f7a5a", .9, 3, .5, bscale=30, stretch=(1, 1, 14), haze=HZ)
    pal = [palm("palm%d" % i, bark, leafmat("palm%d" % i, ["#2f5a1e", "#3a6a22", "#4a7a2a"][i], ["#7a9a38", "#8fae44", "#a6b84e"][i], HZ), 8 + i * 1.5, 40 + i, .25 + .15 * i) for i in range(3)]
    br = [tree("jt%d" % i, mat("jbark", "#4a3a2a", "#6a5a44", .9, 6, .6, haze=HZ), leafmat("jt%d" % i, ["#1f4a1a", "#2a5a1e", "#355f22"][i], ["#4f7a2a", "#6a8a30", "#5a8a3a"][i], HZ), 10 + i * 2, 70 + i, 16000, .2) for i in range(3)]
    ban = [banana("ban%d" % i, leafmat("ban%d" % i, "#3f7a2a", "#9ac24a"), 90 + i) for i in range(2)]
    gr = [tuft("g%d" % i, leafmat("gr%d" % i, "#3f6420", "#93a848"), 60, .45, .2, .008, i) for i in range(3)]
    forest(3, 1500, H, br, (-100, 100), (-64, 155), jungle_skip)
    forest(5, 800, H, pal, (-90, 90), (-60, 150), jungle_skip)
    for _ in range(90):  # palms and bananas along the camp edges
        x, y = rnd.choice((-1, 1)) * rnd.uniform(8.2, 13), rnd.uniform(-10, 19)
        inst(rnd.choice(pal), (x, y, H(x, y) - .1), rnd.random() * 6.3, .7 + rnd.random() * .5)
    for _ in range(140):
        x, y = rnd.choice((-1, 1)) * rnd.uniform(7.6, 11), rnd.uniform(-10, 19)
        inst(rnd.choice(ban), (x, y, H(x, y)), rnd.random() * 6.3, .8 + rnd.random() * .6)
    for _ in range(2600):  # weeds in the mud, mostly at the street edges
        x, y = rnd.uniform(-8.5, 8.5), rnd.uniform(-12, 27)
        if abs(x) < 2.6 and rnd.random() < .85: continue
        if -.9 < x < 2.4 and -6 < y < 1.2: continue  # keep the hero puddle clear
        if any(math.hypot(x - px, y - py) < r + .1 for px, py, r in PUD): continue
        inst(rnd.choice(gr), (x, y, H(x, y) - .01), rnd.random() * 6.3, .5 + rnd.random() * .8)
    st = [rock("st%d" % i, mat("stn", "#5a4a3a", "#8a7a66", .85, 3), 2, .3, i) for i in range(3)]
    for _ in range(500):
        x, y = rnd.uniform(-4, 4), rnd.uniform(-6, 20)
        inst(rnd.choice(st), (x, y, H(x, y)), rnd.random() * 6, .03 + rnd.random() ** 2 * .1)
    for _ in range(420):  # weeds and stones on the rim of the cut
        x, y = rnd.uniform(-14, 14), rnd.uniform(26, 33.8)
        if 2 < x < 7.2 and y > 29.5: continue
        if rnd.random() < .6: inst(rnd.choice(gr), (x, y, H(x, y) - .01), rnd.random() * 6.3, .4 + rnd.random() * .6)
        else: inst(rnd.choice(st), (x, y, H(x, y)), rnd.random() * 6, .04 + rnd.random() ** 2 * .16)
    dress(gr, st, pal, ban)
    world(sky=("#8fc4e0", "#2c78c8", "#f3f6f4"), k=1.1)
    sun(168, 50, 5.0, "#ffe6c0", 1.0)


# ================================================================ shots (points along the one-take path)
def puddle():
    camera((1.25, -4.0, .8), (.78, 1, 1.05), 30, (.4, .2, .9), 1.8)
    area((3.5, -4.5, 3), (.6, .5, .9), 3, 130, "#fff0d6")  # soft fill from the camera side, like EP18's set lights
    E.EM[0] = .85
    sprite("gor_pour", (.0, .25, 0), .92)
    sprite("boss_mock", (1.8, 3.9, H(1.8, 3.9)), .92)
    sprite("work_stare", (.72, 5.2, H(.72, 5.2)), .85)


def cut():
    camera((9.5, 28.6, 4.0), (-13, 48, -4.5), 26, (4.6, 32.6, 1), 6)
    E.EM[0] = .9
    sprite("gor_proud", (5.4, 32.9, H(5.4, 32.9)), 1.05)
    sprite("work_stare", (3.3, 31.6, H(3.3, 31.6)), 1.0)


def barrel_():
    camera((3.4, .4, 1.3), (2.3, 1.5, 1.17), 36, (2.45, 1.3, 1.1), 1.6)
    area((3.8, -.4, 2.6), (2.4, 1.4, 1), 1.2, 45, "#fff0d6")
    E.EM[0] = .85
    sprite("mosq", (2.45, 1.3, 1.1), .2, 0., True)
    sprite("gor_look", (-.1, 3.0, H(-.1, 3.0)), .92)


def porch():
    camera((-.2, -2.2, 1.1), (-2.55, 1.6, 1.6), 30, (-2.9, 1.4, 1.6), 2.2)
    area((-.2, -1.6, 3.2), (-3, 1.6, 1.8), 2, 150, "#fff0d6")
    E.EM[0] = .85
    sprite("boss_shout", (-2.95, 1.0, .97), .8)
    sprite("gor_pour", (-1.75, .8, H(-1.75, .8)), .8)


if __name__ == "__main__":
    t0 = time.time()
    build()
    print("BUILT", round(time.time() - t0), "s")
    {"puddle": puddle, "cut": cut, "barrel": barrel_, "porch": porch}[SC]()
    E.setup_render(E.SMP, E.PCT, SC)
    S.view_settings.exposure = {"puddle": .3, "cut": .3, "barrel": .45, "porch": .45}[SC]
    t = time.time()
    bpy.ops.render.render(write_still=True)
    print("DONE", SC, round(time.time() - t), "s", S.cycles.device)
