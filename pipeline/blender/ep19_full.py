"""EP19 full video: ONE continuous 38.3 s take at 30 fps (1150 frames) through the whole Panama world, with motion blur.
blender -b --factory-startup --python pipeline/blender/ep19_full.py -- full <seq dir> <out dir> <pct> <samples> <start> <end> <step> <mblur 0|1>
Finished frames are skipped (resumable). Times below are seconds of episodes/19-oil-on-the-puddles/voice/tight.wav."""
import bpy, json, math, os, random, sys, time
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ep19 as P
import ep18 as E
from ep19 import S, H, area, camera, add, mat, disc, sm
A = sys.argv[sys.argv.index("--") + 1:]
SEQ, OUT, F0, F1, ST, MB = A[1], A[2], int(A[5]), int(A[6]), int(A[7]), int(A[8])
RANGE = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "video", "src", "ep19", "acts19.json")))
SWAP = 31.6  # canal fills while the camera cannot see into the cut
#  t,  camera,                look at,               focus (default: look at)
PATH = [
    (0.0, (1.0, .26, .6), (1.0, .44, 0)),                                # rainbow oil fills the frame
    (0.6, (1.25, -1.9, .5), (.55, .5, .75), (0, .25, .9)),
    (1.7, (1.15, -3.1, .95), (.45, .6, 1.05), (0, .25, 1)),                # Gorgas pours
    (2.9, (-1.5, -2.5, 1.5), (.35, 1.2, 1.0), (0, .25, 1)),                # swing round him
    (3.9, (-1.0, 1.75, 1.35), (1.25, 4.3, 1.1)),                           # the laughing boss
    (4.5, (-.9, .9, 1.5), (-.3, 4.4, 1.1), (-2, 4.6, 1)),
    (5.0, (-1.2, -1.8, 2.5), (-6, -3.5, 1.2), (-5, -4, 1)),                # whip over the huts to the south
    (5.6, (.2, -6.2, 2.6), (.8, -13, 1.1)),
    (6.7, (1.5, -10.3, 1.2), (.5, -13.0, 1.1)),                            # French digger
    (7.8, (.2, -11.0, .75), (1.6, -15.6, 1.7), (.5, -13, 1)),              # low under the rusted excavator
    (8.7, (-1.6, -11.7, 1.6), (-3.0, -15.2, .7)),                          # the crosses
    (10.2, (-3.6, -12.6, .75), (-3.7, -15.8, .75)),
    (11.0, (-4.9, -12.1, 1.5), (-6.4, -14.6, 1.15)),                       # swamp expert
    (12.4, (-6.6, -12.3, 1.0), (-6.5, -14.4, 1.2)),
    (13.0, (-5.5, -11.5, 1.6), (-2.2, -13.2, 1.2), (-2, -14, 1)),
    (13.6, (-3.9, -10.4, 1.6), (-1.6, -7.6, 1.2), (-1.5, -7.2, 1.2)),      # Gorgas and his magnifier
    (15.0, (-.5, -9.0, 1.35), (-1.4, -7.2, 1.3)),
    (16.0, (-.5, -8.6, 1.4), (-1.0, -7.2, 1.38), (-.7, -7.75, 1.4)),
    (16.6, (-.42, -8.45, 1.4), (-1.0, -7.1, 1.38), (-.7, -7.75, 1.4)),                         # MOSQUITOES!
    (17.05, (-.2, -5.6, 1.5), (-1.2, -2.6, .6)),
    (17.7, (-1.2, -3.6, .55), (-1.75, -1.6, .12)),                         # still water
    (18.7, (-1.1, -2.4, .4), (-1.75, -1.5, .14)),
    (19.5, (1.35, .25, 1.5), (2.4, 1.4, 1.1)),                             # rain barrel
    (20.0, (1.45, .9, 1.45), (2.45, 1.5, 1.05)),
    (20.7, (1.9, 1.9, 1.05), (3.0, 2.85, .6)),                             # flower pots
    (21.15, (1.75, 3.0, 2.2), (2.5, 4.4, 1.2)),
    (21.5, (2.35, 4.1, 1.55), (2.6, 4.6, 1.1)),                            # dive into the tank
    (21.75, (2.42, 4.12, .95), (2.65, 4.7, .9)),
    (22.5, (2.35, 4.08, .8), (2.63, 4.77, .95)),
    (23.5, (2.2, 4.32, .78), (2.7, 4.7, .96)),
    (23.85, (2.3, 4.4, 1.5), (1.6, 5.6, 1.5)),
    (24.4, (1.3, 8.0, 2.7), (-.2, 6.6, 1.2)),                              # the oil crews march
    (25.4, (.5, 11.0, 1.25), (-.15, 7.9, 1.1)),
    (26.2, (.2, 12.7, .75), (-.35, 10.2, .55), (-.4, 10.6, .4)),
    (27.4, (-1.0, 12.2, .5), (-.4, 10.6, .34)),                            # film spreads, mosquito drops
    (28.5, (-.2, 12.1, .55), (-.35, 10.5, .3)),
    (29.1, (.9, 12.9, 1.25), (3.3, 12.0, 1.75)),                           # Washington shouts
    (30.4, (1.2, 11.2, 1.35), (3.3, 12.0, 1.85)),
    (31.0, (1.2, 13.6, 4.4), (2.8, 22, 2.4)),                              # over the rooftops
    (31.9, (2.6, 24.2, 3.2), (4.6, 32, 1.3)),
    (33.1, (6.4, 27.4, 1.7), (4.7, 32, 1.2)),                              # party
    (33.9, (5.2, 30.6, 5.2), (-6, 57, -3), (-10, 59, 0)),                  # the canal, open
    (35.3, (8.2, 33.6, 4.2), (-15, 59, -1), (-15, 59, 0)),
    (36.1, (7.4, 28.4, 1.8), (4.9, 32.1, 1.2)),                            # Gorgas toasts
    (37.1, (6.5, 28.8, 1.35), (5.2, 31.8, 1.05)),
    (37.7, (6.15, 30.2, 1.0), (6.1, 31.2, .1)),
    (38.3, (6.1, 31.14, .6), (6.1, 31.32, 0)),                             # back into the oil: loops to frame 0
]
PATH = [(q[0], Vector(q[1]), Vector(q[2]), Vector(q[3] if len(q) > 3 else q[2])) for q in PATH]


