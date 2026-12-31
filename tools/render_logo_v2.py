"""Independent A-series Cycles studio.
blender -b --factory-startup --python-exit-code 1 -P tools/render_logo_v2.py -- --cuda
Pass --only A1 A2 A3 to omit the unchanged A0 geometry used for comparison.
"""
import argparse
import sys
from pathlib import Path
from mathutils import Vector
from mathutils.geometry import interpolate_bezier
import bpy

folder = Path(__file__).resolve().parents[1] / "review/logo-v2"
parser = argparse.ArgumentParser()
parser.add_argument("--samples",type=int,default=32)
parser.add_argument("--size",type=int,default=768)
parser.add_argument("--official",action="store_true")
parser.add_argument("--cuda",action="store_true")
parser.add_argument("--only",nargs="+",choices=["A0","A1","A2","A3"],default=["A0","A1","A2","A3"])
args = parser.parse_args(sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else [])
if args.official:
    args.only=["A1"]
    args.size=1024
    folder=Path(__file__).resolve().parents[1] / "site/assets/brand"
    work=folder.parents[2] / "review/maatup"
    work.mkdir(parents=True,exist_ok=True)
scene = bpy.data.scenes.new("MaatUp")
bpy.context.window.scene = scene
scene.render.engine = "CYCLES"
scene.render.resolution_x = scene.render.resolution_y = args.size
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.cycles.samples = args.samples
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 10
scene.cycles.diffuse_bounces = 6
scene.cycles.glossy_bounces = 5
scene.cycles.adaptive_threshold = .012
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
scene.view_settings.exposure = -.38
if args.cuda:
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "CUDA"
    prefs.refresh_devices()
    for dev in prefs.devices:
        dev.use = dev.type == "CUDA"
    if any(dev.use for dev in prefs.devices):
        scene.cycles.device = "GPU"


def link(name,data):
    ob = bpy.data.objects.new(name,data)
    scene.collection.objects.link(ob)
    return ob


def polygon_mesh(name,vertices,faces):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices,[],faces)
    mesh.update()
    return link(name,mesh)


def extrude(curve):
    # Read the imported SVG tangents. Straight edges need only their starting
    # vertex. Keep a single planar n-gon on each end, including the inside corners of the stack.
    points = list(curve.data.splines[0].bezier_points)
    outline = []
    for a,b in zip(points,points[1:]+points[:1]):
        line = a.handle_right_type=="VECTOR" or (a.handle_right-a.co).length<1e-9
        samples = 1 if line else max(8,min(40,round((a.co-b.co).length*3600)))
        for p in interpolate_bezier(a.co,a.handle_right,b.handle_left,b.co,samples+1)[:-1]:
            v = curve.matrix_world @ p
            outline.append(Vector((v.x,v.y)))
    if sum(a.cross(b) for a,b in zip(outline,outline[1:]+outline[:1])) < 0:
        outline.reverse()
    return outline


def solid(name,outline,material):
    n = len(outline)
    vertices = [(x,y,z) for z in (0,.275) for x,y in outline]
    faces = [tuple(reversed(range(n))),tuple(range(n,n*2))]
    for i in range(n):
        j=(i+1)%n
        faces.append((i,j,j+n,i+n))
    ob = polygon_mesh(name,vertices,faces)
    ob.data.materials.append(material)
    for face in ob.data.polygons:
        face.use_smooth = face.index >= 2
    bevel = ob.modifiers.new("Satin edge","BEVEL")
    bevel.limit_method = "ANGLE"
    bevel.angle_limit = .78
    bevel.width = .043
    bevel.segments = 8
    bevel.use_clamp_overlap = False
    bevel.harden_normals = True
    bevel.face_strength_mode = "FSTR_AFFECTED"
    normals = ob.modifiers.new("Planar caps","WEIGHTED_NORMAL")
    normals.keep_sharp = True
    normals.use_face_influence = True
    return ob


def satin(code):
    mat=bpy.data.materials.new(code)
    mat.use_nodes=True
    tree=mat.node_tree
    shader=tree.nodes["Principled BSDF"]
    for key,val in {"Roughness":.35,"Coat Weight":.42,"Coat Roughness":.23,"Specular IOR Level":.55}.items():
        shader.inputs[key].default_value=val
    pigment = [((int(code[i:i+2],16)/255+.055)/1.055)**2.4 for i in (1,3,5)]+[1]
    ao=tree.nodes.new("ShaderNodeAmbientOcclusion")
    ao.inputs["Distance"].default_value=.23
    ao.samples=6
    mix=tree.nodes.new("ShaderNodeMixRGB")
    mix.blend_type="MULTIPLY"
    mix.inputs[0].default_value=.42
    mix.inputs[1].default_value=pigment
    tree.links.new(ao.outputs["AO"],mix.inputs[2])
    tree.links.new(mix.outputs[0],shader.inputs["Base Color"])
    return mat


