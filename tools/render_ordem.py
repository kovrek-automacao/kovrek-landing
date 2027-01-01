"""Geist lettering for the hero, in three passes:
python tools/render_ordem.py outline
blender -b --python-exit-code 1 -P tools/render_ordem.py
python tools/render_ordem.py export
"""
from pathlib import Path
import sys
from math import radians
import math

root = Path(__file__).resolve().parents[1]
assets = root / 'site/assets'
work = root / 'review/ordem'
work.mkdir(exist_ok=True, parents=True)
sys.path.insert(0, str(root / 'review/.logo-python'))


def outline():
    from fontTools.pens.basePen import BasePen
    from shapely import Polygon

    class Contour(BasePen):
        def _moveTo(self, point):
            self.rings.append([point])

        def _lineTo(self, point):
            self.rings[-1].append(point)

        def _qCurveToOne(self, control, end):
            start = self._getCurrentPoint()
            for i in range(1, 17):
                t = i/16
                self._lineTo(tuple((1-t)**2*a + 2*t*(1-t)*b + t*t*c
                                   for a,b,c in zip(start,control,end)))
    from fontTools.pens.transformPen import TransformPen
    from fontTools.ttLib import TTFont
    from fontTools.varLib.instancer import instantiateVariableFont

    f = instantiateVariableFont(TTFont(assets / 'fonts/geist.woff2'), {'wght': 500})
    glyphs = f.getGlyphSet()
    x = 0
    paths = []
    for c in 'ordem.':
        glyph = glyphs[f.getBestCmap()[ord(c)]]
        pen = Contour(glyphs)
        pen.rings = []
        glyph.draw(TransformPen(pen, (1,0,0,-1,x,800)))
        # Round tight junctions (r, m) before offsetting the bevel to avoid folded faces.
        rings = sorted(pen.rings, key=lambda r: Polygon(r).area, reverse=True)
        shape = Polygon(rings[0],rings[1:]).buffer(27).buffer(-27).buffer(-14).buffer(14).simplify(.15)
        path = ''.join('M'+' '.join(f'{u:.3f},{v:.3f}' for u,v in ring.coords[:-1])+'Z'
                       for ring in [shape.exterior,*shape.interiors])
        paths.append(f'<path d="{path}"/>')
        x += glyph.width - 40
    (work / 'word.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" width="3200" height="1000" viewBox="0 0 3200 1000">' + ''.join(paths) + '</svg>')


def export():
    from PIL import Image, ImageFilter
    # Project the lower silhouette onto the baseline for a transparent contact shadow.
    source = Image.open(work / 'studio.png').convert('RGBA')
    w, h = source.size
    alpha = source.getchannel('A')
    shadow = Image.new('RGBA', (w,h), (0, 42, 54, 0))
    mask = Image.new('L',(w,h))
    foot = alpha.crop((0,int(.66*h),w,int(.86*h)))
    mask.paste(foot.resize((w,int(.045*h))), (0, int(.826*h)))
    shadow.putalpha(mask.filter(ImageFilter.GaussianBlur(.032*h)).point(lambda v: v*.32))
    image = Image.alpha_composite(shadow, source)
    base = assets / 'brand/ordem-3d'
    for scale in (2,3):
        resized = image.resize((220*scale,66*scale),Image.Resampling.LANCZOS)
        resized.save(f'{base}@{scale}x.webp',quality=97,method=6)
    resized.save(f'{base}.png', optimize=True)


if sys.argv[-1] in ('outline','export'):
    (outline if sys.argv[-1]=='outline' else export)()
    sys.exit()

import bpy
from mathutils import Vector, Matrix

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
sc.cycles.samples = 80
sc.cycles.use_denoising = True
sc.cycles.denoiser = 'OPENIMAGEDENOISE'
sc.cycles.max_bounces = 5
sc.cycles.sample_clamp_indirect = 3
sc.render.film_transparent = True
sc.render.resolution_x, sc.render.resolution_y = 1600,480
sc.render.resolution_percentage = 100
sc.render.image_settings.color_mode = 'RGBA'
sc.view_settings.view_transform = 'Standard'

# The white studio cards have the same angles and proportions as the ceramic M.
def obj(name,data):
    item=bpy.data.objects.new(name,data)
    sc.collection.objects.link(item)
    return item
def aim(o,p):
    d=(Vector(p)-o.location).normalized()
    o.rotation_euler=(math.asin(d.y),math.atan2(-d.x,-d.z),0)
sc.world=bpy.data.worlds.new('Studio')
sc.world.use_nodes=True
sc.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.138,.14,.152,1)
def light(name,loc,w,h,power,target=(0,0,0),twist=0):
    data=bpy.data.lights.new(name,'AREA')
    data.shape='RECTANGLE'
    data.size=w
    data.size_y=h
    data.energy=power
    a=obj(name,data)
    a.location=loc
    aim(a,target)
    a.rotation_euler.rotate_axis('Z',radians(twist))
    return a
