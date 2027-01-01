"""Blender 4.5 / Cycles. Run with -- --cuda [--pilot 1 2 3 4 5].
Use --sequence --resume for the 461 frames and synchronized HTML anchors.
Coordinates are in the camera plane, with +Z towards the viewer.
"""
from pathlib import Path
from math import pi, sin, cos, tau
import argparse
import sys
import json
import bpy
from mathutils import Vector, Euler

ROOT = Path(__file__).resolve().parents[1]
REVIEW = ROOT/'review'
REVIEW.mkdir(exist_ok=True)
PILOTS = [('01-intake-a',1.8),('02-intake-b',6.0),('03-m15-clean',10.2),
          ('04-arc-a',13.2),('05-arc-b',16.2)]
DURATION, FPS = 19.2, 24
FRAMES = round(DURATION * FPS)
WIDTH, HEIGHT = 12, 8
CORAL, SLATE, TEAL, CYAN, ICE = 'FF5A4E','8099AC','139BB1','00B7DF','00C3E4'
parser = argparse.ArgumentParser()
parser.add_argument('--cuda',action='store_true')
parser.add_argument('--pilot',type=int,nargs='+',choices=range(1,6),default=list(range(1,6)))
parser.add_argument('--sequence',action='store_true')
parser.add_argument('--resume',action='store_true')
parser.add_argument('--range',nargs=2,type=int,metavar=('START','STOP'))
options = parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])

def linear(hexcolor):
    def channel(x):
        return x/12.92 if x <= .04045 else ((x+.055)/1.055)**2.4
    return tuple(channel(int(hexcolor[i:i+2],16)/255) for i in (0,2,4)) + (1,)

def ease(t, a, b):
    u = max(0,min(1,(t-a)/(b-a)))
    return u*u*(3-2*u)

def studio():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine='CYCLES'
    if options.cuda:
        prefs=bpy.context.preferences.addons['cycles'].preferences
        prefs.compute_device_type='CUDA'
        prefs.refresh_devices()
        for d in prefs.devices:
            d.use=d.type=='CUDA'
        if any(d.use for d in prefs.devices):
            s.cycles.device='GPU'
    s.render.resolution_x,s.render.resolution_y = 1800,1200
    if options.sequence:
        s.render.resolution_x,s.render.resolution_y=1200,800
        s.render.use_border=True
        s.render.use_crop_to_border=False
        s.render.image_settings.compression=15
    s.render.resolution_percentage=100
    s.render.fps=FPS
    s.render.film_transparent=True
    s.render.dither_intensity=0
    s.render.image_settings.file_format='PNG'
    s.render.image_settings.color_mode='RGB'
    s.view_settings.view_transform='Standard'
    s.render.use_persistent_data=True
    s.cycles.samples=8 if options.sequence else 36
    s.cycles.use_denoising=True
    s.cycles.denoiser='OPENIMAGEDENOISE'
    s.cycles.max_bounces=7
    s.cycles.sample_clamp_indirect=3
    s.world=bpy.data.worlds.new('Diffuse studio')
    s.world.color=(.12,.14,.16)
    bpy.ops.object.camera_add(location=(0,0,18))
    s.camera=bpy.context.object
    s.camera.data.type='ORTHO'
    s.camera.data.ortho_scale=WIDTH
    s.use_nodes=True
    tree=s.node_tree
    tree.nodes.clear()
    layers=tree.nodes.new('CompositorNodeRLayers')
    over=tree.nodes.new('CompositorNodeAlphaOver')
    over.inputs[1].default_value=(1,1,1,1)
    tree.links.new(layers.outputs['Image'],over.inputs[2])
    tree.links.new(over.outputs[0],tree.nodes.new('CompositorNodeComposite').inputs[0])
    bpy.ops.mesh.primitive_plane_add(size=25,location=(0,-3.48,0),rotation=(-1.46,0,0))
    floor=bpy.context.object
    floor.is_shadow_catcher=True
    floor.name='Contact'
    def softbox(name,pos,size,power,specular=1):
        light=bpy.data.lights.new(name,'AREA')
        light.shape='RECTANGLE'
        light.size,light.size_y=size
        light.energy=power
        light.specular_factor=specular
        o=bpy.data.objects.new(name,light)
        s.collection.objects.link(o)
        o.location=pos
        o.rotation_euler=(-Vector(pos)).to_track_quat('-Z','Y').to_euler()
        o.visible_glossy=bool(specular)
    softbox('Broad diffuse key',(-1,10,4),(9,3),660,0)
    softbox('Window left',(-7,3,4),(1.05,8),235)
    softbox('Overhead strip',(1,6,3),(9,.63),180)
    softbox('Edge right',(7,1,0),(.65,7),175)
    softbox('Bounce',(1,-7,3),(8,3),135,0)
    softbox('Front strip',(-6,1,2),(.55,8),85)
    softbox('Upper edge',(1,7,1),(8,.47),92)
    return s