def paper():
    # Same mineral field as render_ribbon, now with a diffuse receiver so
    # the extruded pieces cast soft contact shadows onto the stock.
    floor=polygon_mesh("Mineral",[(-9,-9,0),(9,-9,0),(9,9,0),(-9,9,0)],[(0,1,2,3)])
    mat=bpy.data.materials.new("Paper")
    floor.data.materials.append(mat)
    mat.use_nodes=True
    tree=mat.node_tree
    new,wire=tree.nodes.new,tree.links.new
    def calc(op,a,b):
        node=new("ShaderNodeMath")
        node.operation=op
        for slot,v in zip(node.inputs,(a,b)):
            if isinstance(v,float):
                slot.default_value=v
            else:
                wire(v,slot)
        return node.outputs[0]
    coords=new("ShaderNodeTexCoord").outputs["Window"]
    dist=new("ShaderNodeVectorMath")
    dist.operation="DISTANCE"
    dist.inputs[1].default_value=(.5,.5,0)
    wire(coords,dist.inputs[0])
    level=calc("SUBTRACT",.94,calc("MULTIPLY",dist.outputs["Value"],.66))
    for frequency,amplitude in ((22,.76),(716,1.54)):
        noise=new("ShaderNodeTexNoise")
        wire(coords,noise.inputs["Vector"])
        noise.inputs["Scale"].default_value=frequency
        noise.inputs["Detail"].default_value=2
        level=calc("ADD",level,calc("MULTIPLY",noise.outputs["Fac"],amplitude))
    bsdf=tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value=(.69,.705,.73,1)
    bsdf.inputs["Roughness"].default_value=.93
    bsdf.inputs["Emission Color"].default_value=(.953,.973,1,1)
    # Reduce the emission right at the base so it cannot wash out contact.
    contact=new("ShaderNodeAmbientOcclusion")
    contact.samples=8
    contact.inputs["Distance"].default_value=.29
    fill=calc("ADD",.12,calc("MULTIPLY",contact.outputs["AO"],.195))
    wire(calc("MULTIPLY",level,fill),bsdf.inputs["Emission Strength"])
    return floor


def aim(obj,xyz):
    obj.location=xyz
    obj.rotation_euler=(Vector((0,0,.16))-obj.location).to_track_quat("-Z","Y").to_euler()


def softbox(name,xyz,w,h,power,color):
    light=link(name,bpy.data.lights.new(name,"AREA"))
    aim(light,xyz)
    light.data.shape="RECTANGLE"
    light.data.size=w
    light.data.size_y=h
    light.data.energy=power
    light.data.color=color


scene.world=bpy.data.worlds.new("Studio")
scene.world.use_nodes=True
bg=scene.world.node_tree.nodes["Background"]
bg.inputs["Strength"].default_value=.44
bg.inputs["Color"].default_value=(.36,.37,.4,1)
softbox("Key",(-4.3,3.5,4.5),4.1,2.5,715,(1,.97,.95))
softbox("Rim",(1,3,.9),4.2,.42,235,(.91,.96,1))
softbox("Return",(3,-2,1.5),1.6,3.6,75,(1,.94,.87))
cam=link("Lens",bpy.data.cameras.new("Studio lens"))
scene.camera=cam
cam.data.type="ORTHO"
ground=paper()
lacquer=satin("#111113" if args.official else "#D63B13")
layers=[satin(c) for c in ("#af6051","#8b6ca0","#587ca1")]

for key in args.only:
    svg = "maatup-mark-tricolor.svg" if args.official else key+".svg"
    bpy.ops.import_curve.svg(filepath=str(folder/svg))
    bpy.context.view_layer.update()
    curves=sorted([ob for ob in scene.objects if ob.type=="CURVE"],key=lambda ob:ob.name)
    assert len(curves)==3
    paths=[extrude(ob) for ob in curves]
    for ob in curves:
        bpy.data.objects.remove(ob,do_unlink=True)
    low,high=[Vector([fn(p[i] for path in paths for p in path) for i in (0,1)]) for fn in (min,max)]
    objects=[]
    for i,path in enumerate(paths):
        outline=[(p-(low+high)/2)*(2/max(high-low)) for p in path]
        objects.append(solid(key+str(i),outline,lacquer))
    # One shared camera per background for the whole comparison. Reduce
    # foreshortening to leave the narrow slots open even on the tilted A2.
    for cutout in (True,False):
        ground.hide_render=cutout
        scene.render.film_transparent=cutout
        cam.location=(2.45,-2.45,10) if cutout else (1.8,-2.1,10)
        toward=Vector((0,0,.1375))-cam.location
        cam.rotation_euler=Vector((0,0,-1)).rotation_difference(toward).to_euler()
        cam.data.ortho_scale=2.69 if cutout else 3.06
        suffix="-3d.png" if cutout else "-studio.png"
        for variant in ("", "-tri"):
            for i,ob in enumerate(objects):
                ob.data.materials[0]=layers[i] if variant else lacquer
            if args.official:
                color="tricolor" if variant else "mono"
                suffix=".png" if cutout else "-mineral.png"
                scene.render.filepath=str(folder/("maatup-3d-"+color+suffix))
            else:
                scene.render.filepath=str(folder/(key+variant+suffix))
            bpy.ops.render.render(write_still=True,scene=scene.name)
    if args.official:
        # Extra negative space at left for the social title. Same contact plane.
        scene.render.resolution_x=2400
        scene.render.resolution_y=1260
        cam.data.ortho_scale=5.95
        cam.data.shift_x=-.247
        scene.render.filepath=str(work/"social-studio.png")
        bpy.ops.render.render(write_still=True,scene=scene.name)
    for ob in objects:
        bpy.data.objects.remove(ob,do_unlink=True)
