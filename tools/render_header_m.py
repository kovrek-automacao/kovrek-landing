"""MaatUp · Blender 4.5 Cycles.
blender -b -P tools/render_header_m.py -- --cuda --sequence
Use --resume to skip finished frames or omit --sequence for the approval stills.
Run python tools/encode_header_m.py after the sequence.
"""
import argparse
import json
import math
import shutil
import sys
from pathlib import Path
import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
REVIEW = ROOT / 'review'
ASSETS = ROOT / 'site/assets'
REVIEW.mkdir(exist_ok=True)
args = argparse.ArgumentParser()
args.add_argument('--cuda', action='store_true')
args.add_argument('--sequence',action='store_true')
args.add_argument('--resume',action='store_true')
args.add_argument('--samples',type=int)
args.add_argument('--matte-only',action='store_true',help='Finish the margins of existing Cycles stills without rendering')
opts = args.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
# Source pixels on the supplied 512 × 288 reference. Colours are RGB medians
# in the inner 5 × 5 square, avoiding the compression halo along each edge.
LOOSE = [
    (178.5, 57, 11.3, 'FD5E3A'),
    (146.5, 59.5, 11.3, 'FF5153'),
    (208.5, 70, 11.3, 'F76636'),
    (164.5, 71.5, 11.3, 'FE5646'),
    (190, 77.5, 11.3, 'FD5F39'),
    (134, 83.5, 11.3, 'FB4B59'),
    (228.5, 84.5, 11.3, '827F7B'),
    (155.5, 89, 11.3, 'FD524F'),
    (176.5, 91.5, 11.3, 'FE5F42'),
    (205.5, 92.5, 11.3, 'EC643F'),
    (247, 95.5, 11.3, '3F97A3'),
    (222.5, 104.5, 11.3, '937D73'),
    (190, 106.5, 11.3, 'FB5F3A'),
    (164.5, 107.5, 11.3, 'FD584B'),
    (144.5, 112.5, 11.3, 'FE4E59'),
    (241, 113.5, 11.3, '4696A1'),
    (206, 118.5, 11.3, 'DD6A4C'),
    (178.5, 122.5, 11.3, 'FD5841'),
    (225.5, 126.5, 11.3, '74848A'),
    (160, 132.5, 11.3, 'FD564D'),
    (193, 136, 11.3, 'F45C3D'),
    (245.5, 135.5, 11.3, '32A1AE'),
    (212.5, 140.5, 11.3, 'A2776F'),
    (176, 149, 11.3, 'FD5943'),
    (231.5, 149.5, 11.3, '4B929D'),
    (198.5, 156.5, 11.3, 'E76044'),
    (247, 162, 11.3, '21A7B7'),
    (218.5, 163.5, 11.3, '7B8088'),
]
GRID = [
    (266.5, 95.5, 14.6, '29A4B3'),
    (342.5, 95.5, 14.6, '00D9F2'),
    (266.5, 112.5, 14.6, '22A8B7'),
    (283.5, 112.5, 14.6, '03BDCC'),
    (325.5, 112.5, 14.6, '00D5ED'),
    (342.5, 112.5, 14.6, '00D7F0'),
    (266.5, 129, 14.6, '1FAABB'),
    (295.5, 129, 14.6, '00C7DC'),
    (313.5, 129, 14.6, '01D6ED'),
    (342.5, 129, 14.6, '00D7EF'),
    (266.5, 146, 14.6, '16B0C0'),
    (304.5, 146, 14.6, '01D4E9'),
    (342.5, 146, 14.6, '01D9F0'),
    (266.5, 162.5, 14.6, '0AB7C7'),
    (342.5, 162.5, 14.6, '00D8F1'),
]
# Fit the small subpixel marks to the turquoise ramp without the blue matte.
TRAIL = [
    (292, 98.5, 1.42, '03BDCC'),
    (299, 97, 1.6, '03BDCC'),
    (305, 94, 1.77, '03BDCC'),
    (288, 94, 1.95, '03BDCC'),
    (296, 91, 2.12, '03BDCC'),
    (311.5, 90, 2.3, '03BDCC'),
    (303.5, 87.5, 2.48, '00C7DC'),
    (318.5, 85.5, 2.65, '00C7DC'),
    (310.5, 83, 2.83, '00C7DC'),
    (325, 79.5, 3, '00C7DC'),
    (317.5, 77.5, 3.18, '00C7DC'),
    (332, 73, 3.36, '00D9F2'),
    (324.5, 71, 3.53, '00D9F2'),
    (339, 66.5, 3.71, '00D9F2'),
    (331, 65, 3.88, '00D9F2'),
    (339.5, 58.5, 4.06, '00D9F2'),
    (331, 57, 4.24, '00D9F2'),
]
TIP = (347, 43.5, 17.4, '00D9F2')
W, H = 320, 206
LEFT, TOP = 56, -4
FPS, DURATION = 24, 8
# Each pair shares a baseline. Never show both members of a pair together.
ANCHORS = ((1, 5, 19), (0, 14, 23))
STILLS = {'start': 0, 'assembled': 160}