def lacquer(name):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    n=m.node_tree.nodes
    link=m.node_tree.links.new
    bs=n.get('Principled BSDF')
    for k,v in [('Roughness',.043),('Coat Weight',1),('Coat Roughness',.02),
                ('IOR',1.54),('Transmission Weight',.135),('Metallic',.14)]:
        bs.inputs[k].default_value=v
    rgb=n.new('ShaderNodeRGB').outputs[0]
    ao=n.new('ShaderNodeAmbientOcclusion')
    ao.inputs['Distance'].default_value=.72
    ao.samples=4
    facing=n.new('ShaderNodeLayerWeight')
    facing.inputs['Blend'].default_value=.36
    edge=n.new('ShaderNodeMixRGB')
    edge.blend_type='MULTIPLY'
    edge.inputs[2].default_value=(.48,.6,.63,1)
    link(facing.outputs['Facing'],edge.inputs[0])
    link(rgb,edge.inputs[1])
    shadow=n.new('ShaderNodeMixRGB')
    shadow.blend_type='MULTIPLY'
    shadow.inputs[0].default_value=.62
    link(edge.outputs[0],shadow.inputs[1])
    link(ao.outputs['Color'],shadow.inputs[2])
    link(shadow.outputs[0],bs.inputs['Base Color'])
    link(shadow.outputs[0],bs.inputs['Emission Color'])
    bs.inputs['Emission Strength'].default_value=.24
    # Use the incidence of the local normal to flag broad frontal glints.
    # This keeps the strip reflection on the radius without clipping the face.
    geo=n.new('ShaderNodeNewGeometry')
    local=n.new('ShaderNodeVectorTransform')
    local.vector_type='NORMAL'
    local.convert_from='WORLD'
    local.convert_to='OBJECT'
    link(geo.outputs['Normal'],local.inputs[0])
    norm=n.new('ShaderNodeVectorMath')
    norm.operation='ABSOLUTE'
    link(local.outputs[0],norm.inputs[0])
    axes=n.new('ShaderNodeSeparateXYZ')
    link(norm.outputs[0],axes.inputs[0])
    strongest=axes.outputs[0]
    for axis in (1,2):
        maximum=n.new('ShaderNodeMath')
        maximum.operation='MAXIMUM'
        link(strongest,maximum.inputs[0])
        link(axes.outputs[axis],maximum.inputs[1])
        strongest=maximum.outputs[0]
    mask=n.new('ShaderNodeMapRange')
    mask.interpolation_type='SMOOTHSTEP'
    mask.inputs['From Min'].default_value=.978
    mask.inputs['From Max'].default_value=.9998
    link(strongest,mask.inputs[0])
    base=n.new('ShaderNodeBsdfPrincipled')
    link(shadow.outputs[0],base.inputs['Base Color'])
    base.inputs['Specular IOR Level'].default_value=.21
    base.inputs['Roughness'].default_value=.32
    base.inputs['Emission Strength'].default_value=.19
    link(shadow.outputs[0],base.inputs['Emission Color'])
    combine=n.new('ShaderNodeMixShader')
    link(mask.outputs[0],combine.inputs[0])
    link(bs.outputs[0],combine.inputs[1])
    link(base.outputs[0],combine.inputs[2])
    link(combine.outputs[0],n.get('Material Output').inputs[0])
    return m,rgb