def at(t, k):
    n = len(PATH)
    i = max([q for q in range(n - 1) if PATH[q][0] <= t] or [0])
    h, d = PATH[i + 1][0] - PATH[i][0], lambda q: PATH[q + 1][0] - PATH[q][0]

    def tan(q):
        if q in (0, n - 1): return Vector((0, 0, 0))
        a, b = (PATH[q][k] - PATH[q - 1][k]) / d(q - 1), (PATH[q + 1][k] - PATH[q][k]) / d(q)
        return Vector([2 * x * y / (x + y) if x * y > 0 else 0. for x, y in zip(a, b)])
    u = min(1, (t - PATH[i][0]) / h)
    return PATH[i][k] * (2 * u ** 3 - 3 * u * u + 1) + tan(i) * h * (u ** 3 - 2 * u * u + u) + PATH[i + 1][k] * (3 * u * u - 2 * u ** 3) + tan(i + 1) * h * (u ** 3 - u * u)


P.build()
camera(PATH[0][1], PATH[0][2], 28, PATH[0][3], 2.8)
cam = S.camera
last = None
for f in range(-1, 1152):
    t = max(0, min(38.3, f / 30))
    pos, d = at(t, 1), (at(t, 2) - at(t, 1)).normalized()
    cam.location, q = pos, d.to_track_quat("-Z", "Y").to_euler("XYZ", last) if last else d.to_track_quat("-Z", "Y").to_euler()
    cam.rotation_euler = last = q
    cam.data.dof.focus_distance = max(.12, (at(t, 3) - pos).dot(d))
    cam.keyframe_insert("location", frame=f); cam.keyframe_insert("rotation_euler", frame=f); cam.data.dof.keyframe_insert("focus_distance", frame=f)
cam.data.clip_start = .03
for p, t, s, k in (((3.5, -4.5, 3), (.6, .5, .9), 3, 130), ((.2, .6, 3.4), (2, 3.2, 1), 1.5, 90), ((3.5, -8.5, 5), (.8, -15.5, 1), 4, 620), ((-4, -9.5, 5), (-5, -16, .8), 4, 560), ((0, -10.5, 3.4), (-1.5, -7, 1.2), 2, 90),
                   ((.5, 14.5, 3.6), (-.2, 9, .8), 3, 170), ((.6, 12.6, 3.2), (3.4, 12, 1.7), 1.5, 90), ((7.5, 27, 4), (4.8, 32, 1), 3, 150)): area(p, t, s, k, "#fff0d6"); S.collection.objects[-1].visible_glossy = False
l = bpy.data.lights.new("vat", "POINT"); l.energy, l.color, l.shadow_soft_size = 5, (.55, 1, .8), .12
vl = P.S.collection.objects; o = bpy.data.objects.new("vat", l); vl.link(o); o.location = (2.3, 4.2, 1.1)
E.EM[0] = .85
E.SPR = SEQ
G = lambda x, y: (x, y, H(x, y))
march = lambda x, y: lambda t: G(x, y + 1.25 * (min(t, 25.95) - 25.95))