def srgb(hexcode):
    channels = [int(hexcode[k:k+2], 16) / 255 for k in (0, 2, 4)]
    return tuple(x / 12.92 if x < .04045 else ((x+.055)/1.055)**2.4 for x in channels)

def mix(a, b, f):
    return a + (b-a)*f

def ease(value, start, end):
    t = max(0, min(1, (value-start)/(end-start)))
    return t*t*t*(10+t*(-15+6*t))

def shot(t):
    # Gentle optical push as the field of incoming blocks clears.
    f = ease(t, 3.2, 5.7) * (1-ease(t, 6.67, 8))
    return (mix(LEFT+W/2, 305, f), mix(TOP+H/2, 102, f),
            1+f*(.318+.006*math.cos(2*math.pi*t/DURATION)))

def project(t, x, y):
    cx, cy, zoom = shot(t)
    return [round(.5+(x-cx)*zoom/W, 6), round(.5+(y-cy)*zoom/H, 6)]

def travel(i, t):
    # Keep the leftmost six modules in sync with the two sets of HTML labels.
    begin = .38+((i*7)%13)*.19 + (248-LOOSE[i][0])*.004
    for group, indices in enumerate(ANCHORS):
        if i in indices:
            begin = 1.03 + 2.12*group + indices.index(i)*.115
    arrive = begin + 1.53
    return ease(t, begin, arrive)*(1-ease(t, 6.67+.035*(i%6), 8))

def tile_pose(i,t):
    x,y,side,color = GRID[i]
    wave=2*math.pi*t/DURATION
    settle=ease(t, 1.65, 4.94)*(1-ease(t, 7.04, 8))
    drift=(1-settle)*(1-.88*min(1,(x-266)/52))
    # The left post is the last part of the grid to register.
    x += drift*(1.2*math.sin(2*wave+i)-[1.6,0,3,0,0,0,1.5,0,0,0,2.2,0,0,0,0][i])
    y += drift*1.03*math.cos(wave+i*.67)
    roll=drift*.07*math.sin(2*wave+3*i)
    return x,y,8.3+drift*1.35,side,(-.193,-.215,roll),srgb(color)

# Distribute the loose modules by row, so each one docks at the grid point
# nearest its lane. The front cap is flush at the end of the approach.
SLOTS = [0,0,1,3,4,0,1,2,3,4,5,7,8,2,6,9,7,8,9,6,11,12,10,13,11,13,14,14]

def loose_pose(i,t):
    x,y,side,c=LOOSE[i]
    f = travel(i,t)
    phase=2*math.pi*t/DURATION
    x += (x-250)*.042 + 1.34*math.sin(phase*2+i*1.64)
    y += (y-111)*.082 + 1.55*math.sin(phase*2+i*1.34)
    tx,ty,tz,_,rot,dest=tile_pose(SLOTS[i],t)
    arc=math.sin(f*math.pi)
    x=mix(x,tx,f)
    y=mix(y,ty,f)+arc*(7*math.sin(i*2.1)-6)
    z=mix(10+2.5*math.cos(i+phase),tz,f)+(8+i%4*2.3)*arc
    # Ease into the recess rather than leaving coplanar faces in the hold.
    side*=1+.105*arc-.06*math.sin(3*math.pi*f)*f
    angle=(-.31+.29*math.sin(i*3.47+phase),-.33+.32*math.cos(phase+i*2.11),
           .38*math.sin(i*4.03+phase)+arc*.27)
    fade=ease(f,.15,.85)
    return (x,y,z,side,tuple(mix(a,b,f) for a,b in zip(angle,rot)),
            tuple(mix(a,b,fade) for a,b in zip(srgb(c),dest)))