def cube(i):
    bpy.ops.mesh.primitive_cube_add(size=1)
    block=bpy.context.object
    block.name=f'Cell {i}'
    bevel=block.modifiers.new('Soft corners','BEVEL')
    bevel.width=.215
    bevel.segments=16
    bevel.harden_normals=True
    for poly in block.data.polygons:
        poly.use_smooth=True
    block.modifiers.new('Level faces','WEIGHTED_NORMAL')
    mat,rgb=lacquer(block.name)
    block.data.materials.append(mat)
    if options.sequence and str(i).startswith('exit_pose'):
        tree=mat.node_tree
        output=tree.nodes.get('Material Output').inputs['Surface']
        fade=tree.nodes.new('ShaderNodeMixShader')
        fade.name='Release'
        tree.links.new(output.links[0].from_socket,fade.inputs[2])
        tree.links.new(tree.nodes.new('ShaderNodeBsdfTransparent').outputs[0],fade.inputs[1])
        tree.links.new(fade.outputs[0],output)
    return block,rgb

# Original mark coordinates, without the navbar-only growth motif.
CLOUD = [
    (178.5,57), (146.5,59.5), (208.5,70), (164.5,71.5),
    (190,77.5), (134,83.5), (228.5,84.5), (155.5,89),
    (176.5,91.5), (205.5,92.5), (247,95.5), (222.5,104.5),
    (190,106.5), (164.5,107.5), (144.5,112.5), (241,113.5),
    (206,118.5), (178.5,122.5), (225.5,126.5), (160,132.5),
    (193,136), (245.5,135.5), (212.5,140.5), (176,149),
    (231.5,149.5), (198.5,156.5), (247,162), (218.5,163.5)
]
GRID = [
    (266.5,95.5), (342.5,95.5), (266.5,112.5), (283.5,112.5),
    (325.5,112.5), (342.5,112.5), (266.5,129), (295.5,129),
    (313.5,129), (342.5,129), (266.5,146), (304.5,146),
    (342.5,146), (266.5,162.5), (342.5,162.5)
]
# Two strands rising out of the inner V, and two successive trios.
RUNG_COUNT=8
ARC_START, ARC_TOP, ARC_RETURN = 11.4,12.2,17.9
SECOND = {0,1,4,6,8,10,12,14,16,18,19,21,23,25}
assert (len(CLOUD),len(GRID)) == (28,15)
assert [sum(x==col for x,_ in GRID) for col in (266.5,342.5)]==[5,5]

# enter, start of intake flight, seated, release, read, fade, clear
WINDOWS=((0,3.4,4.4,ARC_TOP,12.5,14.5,14.9),(4.2,7.6,8.8,14.7,15.4,17.4,17.9))
assert all(abs(move-enter-.8-2.6)<1e-6 and abs(leave-dock-2)<1e-6
           for enter,move,_,_,dock,leave,_ in WINDOWS)
assert abs(ARC_START-WINDOWS[1][2]-2.6)<1e-6


def blend(a,b,u):
    return Vector(linear(a)).lerp(Vector(linear(b)),u)

def framing(t):
    intake=ease(t,0,.8)*(1-ease(t,7.6,8.8))
    output=ease(t,ARC_START,ARC_TOP)*(1-ease(t,ARC_RETURN,DURATION))
    return intake,output

def letter(t):
    phase=tau*t/DURATION
    intake,output=framing(t)
    center=Vector((3.53*intake,-.48*intake-1.575*output+.025*sin(phase*3),0))
    rotation=Euler((-.155+.036*sin(phase*3),-.20*cos(phase*2-.46),0))
    scale=.069-.0335*intake-.0255*output
    return center,rotation,scale

