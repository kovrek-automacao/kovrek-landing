"""MaatUp | Independent Cycles 4.5 study, composed for a 1440 x 900 frame.

blender -b --factory-startup --python-exit-code 1 -P tools/render_ribbon.py
Options after --: --cuda --width 960 --samples 6 --output review/study.png
Default output is a 2x WebP outside the landing's published assets.
"""
import argparse
import sys
from math import cos, sin, pi, radians
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument("--width", type=int, default=2880)
parser.add_argument("--samples", type=int, default=48)
parser.add_argument("--time", type=float, default=0)
parser.add_argument("--cuda", action="store_true")
parser.add_argument("--output", type=Path, default=ROOT / "review/cycles/fita-cycles.webp")
args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
args.output = args.output.resolve()
args.output.parent.mkdir(parents=True, exist_ok=True)

# Work in a separate scene. Leave any previously open scene and files intact.
scene = bpy.data.scenes.new("MaatUp Studio")
scene.render.engine = "CYCLES"
scene.render.resolution_x = args.width
scene.render.resolution_y = round(args.width * 900 / 1440)
scene.render.resolution_percentage = 100
scene.cycles.samples = args.samples
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 10
scene.cycles.diffuse_bounces = 6
scene.cycles.glossy_bounces = 5
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = .012
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
scene.view_settings.exposure = -.38
scene.world = bpy.data.worlds.new("Studio fill")
scene.world.use_nodes = True
ambient = scene.world.node_tree.nodes["Background"]
ambient.inputs["Strength"].default_value = .44
ambient.inputs["Color"].default_value = (.36, .37, .4, 1)
if args.cuda:
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "CUDA"
    prefs.refresh_devices()
    for device in prefs.devices:
        device.use = device.type == "CUDA"
    if any(d.use for d in prefs.devices):
        scene.cycles.device = "GPU"


def link(name, data):
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    return obj


camera = link("1440 x 900", bpy.data.cameras.new("Front"))
# Distances in mm. Project each centre onto the frame and let the lens
# foreshorten the physical faces and magnify the approaching final turn.
FOCAL = 2850
camera.data.type = "PERSP"
camera.data.sensor_fit = "HORIZONTAL"
camera.data.sensor_width = 36
camera.data.lens = FOCAL * 36 / 1440
camera.data.dof.use_dof = True
camera.data.dof.focus_distance = 3.13
camera.data.dof.aperture_fstop = 8
scene.camera = camera


def project(x, y, depth):
    return Vector(((x - 720) * depth / FOCAL, (450 - y) * depth / FOCAL, -depth)) * .001


def softbox(name, location, target, width, length, power, color):
    lamp = link(name, bpy.data.lights.new(name, "AREA"))
    lamp.location = location
    lamp.rotation_euler = (Vector(target) - Vector(location)).to_track_quat("-Z", "Y").to_euler()
    lamp.data.shape = "RECTANGLE"
    lamp.data.size = width
    lamp.data.size_y = length
    lamp.data.energy = power
    lamp.data.color = color


softbox("Key", (-.57, 1.29, -2.84), (0, 0, -3.14), 2.19, 1.10, 246, (1, .97, .95))
softbox("Rim", (.16, 1.12, -4.23), (0, 0, -3.14), 2.7, .29, 177, (.91, .96, 1))


# A passive white card returns a fraction of the key into the lower
# edges of the stack without raising the level of the entire world.
bounce = bpy.data.meshes.new("Reflector")
bounce.from_pydata([(-1.55, -.56, -3.85), (1.55, -.56, -3.85),
                    (1.55, -.56, -1.96), (-1.55, -.56, -1.96)], [], [(0, 3, 2, 1)])
reflector = link("White card", bounce)
reflector.visible_camera = reflector.visible_glossy = False
white = bpy.data.materials.new("Diffuse paper")
white.use_nodes = True
white.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (.57, .57, .57, 1)
bounce.materials.append(white)


def linear(hex_code):
    rgb = [int(hex_code[i:i+2], 16) / 255 for i in (1, 3, 5)]
    return [((v + .055) / 1.055) ** 2.4 for v in rgb] + [1]


def math_node(tree, op, first, second):
    node = tree.nodes.new("ShaderNodeMath")
    node.operation = op
    for socket, val in zip(node.inputs, (first, second)):
        if isinstance(val, float):
            socket.default_value = val
        else:
            tree.links.new(val, socket)
    return node.outputs[0]