def signal(i,t):
    x,y,side,c=(TRAIL+[TIP])[i]
    step=(x-287)/60
    v=t-4.84-step*1.08
    on=ease(v,0,.52)*(1-ease(t,7.04,8))
    beat=math.exp(-((v-.39)/.145)**2)
    final=i==len(TRAIL)
    scale=(.81 if final else .27)
    side*=mix(scale,1,on)+beat*.10
    return x,y,9 if final else 4,side,(-.19,-.23,0),srgb(c)

def write_anchors():
    timeline=[]
    for frame in range(FPS*DURATION+1):
        t=frame/FPS%DURATION
        lanes=[]
        for group in ANCHORS:
            lane=[]
            for i in group:
                x,y=loose_pose(i,t)[:2]
                lane.append([*project(t,x,y),round(travel(i,t),5)])
            lanes.append(lane)
        timeline.append([*lanes,project(t,*TIP[:2])])
    result=dict(fps=FPS,seconds=DURATION,width=W,height=H,stills=STILLS,frames=timeline)
    (ROOT/'src/data/header-m-anchors.json').write_text(json.dumps(result,separators=(',',':'))+'\n')

def logo():
    # Preserve the approved DM Sans 735 outline and pair spacing.
    brand=ASSETS/'brand'
    old=(brand/'maatup-logo-tricolor-dark.svg').read_text(encoding='utf8')
    lettering=old[old.index('<g transform="translate(72 0)"'):].replace('translate(72 0)','translate(116 0)')
    boxes=[]
    for x,y,w,c in LOOSE+GRID+TRAIL+[TIP]:
        boxes.append(f'<rect x="{x-w/2:.2f}" y="{y-w/2:.2f}" width="{w}" height="{w}" rx="{.14*w:.2f}" fill="#{c}"/>')
    mark='<g transform="translate(-58 -15.5) scale(.46)">\n'+'\n'.join(boxes)+'\n</g>\n'
    svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 309 64" width="309" height="64">\n<title>MaatUp</title>\n'
    (brand/'maatup-logo-modular.svg').write_text(svg+mark+lettering,encoding='utf8')

def studio():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene
    s.render.engine='CYCLES'
    if opts.cuda:
        prefs=bpy.context.preferences.addons['cycles'].preferences
        prefs.compute_device_type='CUDA'
        prefs.refresh_devices()
        for d in prefs.devices:
            d.use=d.type=='CUDA'
        if any(d.use for d in prefs.devices):
            s.cycles.device='GPU'
    s.render.resolution_x,s.render.resolution_y=(W*4,H*4) if opts.sequence else (W*6,H*6)
    s.render.resolution_percentage=100
    s.render.fps=FPS
    s.render.film_transparent=True
    s.render.dither_intensity=0
    s.render.image_settings.file_format='PNG'
    s.render.image_settings.color_mode='RGB'
    s.view_settings.view_transform='Standard'
    s.render.use_persistent_data=opts.sequence
    s.cycles.samples=opts.samples or (9 if opts.sequence else 56)
    s.cycles.use_denoising=True
    s.cycles.denoiser='OPENIMAGEDENOISE'
    s.cycles.use_animated_seed=False
    s.cycles.max_bounces=6
    s.cycles.sample_clamp_indirect=2.5
    s.world=bpy.data.worlds.new('White studio')
    s.world.color=(.245,.264,.293)
    bpy.ops.object.camera_add()
    s.camera=bpy.context.object
    s.camera.data.type='ORTHO'
    s.camera.data.clip_end=1000
    s.use_nodes=True
    tree=s.node_tree
    tree.nodes.clear()
    layers=tree.nodes.new('CompositorNodeRLayers')
    over=tree.nodes.new('CompositorNodeAlphaOver')
    over.inputs[1].default_value=(1,1,1,1)
    tree.links.new(layers.outputs['Image'],over.inputs[2])
    finish=over.outputs[0]
    if opts.sequence:
        # Denoise the final white composite once, including the shadow matte.
        s.cycles.use_denoising=False
        denoise=tree.nodes.new('CompositorNodeDenoise')
        denoise.prefilter='NONE'
        denoise.quality='FAST'
        tree.links.new(finish,denoise.inputs[0])
        finish=denoise.outputs[0]
    tree.links.new(finish,tree.nodes.new('CompositorNodeComposite').inputs[0])
    bpy.ops.mesh.primitive_plane_add(size=1400,location=(216,-99,0))
    floor=bpy.context.object
    floor.is_shadow_catcher=True
    floor.name='Porcelain shadow matte'
    def light(name,pos,size,energy,tint):
        data=bpy.data.lights.new(name,'AREA')
        data.shape='RECTANGLE'
        data.size,data.size_y=size
        data.energy=energy
        data.color=tint
        o=bpy.data.objects.new(name,data)
        s.collection.objects.link(o)
        o.location=pos
        o.rotation_euler=(Vector((244,-101,0))-o.location).to_track_quat('-Z','Y').to_euler()
    light('Key silk',(35,142,355),(320,188),121000,(1,.97,.94))
    light('Cool fill',(530,-156,245),(190,340),47500,(.83,.94,1))
    light('Pearl strip',(280,141,95),(360,29),57300,(1,1,1))
    return s