def cell(k,t):
    center,rot,scale=letter(t)
    x,y=GRID[k]
    phase=tau*t/DURATION
    ripple=ease(t,8.4,9.5)*(1-ease(t,10.9,ARC_START))
    wave=sin(phase*6-.055*x-.044*y)
    v=Vector((x-304.5,129-y,0))
    v.rotate(rot)
    pos=center+scale*v
    pos.z+=scale*wave*(.65+3.4*ripple)
    rot.x+=.105*wave*ripple
    rot.y+=.17*ripple*cos(phase*6-.055*x-.044*y)
    # A chromatic wave moves from the receiving column to the right stem.
    u=(x-266.5)/76
    charge=ease(t,8.8+u,10.7+u*.7)*(1-ease(t,17.9,DURATION))
    tone=blend(TEAL,ICE,u).lerp(Vector(linear(CYAN)),charge*.78)
    tone=tone.lerp(Vector(linear('477D90')),(1-u)**4*(1-charge)*.55)
    # Attenuate highlights in the cyan pigment, not the white coat.
    tone=tone.lerp(Vector(linear('15ACCC')),framing(t)[1]*.80)
    return pos,rot,14.25*scale,tone

def cloud(i,t):
    batch=int(i in SECOND)
    _,move,arrival,*_=WINDOWS[batch]
    phase=tau*t/DURATION
    x,y=CLOUD[i]
    angle=i*2.39996+phase*2
    start=Vector((3.53+(x-304.5)*.0355,-.48+(129-y)*.0355,.27))
    start+=Vector((.052*cos(angle),.055*sin(angle),.39*sin(angle+.7)))
    pull=.075*ease(t,3.4,6) if batch else 0
    flight=ease(t,move,arrival)
    u=pull+(1-pull)*flight
    target=cell((0,2,6,10,13)[round((y-57)*4/107)],t)[0]
    # Keep the incoming helix attached to the left column as the camera
    # reframes the M. It must not fly across the empty output flank.
    if t<.8:
        # Open the cloud from a narrow band to the left of the moving M.
        # Its right edge follows the receiving stem even as the camera pans.
        opening=ease(t,0,.8)
        edge=1.471
        origin=-3.46+(edge+3.46)*opening
        start.x=origin+(start.x-edge)*(.40+.60*opening)
    if t>=7.6:
        start.x+=min(0,target.x-(3.53-38*.0355))
    pos=start.lerp(target,u)
    # A tapered helix in depth, tangential to the socket at both ends.
    turn=tau*u+i*.34
    radius=sin(pi*u)**2
    pos.y+=radius*.65*sin(turn)
    pos.z+=radius*(1.08+.75*cos(turn))
    pos.x+=.22*radius*sin(turn)
    turn_angle=sin(pi*u)
    rot=Euler((-.25+.24*sin(angle)+turn_angle*.78,
               .37*cos(angle)+turn_angle*.8,.38*sin(i*4+phase*3)+.27*turn_angle))
    vis=ease(t,.18*(i%5)/4,.77)*(1-ease(flight,.64,1))
    size=.384*(1+.058*sin(angle))*(1-.12*turn_angle)*vis
    tone=blend(CORAL,'FF8D77',ease(x,188,210))
    tone=tone.lerp(Vector(linear('A7B7BF')),ease(x,204,222))
    tone=tone.lerp(Vector(linear(SLATE)),ease(x,220,242))
    return pos,rot,size,tone.lerp(Vector(linear(TEAL)),u)