def satin(hex_code, metal):
    mat = bpy.data.materials.new(hex_code)
    mat.use_nodes = True
    tree = mat.node_tree
    bsdf = tree.nodes["Principled BSDF"]
    base = linear(hex_code)
    bsdf.inputs["Base Color"].default_value = base
    bsdf.inputs["Roughness"].default_value = .31 if metal else .35
    bsdf.inputs["Metallic"].default_value = .92 if metal else 0
    bsdf.inputs["Coat Weight"].default_value = .12 if metal else .42
    bsdf.inputs["Coat Roughness"].default_value = .31 if metal else .23
    if not metal:
        bsdf.inputs["Specular IOR Level"].default_value = .55
        # Multiply only the diffuse pigment. The coat still reflects the softboxes.
        ao = tree.nodes.new("ShaderNodeAmbientOcclusion")
        ao.inputs["Distance"].default_value = .23
        ao.samples = 6
        contact = tree.nodes.new("ShaderNodeMixRGB")
        contact.blend_type = "MULTIPLY"
        contact.inputs[0].default_value = .42
        contact.inputs[1].default_value = base
        tree.links.new(ao.outputs["AO"], contact.inputs[2])
        tree.links.new(contact.outputs[0], bsdf.inputs["Base Color"])
    return mat


def cushion(name, thickness, radius, bevel):
    """Quarter-circle corners and a continuous rolled edge with tangent normals."""
    vertices, normals, faces = [], [], []
    steps = 12
    count = 4 * (steps + 1)
    for sign in (-1, 1):
        for j in range(9):
            angle = (8 - j if sign < 0 else j) * pi / 16
            r = radius - bevel * (1 - cos(angle))
            z = sign * (thickness / 2 - bevel * (1 - sin(angle)))
            start = len(vertices)
            for k, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
                for i in range(steps + 1):
                    a = (k + i / steps) * pi / 2
                    vertices.append((sx * (.5 - radius) + r * cos(a),
                                     sy * (.5 - radius) + r * sin(a), z))
                    normals.append((cos(a) * cos(angle), sin(a) * cos(angle), sign * sin(angle)))
            if start:
                for i in range(count):
                    u, v = start + i, start + (i + 1) % count
                    faces.append((u - count, v - count, v, u))
    faces.extend((tuple(reversed(range(count))), tuple(range(start, start + count))))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    for polygon in mesh.polygons:
        polygon.use_smooth = True
    mesh.normals_split_custom_set_from_vertices(normals)
    mesh.materials.append(None)
    return mesh


def instance(mesh, material, position, size, rotation):
    obj = link(mesh.name, mesh)
    obj.location = position
    obj.scale = (size * .001,) * 3
    obj.rotation_mode = "QUATERNION"
    obj.rotation_quaternion = rotation.to_quaternion()
    obj.material_slots[0].link = "OBJECT"
    obj.material_slots[0].material = material


# Cubic Bezier spine in 1440 x 900 screen space. Each knot has a height
# and camera distance, followed by their incoming/outgoing slopes in x.
# A negative entry slope lifts the first arc. Zero slope fixes both turns.
SPINE = (
    # x    y    mm    dy/dx  dz/dx
    (0,    310, 3040, -.69,  .06),
    (810,  423, 3300,  .00,  .10),
    (919,  374, 3310,  .00, -.06),
    (1180, 575, 3150,  .67, -.48),
    (1580, 677, 3040,  .11, -.12),
)


def spine_at(x):
    for a, b in zip(SPINE, SPINE[1:]):
        if x <= b[0]:
            break
    span = b[0] - a[0]
    t = (x - a[0]) / span
    u = 1 - t

    def bezier(k):
        p = a[k] + a[k+2] * span / 3
        q = b[k] - b[k+2] * span / 3
        return u**3 * a[k] + 3*u*u*t*p + 3*u*t*t*q + t**3 * b[k]

    return bezier(1), bezier(2)


# Non-uniform Catmull-Rom sampling. The pitch and the local frame are
# independent of height so tightening a fold never moves the crest.
def interpolate(knots, value):
    for j in range(1, len(knots)-2):
        if value <= knots[j+1][0]:
            break
    a, b, c, d = knots[j-1:j+3]
    span = c[0] - b[0]
    t = (value - b[0]) / span

    def channel(k):
        m = span * (c[k] - a[k]) / (c[0] - a[0])
        n = span * (d[k] - b[k]) / (d[0] - b[0])
        return b[k] + t * (m + t * (3*(c[k]-b[k]) - 2*m - n
                                    + t * (2*(b[k]-c[k]) + m + n)))

    return tuple(channel(k) for k in range(1, len(b)))


# Card index -> projected centre in pixels. Pack the trough and the neck.
SPACING = (
    (-5, -366), (-2, -204), (3, 54), (7, 245), (9, 373), (12, 538),
    (16, 664), (20, 793), (23, 919), (25, 988), (29, 1081),
    (31, 1151), (33, 1286), (34, 1389), (35, 1568), (37, 1760), (39, 1992),
)