def fly1(t):  # mosquito: lens buzz -> still water -> rain barrel -> flower pot
    K = [(15.0, (-3.2, -5.2, 2.2)), (15.8, (-1.3, -6.4, 1.5)), (16.05, (-.72, -7.78, 1.4)), (16.75, (-.6, -7.7, 1.42)), (17.4, (-1.6, -2.4, .6)), (17.8, (-1.75, -1.6, .13)), (18.9, (-1.75, -1.6, .13)), (19.35, (2.4, 1.4, 1.1)), (20.1, (2.4, 1.4, 1.1)), (20.55, (3.02, 2.6, .98)), (21.2, (3.02, 2.6, .98)), (21.8, (2.4, 4.6, 2.4))]
    i = max([q for q in range(len(K) - 1) if K[q][0] <= t] or [0])
    u = sm((t - K[i][0]) / (K[i + 1][0] - K[i][0]))
    a, b = Vector(K[i][1]), Vector(K[i + 1][1])
    moving = (b - a).length > .02
    return a.lerp(b, u) + Vector((.03 * math.sin(t * 31), .03 * math.cos(t * 27), .04 * math.sin(t * 23) + (.5 * math.sin(u * math.pi) if moving and t > 16.8 else 0))) * (1 if moving or t < 16.8 else 0)


def fly5(t):  # hovers over the oiled puddle, chokes, drops flat on its back
    u = max(0, min(1, (t - 27.95) / .3))
    return Vector((-.4 + .05 * math.sin(t * 9), 10.6 + .04 * math.cos(t * 11), .5 + .05 * math.sin(t * 13))) * (1 - u) + Vector((-.4, 10.6, .0)) * u if u else Vector((-.4 + .12 * math.sin(t * 6), 10.6 + .05 * math.cos(t * 11), .5 + .06 * math.sin(t * 13)))


V = 1.205
ACT = [("g1", .92, lambda t: G(0, .25)), ("b1", .92, lambda t: G(1.8, 4.0)), ("w1", .85, lambda t: G(.72, 5.3)), ("n1", .88, lambda t: G(-1.9, 4.75)),
       ("f1", .92, lambda t: G(.5, -13.1)), ("f2", .88, lambda t: G(2.7, -14.2)), ("x1", .9, lambda t: G(-6.5, -14.1)), ("g2", .92, lambda t: G(-1.55, -7.2)),
       ("c0", .92, march(-.2, 9.1)), ("c1", .85, march(-1.1, 8.6)), ("c2", .88, march(.75, 8.5)), ("c3", .82, march(-.5, 7.5)), ("c4", .86, march(.3, 7.0)),
       ("s1", .86, lambda t: (3.36, 12.0, .97)), ("p1", .88, lambda t: G(3.5, 32.3)), ("p2", .9, lambda t: G(2.6, 31.6)), ("p3", .84, lambda t: G(4.15, 33.0)), ("p4", .88, lambda t: G(5.65, 33.0)), ("p5", .9, lambda t: G(6.7, 32.8)), ("p6", .86, lambda t: G(7.7, 32.5)),
       ("g4", .95, lambda t: G(4.95, 31.9)), ("m1", .17, fly1), ("m5", .2, fly5), ("l1", .15, lambda t: (2.55, 4.83, V)), ("l2", .13, lambda t: (2.72, 4.72, V)), ("l3", .12, lambda t: (2.8, 4.68, V))]
OBJ = []
for nm, s, fn in ACT:
    lo, hi = RANGE[nm]
    o = P.sprite("%s/%04d" % (nm, lo), fn(lo / 30), s, 0., nm[0] in "ml")
    if nm[0] == "l": o.data.transform(__import__("mathutils").Matrix.Translation((0, 0, -.5 * 1180 * 1.8 / 760 * s + .12 * s)))  # hang from the surface
    tx = next(n for n in o.data.materials[0].node_tree.nodes if n.type == "TEX_IMAGE")
    OBJ.append((nm, lo, hi, o, tx, fn))