light('Voûte',(-4,7,5),10,2.6,580)
light('Fill',(4,4,7),6,3,200)
light('Front',(-3,2,6),4,4,385).visible_glossy=False
light('Kicker',(5,4,-5),8,2,430)
def panel(name,loc,w,h,power,twist=0,target=(0,0,0)):
    bpy.ops.mesh.primitive_plane_add(size=1,location=loc)
    card=bpy.context.object
    card.name=name
    card.scale=(w,h,1)
    aim(card,target)
    card.rotation_euler.rotate_axis('Z',radians(twist))
    card.visible_camera=card.visible_diffuse=card.visible_shadow=False
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    e=m.node_tree.nodes.new('ShaderNodeEmission')
    e.inputs[1].default_value=power
    m.node_tree.links.new(e.outputs[0],m.node_tree.nodes['Material Output'].inputs[0])
    m.cycles.emission_sampling='NONE'
    card.data.materials.append(m)
panel('Silk · top',(-1,5.6,4.7),19,1.0,10,-7)
panel('Silk · seam',(-1,6.5,4.4),14,.15,3.7,-7)
panel('Silk · left',(-8,2,3),1.32,12,9,-10)
panel('Silk · right',(8,-1,2),.97,14,9,-12)
panel('Silk · edge',(0,2,-5),14,1.15,5.5,12)
panel('Cut · vertical',(-6,1,7),.35,11,3.8,5)
panel('Silk · return',(-1,-5,2),13,.45,2.2,10)

cam = sc.camera = obj('Front',bpy.data.cameras.new('Front'))
cam.data.type = 'ORTHO'
cam.data.ortho_scale = 10
cam.location = (1.45,2.9,17)
aim(cam, (0,0,0))

m = bpy.data.materials.new('Glazed Geist')
m.use_nodes = True
nodes, link = m.node_tree.nodes, m.node_tree.links.new
p = nodes.get('Principled BSDF')
for key,val in [('Roughness',.175), ('Metallic',.25), ('Coat Weight',.8), ('Coat Roughness',.085), ('IOR',1.49)]:
    p.inputs[key].default_value=val
geo = nodes.new('ShaderNodeNewGeometry')
def component(socket, axis):
    sep = nodes.new('ShaderNodeSeparateXYZ')
    link(geo.outputs[socket], sep.inputs[0])
    return sep.outputs[axis]

ramp = nodes.new('ShaderNodeValToRGB')
stops = ramp.color_ramp.elements
stops.remove(stops[1])
for i,(at,color) in enumerate([(0,'E4503C'),(.14,'E4503C'),(.188,'AE8178'),(.231,'249CC0'),(1,'249CC0')]):
    el = stops.new(at) if i else stops[0]
    el.color = [((int(color[j:j+2],16)/255+.055)/1.055)**2.4 for j in (0,2,4)]+[1]
scale = nodes.new('ShaderNodeMapRange')
scale.inputs[1].default_value,scale.inputs[2].default_value=-4.6,4.6
link(component('Position','X'), scale.inputs[0])
link(scale.outputs[0], ramp.inputs[0])
shade = nodes.new('ShaderNodeMixRGB')
shade.inputs[1].default_value=(0,.088,.15,1)
link(component('Normal','Z'),shade.inputs[0])
# A softbox falloff across the full height, including the flat front faces.
falloff = nodes.new('ShaderNodeMapRange')
falloff.inputs[1].default_value,falloff.inputs[2].default_value=-.95,.53
falloff.inputs[3].default_value,falloff.inputs[4].default_value=.52,1.32
link(component('Position','Y'),falloff.inputs[0])
tone = nodes.new('ShaderNodeVectorMath')
tone.operation='SCALE'
link(ramp.outputs[0],tone.inputs[0])
link(falloff.outputs[0],tone.inputs['Scale'])
link(tone.outputs[0],shade.inputs[2])
ao = nodes.new('ShaderNodeAmbientOcclusion')
ao.inputs['Distance'].default_value=.33
link(shade.outputs[0],ao.inputs['Color'])
link(ao.outputs['Color'],p.inputs['Base Color'])

bpy.ops.import_curve.svg(filepath=str(work / 'word.svg'))
bpy.context.view_layer.update()
letters = [o for o in sc.objects if o.type=='CURVE']
assert len(letters)==6
points = [o.matrix_world @ Vector(v) for o in letters for v in o.bound_box]
center = Vector([(max(p[i] for p in points)+min(p[i] for p in points))/2 for i in range(3)])
factor = 9.22 / (max(p.x for p in points)-min(p.x for p in points))
for o in letters:
    d = o.data
    d.transform(Matrix.Scale(factor,4) @ Matrix.Translation(-center) @ o.matrix_world)
    o.matrix_world = Matrix.Identity(4)
    o.location.y = .105
    for spline in d.splines:
        for pt in spline.bezier_points:
            pt.radius=1
    d.resolution_u=28
    d.dimensions='2D'
    d.fill_mode='BOTH'
    d.extrude=.15
    d.bevel_depth=.075
    d.bevel_resolution=10
    d.materials.clear()
    d.materials.append(m)
sc.render.filepath=str(work / 'studio.png')
bpy.ops.render.render(write_still=True)