# Projected x, physical side, twist, opening toward camera, downhill bank.
# The bank changes sign as the vertical blue plate breaks the descent.
FRAMES = (
    (-400, 214,  90, 33, -5),
    (-205, 218,  80, 32, -6),
    (  65, 221,  45, 30, -4),
    ( 285, 218,   7, 32, 18),
    ( 420, 226,   6, 33, 20),
    ( 540, 230,  29, 29, 11),
    ( 665, 224,  58, 23,  8),
    ( 755, 273,  76, 21, 14),
    ( 820, 265,  88, 20, 12),
    ( 876, 250,  82, 21,  4),
    ( 919, 288,  79, 24, -2),
    ( 988, 210,  52, 23,  8),
    (1081, 205,  18, 30, 27),
    (1160, 183,   2, 39, 33),
    (1240, 201,   1, 47, 29),
    (1295, 248,  -4, 54, 20),
    (1390, 274,  -9, 62, 14),
    (1548, 232, -20, 66,  6),
    (1770, 248, -50, 72,  0),
    (2000, 240, -79, 74, -7),
)


def sample(index):
    x, = interpolate(SPACING, index)
    return x, *spine_at(x), *interpolate(FRAMES, x)


plate = cushion("Porcelain", .049, .065, .0156)
peach, rose, lilac, blue = [satin(c, False) for c in ("#af6051", "#a55a6d", "#8b6ca0", "#587ca1")]
for i in range(-2, 36):
    x, y, depth, size, twist, opening, bank = sample(i + args.time % 1)
    position = project(x, y, depth)
    # Apply the twist in the plane of the plate before turning the face
    # toward the lens and banking the stack along the path.
    front = -position.normalized()
    across = Vector((0, 1, 0)).cross(front).normalized()
    view = Matrix((across, front.cross(across), front)).transposed()
    orientation = (view @ Matrix.Rotation(radians(-bank), 3, 'Z')
                   @ Matrix.Rotation(radians(opening - 90), 3, 'Y')
                   @ Matrix.Rotation(radians(-twist), 3, 'Z'))
    colour = (peach, rose, lilac, blue)[i % 4]
    if i >= 32:
        colour = (rose, lilac, blue, peach)[i - 32]
    instance(plate, colour, position, size, orientation)


foil = cushion("Foil", .13, .06, .035)
graphite = [satin(c, True) for c in ("#999a9d", "#b2b2b4", "#a4a5a7")]
for i, (x, y) in enumerate([
    (210, 123), (354, 142), (451, 140), (499, 156), (626, 155),
    (742, 145), (165, 407), (258, 413), (381, 436), (443, 448), (555, 514),
    (497, 492), (894, 613), (935, 643), (995, 694), (1176, 328),
    (1196, 352), (1336, 363)
]):
    depth = 3380 + 880 * (.5 + .5 * sin(i * 5.7))
    spin = .31 + .26 * sin(i * 3.7)
    orientation = Matrix.Rotation(-spin, 3, 'Z') @ Matrix.Rotation(.81 + .22 * cos(i), 3, 'X')
    instance(foil, graphite[i % len(graphite)], project(x, y, depth),
             (12 + 3 * sin(i * 4)) * depth / FOCAL, orientation)

# Camera-only paper. Two noise scales and a mild vignette, no cast shadows.
paper = bpy.data.meshes.new("Paper")
paper.from_pydata([project(x, y, 5150) for x, y in [(-5, 905), (1445, 905), (1445, -5), (-5, -5)]], [], [(0,1,2,3)])
back = link("Stone paper", paper)
back.visible_diffuse = back.visible_glossy = back.visible_shadow = False
mat = bpy.data.materials.new("Mineral grain")
paper.materials.append(mat)
mat.use_nodes = True
tree = mat.node_tree
new = tree.nodes.new
wire = tree.links.new
coords = new("ShaderNodeTexCoord").outputs["Window"]
distance = new("ShaderNodeVectorMath")
distance.operation = "DISTANCE"
distance.inputs[1].default_value = (.5, .5, 0)
wire(coords, distance.inputs[0])


brightness = math_node(tree, "SUBTRACT", .94, math_node(tree, "MULTIPLY", distance.outputs["Value"], .66))
for frequency, amplitude in ((22, .76), (716, 1.54)):
    noise = new("ShaderNodeTexNoise")
    wire(coords, noise.inputs["Vector"])
    noise.inputs["Scale"].default_value = frequency
    noise.inputs["Detail"].default_value = 2
    brightness = math_node(tree, "ADD", brightness, math_node(tree, "MULTIPLY", noise.outputs["Fac"], amplitude))
emission = new("ShaderNodeEmission")
emission.inputs["Color"].default_value = (.953, .973, 1, 1)
wire(brightness, emission.inputs["Strength"])
wire(emission.outputs[0], tree.nodes["Material Output"].inputs["Surface"])
scene.render.image_settings.file_format = "PNG" if args.output.suffix.lower() == ".png" else "WEBP"
scene.render.image_settings.quality = 96
scene.render.filepath = str(args.output)
bpy.ops.render.render(write_still=True, scene=scene.name)