# oil film spreading over the crews' puddle (index 3): plain water first, rainbow disc grows over it
bpy.data.objects["pud3"].data.materials[0] = P.WATER[1]
film = disc("film", 0, 0, 0, .96, P.WATER[0], 1, .8); film.location = (-.4, 10.5, -.041)
# banknotes thrown by the senator
rn = random.Random(4)
BILL = []
for i in range(34):
    o = add("bill", [(-.09, -.04, 0), (.09, -.04, .02), (.09, .04, 0), (-.09, .04, .02)], [(0, 1, 2, 3)], mat("bill", "#5fa85a", "#8cc884", .8, 30))
    BILL.append((o, 29.0 + rn.random() * 1.3, Vector((rn.uniform(-2.2, -.2), rn.uniform(-1.1, 1.1), rn.uniform(1.2, 2.6))), rn.random() * 6, rn.uniform(4, 9)))
# confetti at the party
cc = [mat("cf%d" % i, c, rough=.6, trans=.3) for i, c in enumerate(("#e0403a", "#f2c030", "#2f86c8", "#3fb05a", "#f08ab0"))]
CONF = []
for i in range(260):
    o = add("conf", [(-.025, -.015, 0), (.025, -.015, 0), (.025, .015, 0), (-.025, .015, 0)], [(0, 1, 2, 3)], cc[i % 5])
    CONF.append((o, Vector((rn.uniform(1.5, 9), rn.uniform(29.2, 33.6), rn.uniform(3, 9))), rn.random() * 6, rn.uniform(3, 8)))
BIRDS = [(o, o.location.copy()) for o in bpy.data.objects if o.name.startswith("bird")]
SHIP = bpy.data.objects["ship"]
CUTW = [o for o in P.LATE]
E.setup_render(E.SMP, E.PCT, "full")
R = S.render
R.use_persistent_data = False  # caching corrupts the mist after a few hundred frames
R.use_motion_blur, R.motion_blur_shutter = bool(MB), .35
R.image_settings.file_format = "JPEG"; R.image_settings.quality = 94
S.view_settings.exposure = .42
if os.environ.get("EP19_FAST"):  # CPU runners (GitHub Actions): fewer light bounces and a lighter denoiser, same look
    c = S.cycles
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.adaptive_threshold = 4, 2, 2, .06
    for k, v in (("denoiser", "OPENIMAGEDENOISE"), ("denoising_use_gpu", False), ("denoising_prefilter", "FAST"), ("denoising_quality", "BALANCED")):
        try: setattr(c, k, v)
        except Exception as e: print("fast", k, e)
t0, n = time.time(), 0
for f in range(F0, F1 + 1, ST):
    out = os.path.join(OUT, "f%04d.jpg" % f)
    if os.path.exists(out) and os.path.getsize(out): continue
    t = f / 30
    S.frame_set(f)
    cp = at(min(t, 38.3), 1)
    for nm, lo, hi, o, tx, fn in OBJ:
        o.hide_render = not lo <= f <= hi
        if o.hide_render: continue
        old = tx.image
        tx.image = bpy.data.images.load(os.path.abspath(os.path.join(SEQ, nm, "%04d.png" % f)))
        if old and old.users == 0: bpy.data.images.remove(old)
        o.location = fn(t)
        flat = max(0, min(1, (t - 27.95) / .3)) if nm == "m5" else 0
        o.rotation_euler = (0, math.pi * .93 * flat, math.atan2(cp.x - o.location.x, -(cp.y - o.location.y)))
    k = sm((t - 25.9) / 1.9); film.scale = (max(.001, k),) * 2 + (1,); film.hide_render = k <= 0 or t > 34
    for o, a, v, r, w in BILL:
        u = t - a; o.hide_render = not 0 < u < 2.6
        o.location = Vector((3.2, 12.0, 2.3)) + Vector((v.x * (1 - math.exp(-u * 1.4)), v.y * (1 - math.exp(-u * 1.4)) + .1 * math.sin(u * w), max(-2.28, v.z * u * .8 - 1.5 * u * u))); o.rotation_euler = (r + u * w, u * w * .7, r)
    for o, p, r, w in CONF:
        u = t - 31.6; o.hide_render = not 31.6 < t
        o.location = p + Vector((.15 * math.sin(u * w + r), .1 * math.cos(u * w), -((p.z + u * 1.1) % 9) + 5 - p.z + .4)); o.rotation_euler = (u * w, u * w * .6 + r, r)
    for i, (o, p) in enumerate(BIRDS): o.location = p + Vector((math.sin(t * .35 + i) * 5, math.cos(t * .3 + i) * 5, .4 * math.sin(t * 2 + i)))
    for o in P.LATE: o.hide_render = t < SWAP
    SHIP.location.x = -13 - 3.0 * (t - 33.5)
    R.filepath = out
    bpy.ops.render.render(write_still=True)
    n += 1
print("DONE", n, "frames", round(time.time() - t0), "s")