def arch(index,t):
    rung,side=divmod(index,2)
    u=rung/(RUNG_COUNT-1)
    # Draw both strands from the inner left gap to the right upright.
    # The whole curve grows together so the last pair never overtakes
    # the previous pair while the M moves into the lower part of the stage.
    rise=ease(t,ARC_START,ARC_TOP)
    retract=ease(t,ARC_RETURN,DURATION)
    amount=rise*(1-retract)
    if amount<=0:
        return None
    phase=tau*t/DURATION
    pulse=sin(phase*6-5*u)
    center,rot,scale=letter(t)
    start=center+Vector((-.32,18.75*scale,.12))
    # Bend a 41 degree chord with a quadratic Bezier. Advance a little
    # farther at each rung to leave room for the progressively larger cubes.
    v=(.018+.982*u)*amount
    dx=1.86*(1.08*v-.08*v*v)
    dy=1.57*(.55*v+.45*v*v)
    normal=Vector((-1.57*(.55+.90*v),1.86*(1.08-.16*v),0)).normalized()
    pos=start+Vector((dx,dy,.11+.105*pulse))
    pos+=normal*((side-.5)*(.155+.115*v)+.012*pulse)*amount
    rot.x+=.21*pulse
    rot.y+=.31*cos(phase*4-3*u)
    rot.z+=.17*sin(phase*5-3*u)
    size=(.078+.086*u)*amount*(1+.10*pulse)
    return pos,rot,size,blend('159FB9','08B7D8',.55+.36*pulse)

def exit_pose(index,t):
    batch,lane=divmod(index,3)
    release,read,fade,end=WINDOWS[batch][3:]
    if not release<t<end:
        return None
    phase=tau*t/DURATION
    flight=ease(t,release,read)
    retreat=ease(t,fade,end)
    visibility=flight*(1-retreat)
    # Travel upwards from the crest. During the hand-off the first trio
    # withdraws in depth as the second rises. No right-side ports.
    origin=sum((arch(i,t)[0] for i in range(2*RUNG_COUNT-2,2*RUNG_COUNT)),Vector())*.5
    dock=Vector((1.76,3.18-lane*.8415+.009*sin(phase*4),.68))
    pos=origin.lerp(dock,flight)
    turn=sin(pi*flight)
    pos.x+=.026*turn
    pos.z+=.38*turn-.40*retreat
    rot=Euler((-.20+.11*sin(phase*3+lane)+.27*turn,
               .27*cos(phase*3+lane)+.46*turn,
               .06*sin(phase*4+.7*lane)+.2*turn))
    size=.63*(.55+.45*flight)*(1-.18*retreat)
    color=blend('09AACE','0CB4D6',.45+.25*sin(phase*3+lane))
    return pos,rot,size,color,visibility

def label_points(index,t):
    if index<=2:
        anchors=[cloud(i,t)[0] for i in (1,14,23)]
    elif index==3:
        return []
    else:
        poses=[exit_pose((index-4)*3+lane,t) for lane in range(3)]
        assert all(p and p[4]==1 for p in poses)
        anchors=[p[0] for p in poses]
    return [[round(.5+p.x/WIDTH,6),round(.5-p.y/HEIGHT,6)] for p in anchors]

def place(pair,pose):
    block,rgb=pair
    if pose is None:
        block.hide_render=True
        return
    pos,rot,size,col=pose[:4]
    block.location=pos
    block.rotation_euler=rot
    block.hide_render=size<.001
    block.scale=(size,size,size*.72)
    rgb.default_value=col
    if options.sequence and len(pose)>4:
        block.active_material.node_tree.nodes['Release'].inputs[0].default_value=pose[4]

def isolate_contact(path,t):
    # Feather the transparent shadow catcher on the white cyclorama.
    import numpy as np
    img=bpy.data.images.load(str(path),check_existing=False)
    w,h=img.size
    pixels=np.empty((h,w,4),dtype=np.float32)
    img.pixels.foreach_get(pixels.ravel())
    y,x=np.ogrid[:h,:w]
    x=(x/w-.5)*WIDTH-letter(t)[0].x
    y=y/h*HEIGHT-HEIGHT/2
    center,_,scale=letter(t)
    foot=center.y-41*scale-.34
    shadow=.52*np.exp(-((x/(scale*48))**4+((y-foot)/.31)**2))
    shadow*=np.clip((WIDTH/2-np.abs(x+letter(t)[0].x))/.72,0,1)
    surface=np.ptp(pixels[:,:,:3],axis=2)
    floor=(y<-1.5)&(surface<.025)
    pixels[:,:,:3]=1-(1-pixels[:,:,:3])*np.where(floor,shadow,1)[:,:,None]
    # OIDN can leave stray 253/254 values at the boundary of empty film.
    pixels[:32,:,:3]=pixels[-32:,:,:3]=1
    pixels[:,:32,:3]=pixels[:,-32:,:3]=1
    img.pixels.foreach_set(pixels.ravel())
    img.save()
    bpy.data.images.remove(img)

