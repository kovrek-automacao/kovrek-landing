"""MaatUp · Section 02, silk background only. Blender 4.5, Cycles.
Preview: blender -b --factory-startup --python-exit-code 1 -P tools/render_s02_wave.py -- --cuda
The default renders exactly one still. --sequence is a separate, explicit export.
"""
import argparse
import math
from pathlib import Path
import shutil
import subprocess
import sys
import time

import bpy

ROOT = Path(__file__).resolve().parents[1]
REVIEW = ROOT / 'review'
REVIEW.mkdir(exist_ok=True)
W, H, FPS = 1440, 800, 24
TOTAL = 8 * FPS
sin, cos, exp = math.sin, math.cos, math.exp
parser = argparse.ArgumentParser()
parser.add_argument('--cuda', action='store_true')
parser.add_argument('--sequence', action='store_true')
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])

scene = bpy.data.scenes.new('S02 · Silk')
scene.render.engine = 'CYCLES'
scene.render.fps = FPS
scene.render.resolution_x, scene.render.resolution_y = W, H
scene.render.resolution_percentage = 100
scene.render.film_transparent = True
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
scene.render.dither_intensity = 0
scene.view_settings.view_transform = 'Standard'
scene.cycles.samples = 12
scene.cycles.use_denoising = True
scene.cycles.denoiser = 'OPENIMAGEDENOISE'
scene.cycles.max_bounces = 2
scene.cycles.transparent_max_bounces = 8
scene.cycles.use_animated_seed = False
scene.render.use_persistent_data = True
if args.cuda:
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'CUDA'
    prefs.refresh_devices()
    for device in prefs.devices:
        device.use = device.type == 'CUDA'
    if any(d.use for d in prefs.devices):
        scene.cycles.device = 'GPU'

camera = bpy.data.objects.new('Orthographic', bpy.data.cameras.new('Silk camera'))
scene.collection.objects.link(camera)
scene.camera = camera
camera.location = (W/2, -H/2, 1600)
camera.data.type = 'ORTHO'
camera.data.ortho_scale = W
camera.data.clip_end = 2400

# Composite in linear light over exact white, without an AgX shoulder.
scene.use_nodes = True
tree = scene.node_tree
tree.nodes.clear()
layers = tree.nodes.new('CompositorNodeRLayers')
layers.scene = scene
over = tree.nodes.new('CompositorNodeAlphaOver')
over.inputs[1].default_value = (1, 1, 1, 1)
tree.links.new(layers.outputs['Image'], over.inputs[2])
tree.links.new(over.outputs[0], tree.nodes.new('CompositorNodeComposite').inputs[0])


def silk():
    mat = bpy.data.materials.new('Porcelain silk · grazing sheen')
    mat.use_nodes = True
    graph = mat.node_tree
    graph.nodes.clear()
    node, link = graph.nodes.new, graph.links.new
    paint = node('ShaderNodeVertexColor')
    paint.layer_name = 'Pigment'
    weight = node('ShaderNodeLayerWeight')
    weight.inputs['Blend'].default_value = .36
    glint = node('ShaderNodeMath')
    glint.operation = 'MULTIPLY'
    link(weight.outputs['Fresnel'], glint.inputs[0])
    glint.inputs[1].default_value = .42
    color = node('ShaderNodeMixRGB')
    link(glint.outputs[0], color.inputs[0])
    link(paint.outputs['Color'], color.inputs[1])
    color.inputs[2].default_value = (1, .94, .9, 1)
    # A transmitted ray and a premultiplied surface term keep thin filaments
    # stable in motion without stochastic alpha clipping or shadow noise.
    inv = node('ShaderNodeMath')
    inv.operation = 'SUBTRACT'
    inv.inputs[0].default_value = 1
    link(paint.outputs['Alpha'], inv.inputs[1])
    trans = node('ShaderNodeBsdfTransparent')
    link(inv.outputs[0], trans.inputs[0])
    lit = node('ShaderNodeEmission')
    link(color.outputs[0], lit.inputs[0])
    link(paint.outputs['Alpha'], lit.inputs['Strength'])
    add = node('ShaderNodeAddShader')
    link(trans.outputs[0], add.inputs[0])
    link(lit.outputs[0], add.inputs[1])
    link(add.outputs[0], node('ShaderNodeOutputMaterial').inputs['Surface'])
    return mat


def linear(code):
    return tuple(((int(code[i:i+2], 16)/255+.055)/1.055)**2.4 for i in (0, 2, 4))


def blend(a, b, f):
    f = max(0, min(1, f))
    f = f*f*(3-2*f)
    return tuple(x+(y-x)*f for x, y in zip(a, b))


clay, fire, rose, iris, steel = map(linear, ['D63B13','FF6E40','AF6051','8B6CA0','587CA1'])
material = silk()
# Redistribute samples towards the bright lip and the fine woven filaments.
nx = 192
rows = sorted({0, .002, .006, .012, .018, .025, .037, .045, .053, .07,
               *[i/64 for i in range(65)],
               *[.06 + .021*i + d for i in range(19) for d in (-.004, 0, .004)]})