def block(name):
    bpy.ops.mesh.primitive_cube_add(size=1)
    o=bpy.context.object
    o.name=name
    o.scale.z=.487
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    bevel=o.modifiers.new('Soft porcelain edges','BEVEL')
    bevel.width=.115
    bevel.segments=8
    bevel.harden_normals=True
    o.modifiers.new('Flat face normals','WEIGHTED_NORMAL').keep_sharp=True
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    p=next(node for node in m.node_tree.nodes if node.type=='BSDF_PRINCIPLED')
    for key,value in {'Roughness':.328,'IOR':1.425,'Metallic':.12,'Coat Weight':.29,
                      'Coat Roughness':.21,'Transmission Weight':.065,'Emission Strength':.53}.items():
        p.inputs[key].default_value=value
    o.data.materials.append(m)
    return o,p

def place(pair,pose):
    x,y,z,size,angle,rgb=pose
    o,p=pair
    o.location=(x,-y,z)
    o.rotation_euler=angle
    o.scale=(size,)*3
    p.inputs['Base Color'].default_value=(*rgb,1)
    p.inputs['Emission Color'].default_value=(*rgb,1)

def frame(t):
    x,y,zoom=shot(t)
    scene.camera.location=(x,-y,500)
    scene.camera.data.ortho_scale=W/zoom
    for i,pair in enumerate(grid):
        place(pair,tile_pose(i,t))
    for i,pair in enumerate(loose):
        place(pair,loose_pose(i,t))
        pair[0].hide_render=travel(i,t)>.994
    for i,pair in enumerate(trail):
        place(pair,signal(i,t))

def finish_matte(path):
    # Feather only the empty outer 4% of the studio shadow catcher. Cycles
    # denoising can leave a one-pixel gray fringe even on a white composite.
    import numpy as np
    image=bpy.data.images.load(str(path),check_existing=False)
    w,h=image.size
    rgba=np.empty((h,w,4),dtype=np.float32)
    image.pixels.foreach_get(rgba.ravel())
    def falloff(n):
        x=np.linspace(-1,1,n,dtype=np.float32)
        edge=np.clip((1-np.abs(x))/.08,0,1)
        return edge*edge*(3-2*edge)
    matte=falloff(h)[:,None]*falloff(w)[None,:]
    rgba[:,:,:3]=1-(1-rgba[:,:,:3])*matte[:,:,None]
    image.pixels.foreach_set(rgba.ravel())
    image.save()
    bpy.data.images.remove(image)


if not opts.matte_only:
    scene=studio()
    logo()
    write_anchors()
    grid=[block(f'M {i:02d}') for i in range(len(GRID))]
    loose=[block(f'Input {i:02d}') for i in range(len(LOOSE))]
    trail=[block(f'Arc {i:02d}') for i in range(len(TRAIL)+1)]
if opts.sequence:
    folder=REVIEW/'header-m-frames-final'
    folder.mkdir(exist_ok=True)
    targets=[(folder/f'{i:04}.png',i) for i in range(FPS*DURATION)]
else:
    targets=[(REVIEW/f'header-m-keyframe-{label}.png',i) for label,i in STILLS.items()]
for path,index in targets:
    if opts.resume and path.exists():
        continue
    if not opts.matte_only:
        frame(index/FPS)
        temp=path.with_suffix('.partial.png')
        scene.render.filepath=str(temp)
        bpy.ops.render.render(write_still=True)
        finish_matte(temp)
        temp.replace(path)
    else:
        finish_matte(path)
    print(f'Completed {path.name}',flush=True)