def track(t):
    def xy(p):
        return [round(.5+p.x/WIDTH,6),round(.5-p.y/HEIGHT,6)]
    # The first and second groups use the same screen lanes. While reading
    # they follow the cloud slowly. On intake they ride the helix to the M.
    batches=[]
    for group,(enter,move,arrival,release,read,fade,end) in enumerate(WINDOWS):
        if enter<=t<arrival:
            batches.append(dict(group=group,kind='in',points=[
                xy(cloud(i,t)[0]) for i in (1,14,23)]))
        if release<t<end:
            batches.append(dict(group=group,kind='out',points=[
                xy(exit_pose(3*group+i,t)[0]) for i in range(3)]))
    return batches

def sequence():
    folder=REVIEW/'m-vortex-frames'
    folder.mkdir(exist_ok=True)
    frames=[]
    for frame in range(FRAMES):
        t=frame/FPS
        frames.append(track(t))
        if options.range and not options.range[0]<=frame<options.range[1]:
            continue
        path=folder/f'{frame:04}.png'
        if options.resume and path.is_file() and path.stat().st_size>0:
            continue
        # Restrict Cycles to occupied screen space, retaining margins for
        # the catcher. Alpha-over preserves the full white frame dimensions.
        left,right,top=6,-6,-4
        for fn,objects in groups:
            for i,pair in enumerate(objects):
                pose=fn(i,t)
                place(pair,pose)
                if pose and pose[2]>.001:
                    p,_,size=pose[:3]
                    left=min(left,p.x-size)
                    right=max(right,p.x+size)
                    top=max(top,p.y+size)
        r=scene.render
        r.border_min_x=max(0,.5+(left-.55)/WIDTH)
        r.border_max_x=min(1,.5+(right+.55)/WIDTH)
        r.border_max_y=min(1,.5+(top+.24)/HEIGHT)
        r.filepath=str(folder/'working.png')
        print(f'VORTEX {frame+1}/{FRAMES}',flush=True)
        bpy.ops.render.render(write_still=True)
        isolate_contact(r.filepath,t)
        Path(r.filepath).replace(path)
    meta=dict(fps=FPS,seconds=DURATION,windows=WINDOWS,frames=frames)
    (ROOT/'site/assets/header-m-anchors.json').write_text(
        json.dumps(meta,separators=(',',':'))+'\n',encoding='utf8',newline='\n')

def render(index):
    name,time=PILOTS[index-1]
    frame=round(time*FPS)
    t=frame/FPS
    for fn,objects in groups:
        for i,pair in enumerate(objects):
            place(pair,fn(i,t))
    coords=label_points(index,t)
    path=REVIEW/f'pilot-{name}.png'
    scene.render.filepath=str(path)
    bpy.ops.render.render(write_still=True)
    isolate_contact(path,t)
    return dict(name=name,frame=frame,points=coords)

scene=studio()
groups=[(fn,[cube(f'{fn.__name__} {i}') for i in range(len(points))])
        for fn,points in [(cell,GRID),(cloud,CLOUD),(arch,range(2*RUNG_COUNT)),(exit_pose,range(6))]]
if options.sequence:
    sequence()
else:
    for index in options.pilot:
        data=render(index)
        (REVIEW/f"pilot-{index}.json").write_text(json.dumps(data),encoding='utf8')

if not options.sequence and all((REVIEW/f'pilot-{i}.json').exists() for i in range(1,6)):
    pilots=[json.loads((REVIEW/f'pilot-{i}.json').read_text()) for i in range(1,6)]
    assert [shot['name'] for shot in pilots]==[name for name,_ in PILOTS]
    (REVIEW/'header-m-pilots.json').write_text(json.dumps(pilots,indent=2)+'\n',encoding='utf8')