ny = len(rows)
faces = [(k, k+1, k+ny+1, k+ny) for i in range(nx)
         for j in range(ny-1) for k in [i*ny+j]]


def surface(n, u, phase):
    t = phase
    lead = sin(2.48*u+.01)
    arch = sin(2.94*u-.06)
    if n == 0:
        return 83+190*lead+22*sin(t+5*u)+12*sin(2*t-3*u), 166+57*cos(4*u-t)
    if n == 1:
        return 182+84*lead+37*sin(4*u-t+.5), -116+53*sin(5*u+t)
    if n == 2:
        return 426+226*arch+24*cos(5*u-t)+18*sin(t+u), -174+65*sin(4*u+t)
    return 359+282*arch+34*sin(5*u+t), 107+39*cos(3*u-2*t)


def update(n, obj, phase):
    vertices, rgba = [], []
    for i in range(nx+1):
        u = i/nx
        crest, span = surface(n, u, phase)
        f = u+.048*sin(4*u+phase)+.04*n
        warm = blend(fire, clay, (f-.08)/.35)
        tint = blend(blend(warm, rose, (f-.29)/.19), iris, (f-.44)/.29)
        tint = blend(tint, steel, (f-.72)/.31)
        shimmer = (.5+.5*cos(6*u-phase))**5
        # Leave air behind the copy while keeping the leading edge intact.
        quiet = 1-.75*exp(-((u-.265)/.167)**2)
        strength = (.96, .52, .58, .32)[n] * quiet
        for v in rows:
            twist = sin(4*u+phase+n*.7)
            y = crest + span*v*(1+.23*twist*(1-v))
            z = 190*n + 47*sin(4*u+phase)*sin(2.8*v) + 19*cos(3*u+phase+4*v)
            vertices.append((W*u, -y, z))
            filament = max(0, 1-abs((v-.06)/.021-round((v-.06)/.021))/.19)
            grain = filament*.29*exp(-4*v) if .059 < v < .44 else 0
            lip = .68*exp(-162*v) + .19*exp(-21*v)
            wash = .34*exp(-4.2*v) + .12*exp(-((v-.28-.11*twist)/.18)**2)
            opacity = min(.985, strength*(lip+wash+grain)*(1-v**3))
            color = blend(tint, (1, .96, .93), .15*shimmer+.45*exp(-((v-.022)/.011)**2))
            rgba.extend((*color, opacity))
    mesh = obj.data
    if not mesh.vertices:
        mesh.from_pydata(vertices, [], faces)
        mesh.color_attributes.new('Pigment','FLOAT_COLOR','POINT')
        mesh.polygons.foreach_set('use_smooth', [True]*len(faces))
    else:
        mesh.vertices.foreach_set('co', [a for xyz in vertices for a in xyz])
    mesh.color_attributes['Pigment'].data.foreach_set('color', rgba)
    mesh.update()


veils = []
for n in range(4):
    mesh = bpy.data.meshes.new('Weave')
    mesh.materials.append(material)
    obj = bpy.data.objects.new('Silk %d' % n, mesh)
    scene.collection.objects.link(obj)
    veils.append(obj)


def render(frame, path):
    started = time.perf_counter()
    phase = 2 * math.pi * frame / TOTAL
    for n, obj in enumerate(veils):
        update(n, obj, phase)
    scene.render.filepath = str(path)
    bpy.ops.render.render(scene=scene.name, write_still=True)
    print('S02', scene.render.engine, scene.cycles.device, frame, round(time.perf_counter()-started, 2), 'seconds', flush=True)


def export(folder):
    tool = shutil.which('ffmpeg')
    if not tool:
        raise RuntimeError('FFmpeg missing')
    output = ROOT/'site/assets'
    def encode(*options):
        subprocess.run([tool,'-v','error','-y',*options],check=True)
    frames = ['-framerate',str(FPS),'-i',str(folder/'%04d.png'),'-frames:v',str(TOTAL),
              '-an','-pix_fmt','yuv420p']
    encode(*frames,'-c:v','libx264','-preset','slow','-crf','24','-movflags','+faststart',
           str(output/'s02-silk-wave.mp4'))
    encoders = subprocess.check_output([tool,'-hide_banner','-encoders'])
    if b'libvpx-vp9' in encoders:
        encode(*frames,'-c:v','libvpx-vp9','-crf','31','-b:v','0','-row-mt','1',
               str(output/'s02-silk-wave.webm'))
    encode('-i',str(folder/'0000.png'),'-frames:v','1','-c:v','libwebp','-quality','94',
           str(output/'s02-silk-wave-poster.webp'))


if args.sequence:
    directory = REVIEW/'s02-sequence'
    directory.mkdir(exist_ok=True)
    # The endpoint would duplicate frame zero.
    for index in range(TOTAL):
        render(index, directory/('%04d.png' % index))
    export(directory)
else:
    render(0, REVIEW/'s02-wave-keyframe.png')
