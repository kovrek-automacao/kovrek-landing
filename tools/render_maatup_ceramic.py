"""MaatUp. Blender 4.5 Cycles. Run after tools/maatup_signature.py."""
import bpy, argparse, sys, math
from pathlib import Path
from math import pi, sin, cos, tau, radians
import numpy as np
from mathutils import Vector, Euler
root=Path(__file__).resolve().parents[1]
out=root/'review/maatup-ceramica'
work=out/'work'
work.mkdir(exist_ok=True,parents=True)
ap=argparse.ArgumentParser()
ap.add_argument('--cuda',action='store_true')
ap.add_argument('--size',type=int,default=1200)
ap.add_argument('--samples',type=int,default=12)
ap.add_argument('--scene',choices=['mark','type','loop'],default='mark')
ap.add_argument('--night',action='store_true')
ap.add_argument('--save',action='store_true')
ap.add_argument('--start',type=int,default=0)
ap.add_argument('--stop',type=int,default=144)
args=ap.parse_args(sys.argv[sys.argv.index('--')+1:])
letters=args.scene=='type'
movie=args.scene=='loop'
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine='CYCLES'
sc.cycles.samples=args.samples
sc.cycles.use_denoising=not movie
sc.cycles.denoiser='OPENIMAGEDENOISE'
sc.cycles.max_bounces=5
sc.cycles.diffuse_bounces=1
sc.cycles.glossy_bounces=4
sc.cycles.sample_clamp_indirect=4
sc.cycles.adaptive_threshold=.012
sc.render.film_transparent=True
sc.render.resolution_x=args.size
sc.render.resolution_y=round(args.size*(.31 if letters else 2/3))
sc.render.resolution_percentage=100
sc.render.image_settings.file_format='PNG'
sc.render.image_settings.color_mode='RGBA'
sc.render.image_settings.color_depth='8'
sc.render.image_settings.compression=18
sc.render.use_persistent_data=True
sc.render.fps=24
sc.view_settings.view_transform='Khronos PBR Neutral'
sc.view_settings.look='None'
if args.cuda:
    pref=bpy.context.preferences.addons['cycles'].preferences
    pref.compute_device_type='CUDA'
    pref.refresh_devices()
    for device in pref.devices: device.use=device.type=='CUDA'
    if any(d.use for d in pref.devices): sc.cycles.device='GPU'
def lin(code):
    return np.array([((int(code[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4)])
def obj(name,data):
    item=bpy.data.objects.new(name,data)
    sc.collection.objects.link(item)
    return item
def aim(o,p):
    d=(Vector(p)-o.location).normalized()
    o.rotation_euler=(math.asin(d.y),math.atan2(-d.x,-d.z),0)
assembly=obj('MaatUp',None)
cam=sc.camera=obj('70 mm',bpy.data.cameras.new('70 mm'))
cam.data.lens=70
cam.data.dof.use_dof=False
yaw,pitch=(radians(-4),radians(4)) if letters else (radians(15),radians(10))
focus=(0,0,0) if letters else (-1.24,.98,0)
distance=(12.9 if letters else 17.56)*70/36
cam.location=Vector(focus)+distance*Vector((sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)))
cam.rotation_euler=(-pitch,yaw,0)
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
light('Fill',(4,1,7),5,5,125)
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
panel('Cut · vertical',(-3,1,7),.30,11,4.5,5)
panel('Silk · return',(-1,-5,2),13,.45,2.2,10)
def coat(name='Obsidian',edge=None,gain=1):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    tree=m.node_tree
    nodes=tree.nodes
    link=tree.links.new
    bs=nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=(*lin('111113'),1)
    bs.inputs['Roughness'].default_value=.12
    bs.inputs['Coat Weight'].default_value=.86
    bs.inputs['Coat Roughness'].default_value=.074
    bs.inputs['IOR'].default_value=1.52
    m.cycles.emission_sampling='NONE'
    if edge is None:
        v=nodes.new('ShaderNodeVertexColor')
        v.layer_name='Inlay'
        link(v.outputs[0],bs.inputs['Emission Color'])
    else:
        bs.inputs['Emission Color'].default_value=(*lin(edge),1)
    bs.inputs['Emission Strength'].default_value=gain*(1.85 if args.night else 1)
    return m
material=coat()
def mesh(name,verts,faces,colors):
    data=bpy.data.meshes.new(name)
    data.from_pydata(verts,[],faces)
    data.update()
    data.polygons.foreach_set('use_smooth',np.ones(len(data.polygons),dtype=bool))
    c=data.color_attributes.new(name='Inlay',domain='POINT',type='FLOAT_COLOR')
    c.data.foreach_set('color',np.c_[colors,np.ones(len(colors))].astype('f').ravel())
    data.materials.append(material)
    o=obj(name,data)
    o.parent=assembly
    return o

def unit(v):
    return v/np.linalg.norm(v,axis=-1,keepdims=True)
def blend(a,b,t):
    return (1-t)*a+t*b
def centerline():
    t=np.linspace(1.47,6.28,460)
    points=np.array([-4.00+.768*(np.sin(t)+2*np.sin(2*t)),
                     -.24-.715*(np.cos(t)-2*np.cos(2*t)),-.745*np.sin(3*t)]).T.tolist()
    for p in points:
        p[0]+=.27*p[2]
        p[1]+=.21*p[2]
    def bez(a,b,c,num=62):
        p=np.array([points[-1],a,b,c])
        t=np.linspace(0,1,num+1)[1:]
        points.extend((np.array([(1-t)**3,3*t*(1-t)**2,3*t*t*(1-t),t**3]).T@p).tolist())
    # The tail sweeps into a regular M. Tangency through both shoulders and the valley.
    bez((-2.30,.47,-1.17),(-2.12,-1.78,-.05),(-1.26,-1.78,0))
    bez((-.63,-1.78,0),(-.30,-1.43,0),(-.30,-.94,0))
    bez((-.30,-.36,0),(-.30,.54,0),(-.30,1.04,0))
    bez((-.30,1.66,0),(.31,1.84,0),(.68,1.29,0))
    bez((.93,.927,0),(1.21,.47,0),(1.46,.10,0))
    bez((1.692,-.244,0),(2.108,-.244,0),(2.34,.10,0))
    bez((2.59,.47,0),(2.87,.927,0),(3.12,1.29,0))
    bez((3.49,1.84,0),(4.1,1.66,0),(4.1,1.04,0))
    bez((4.1,.36,0),(4.1,-.48,0),(4.1,-1.25,0))
    bez((4.1,-1.98,0),(3.86,-2.02,-.94),(3.86,-1.34,-.94))
    bez((3.86,-.57,-.94),(3.85,.12,-.94),(3.99,.69,-.94))
    bez((4.13,1.26,-.94),(4.46,1.60,-.83),(4.93,2.02,-.66))
    return np.array(points)
path=centerline()
def tube():
    # Parallel transport keeps one circular profile through tight turns, including inflections.
    t=unit(np.gradient(path,axis=0))
    normal=[unit(np.cross(t[0],[0,0,1]))]
    for v in t[1:]:
        n=normal[-1]
        normal.append(unit(n-n.dot(v)*v))
    n=np.array(normal)
    b=np.cross(t,n)
    steps=84
    phi=np.arange(steps)*tau/steps
    normals=n[:,None,:]*np.cos(phi)[None,:,None]+b[:,None,:]*np.sin(phi)[None,:,None]
    r=.353
    verts=path[:,None,:]+normals*r
    # Light is confined to the interior of the bends and the inward flanks of the M.
    curvature=unit(np.gradient(t,axis=0)+np.array([0.,0.,1.e-10]))
    x=path[:,0]
    inner=curvature.copy()
    for j in range(440,len(path)):
        x0,y0,z0=t[j]
        M=unit(np.array([y0,-x0,.36]))
        inner[j]=blend(inner[j],M,np.clip((j-440)/22,0,1))
    for j in range(22):
        inner=np.concatenate(([inner[0]],(inner[:-2]+2*inner[1:-1]+inner[2:])/4,[inner[-1]]))
    inside=(normals*unit(inner)[:,None,:]).sum(2)
    f=np.clip((inside-.52)/.48,0,1)
    edge=np.exp(-((inside-.858)/.086)**2)
    glow=(.83*f**3+.27*edge+.002)
    hues=np.array([lin(c) for c in ['FF5A4E','FF5A4E','AF6953','338B9D','00BDE5','00BDE5']])
    rgb=np.stack([np.interp(x,[-6,-3,-1.56,-.27,1.44,5],h) for h in hues.T],axis=1)
    view=unit(np.array(cam.location)-verts)
    grazing=(1-np.abs((view*normals).sum(2)))**5
    colors=(glow+.069*grazing)[:,:,None]*rgb[:,None,:]
    # Round the terminal with the same topology and pigment as the sweep.
    arc=np.linspace(0,pi/2-.0001,29)[1:,None,None]
    cap=path[-1]+r*(np.sin(arc)*t[-1]+np.cos(arc)*normals[-1])
    verts=np.concatenate([verts,cap])
    colors=np.concatenate([colors,colors[-1]*np.cos(arc)**2+.003*rgb[-1]*np.sin(arc)**2])
    ids=np.arange((len(verts)-1)*steps).reshape(-1,steps)
    nxt=np.roll(ids,-1,axis=1)
    faces=np.stack([ids,nxt,nxt+steps,ids+steps],axis=2).reshape(-1,4).tolist()
    faces.extend([list(range(steps-1,-1,-1)),list(range((len(verts)-1)*steps,len(verts)*steps))])
    ob=mesh('01 · fio contínuo',verts.reshape(-1,3),faces,colors.reshape(-1,3))
    return ob
def block(name,position,size,rotation,color,hot=.55,face=-1):
    # A continuous bevel and a bright inward-facing enamel surface.
    bpy.ops.mesh.primitive_cube_add(size=1)
    o=bpy.context.object
    o.name=name
    bevel=o.modifiers.new('Ceramic fillet','BEVEL')
    bevel.segments=10
    bevel.width=.165
    bevel.harden_normals=True
    bpy.ops.object.modifier_apply(modifier=bevel.name)
    for p in o.data.polygons: p.use_smooth=True
    mod=o.modifiers.new('Plane normals','WEIGHTED_NORMAL')
    mod.keep_sharp=True
    o.parent=assembly
    o.location=position
    o.scale=(size,)*3
    o.rotation_euler=rotation
    data=o.data
    data.materials.append(material)
    attr=data.color_attributes.new(name='Inlay',domain='POINT',type='FLOAT_COLOR')
    for p in data.vertices:
        a,b,c=p.co
        q=np.clip((a*face-.255)/.23,0,1) if face else 0
        value=hot*(q+.11*max(0,-b*2)**5+.006) if face else hot
        attr.data[p.index].color=(*lin(color)*value,1)
    return o

# Separate phases of the knot. The first cube encloses the beginning of the tube.
scatter=[
    (path[0],.83,(-.31,-.38,.11)),
    ((-6.34,.70,.69),.43,(-.4,-.36,.33)),
    ((-6.92,-.30,.35),.57,(-.28,-.37,-.24)),
    ((-6.97,1.91,-.55),.32,(-.23,-.37,.18)),
    ((-7.42,.84,-.17),.24,(.25,-.45,.29)),
    ((-6.8,-1.38,.05),.32,(-.45,-.45,.28)),
    ((-5.64,1.54,.38),.58,(-.18,-.16,-.24)),
    ((-5.23,-.21,.93),.79,(-.18,-.52,.15)),
    ((-2.13,1.54,.02),.43,(-.37,-.5,.26)),
]
def populate():
    tube()
    cloud=[block('02 · coral %02d'%i,p,d,rot,'FF5A4E',.92,1) for i,(p,d,rot) in enumerate(scatter)]
    ladder=[]
    for i,t in enumerate([.292,.408,.534,.684]):
        p=(4.93+1.65*t-.65*t*t,2.02+1.25*t+.52*t*t,-.66+.52*t)
        d=.102+.105*t
        ladder.append(block('03 · subida %d'%i,p,d,(-.14,.26,.05),'00BDE5',.52,0))
    result=block('04 · resultado',(5.93,3.79,-.14),.77,(-.14,-.085,.09),'00BDE5',.93,0)
    return cloud,ladder,result


def lettering():
    from mathutils import Matrix
    bpy.ops.import_curve.svg(filepath=str(out/'maatup-wordmark-flat.svg'))
    glyphs=[o for o in sc.objects if o.type=='CURVE']
    bpy.context.view_layer.update()
    points=np.array([tuple(o.matrix_world@Vector(v)) for o in glyphs for v in o.bound_box])
    center=Vector((points.min(0)+points.max(0))/2)
    scale=11.7/np.ptp(points[:,0])
    sc.objects['Fill'].data.energy=26
    sc.objects['Cut · vertical'].hide_render=True
    panel('Signature · silk',(0,0,6),23,9,3.8 if args.night else .39)
    # Broad, slanted highlight in the reflective lettering for graphite surfaces.
    if args.night:
        card=sc.objects['Signature · silk']
        tree=card.data.materials[0].node_tree
        uv=tree.nodes.new('ShaderNodeTexCoord')
        dot=tree.nodes.new('ShaderNodeVectorMath')
        dot.operation='DOT_PRODUCT'
        dot.inputs[1].default_value=(1,.37,0)
        tree.links.new(uv.outputs['Generated'],dot.inputs[0])
        ramp=tree.nodes.new('ShaderNodeValToRGB')
        tree.links.new(dot.outputs[1],ramp.inputs[0])
        ramp.color_ramp.interpolation='EASE'
        ramp.color_ramp.elements[0].color=(.30,.32,.34,1)
        for p,val in [(.18,.35),(.27,1),(.44,.29),(.63,.87),(.74,.39),(.95,.9)]:
            ramp.color_ramp.elements.new(p).color=(val,val,val,1)
        tree.links.new(ramp.outputs[0],tree.nodes.get('Emission').inputs[0])
        tree.nodes.get('Emission').inputs[1].default_value=9.0
    panel('Signature · return',(-3.5,3,5),1.72,16,1.05 if args.night else .36,29)
    graphite=coat('Graphite','111113',0)
    if args.night:
        graphite.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(*lin('37373B'),1)
    edge=coat('Turquoise','00BDE5',1.06)
    bpy.ops.object.select_all(action='DESELECT')
    for i,o in enumerate(glyphs):
        o.data.transform(Matrix.Scale(scale,4)@Matrix.Translation(-center)@o.matrix_world)
        o.matrix_world=Matrix.Identity(4)
        for spline in o.data.splines:
            for p in spline.bezier_points: p.radius=1
        o.data.resolution_u=22
        o.data.dimensions='2D'
        o.data.fill_mode='BOTH'
        o.data.extrude=.076
        o.data.bevel_depth=.034
        o.data.bevel_resolution=6
        o.data.materials.clear()
        o.data.materials.append(graphite)
        o.data.materials.append(edge)
        o.select_set(True)
        bpy.context.view_layer.objects.active=o
        bpy.ops.object.convert(target='MESH')
        o=bpy.context.object
        o.name='MaatUp · '+str(i+1)
        for p in o.data.polygons:
            x,y,z=p.normal
            p.material_index=int(.38<z<.84 and y<.5)
            p.use_smooth=abs(z)<.9999
        o.select_set(False)
        o.parent=assembly
    bpy.context.view_layer.update()


def save_render(file):
    sc.render.filepath=str(file)
    bpy.ops.render.render(write_still=True)
if not letters:
    cloud,ladder,result=populate()
else:
    lettering()
suffix='-dark' if args.night else ''
kind='wordmark' if letters else 'symbol'
if args.save:
    bpy.ops.wm.save_as_mainfile(filepath=str(work/(kind+suffix+'.blend')),compress=True)
if not movie:
    save_render(work/(kind+suffix+'.png'))

else:
    dest=work/'sequence'
    dest.mkdir(exist_ok=True)
    course=path[353:1004]
    distances=np.r_[0,np.cumsum(np.linalg.norm(np.diff(course,axis=0),axis=1))]
    bead=block('05 · organização',course[0],.83,(0,0,0),'FF5A4E',.8,-1)
    second=block('06 · fluxo',course[0],.83,(0,0,0),'FF5A4E',.8,-1)
    gains=np.array([c.color[0] for c in bead.data.color_attributes['Inlay'].data])
    sc.cycles.max_bounces=3
    sc.cycles.glossy_bounces=3
    def ease(u):
        u=np.clip(u,0,1)
        return u*u*(3-2*u)
    for frame in range(args.start,args.stop):
        phase=tau*frame/144
        assembly.rotation_euler=(.045*sin(phase),.10*sin(phase-.5),.018*sin(phase+.47))
        for i,o in enumerate(cloud):
            if i in (0,7): continue
            p,size,r=scatter[i]
            u=phase+i*1.47
            o.location=Vector(p)+Vector((.129*sin(u),.087*cos(u),.142*sin(u+.71)))
            o.rotation_euler=(r[0]+.27*sin(u),r[1]+.21*cos(u),r[2]+.16*sin(u+.25))
        for step,bead in enumerate([bead,second]):
            enamel=bead.data.color_attributes['Inlay'].data
            t=ease((frame/144-.045-.224*step)/.695)
            point=np.array([np.interp(t*distances[-1],distances,k) for k in course.T])
            k=ease(t/.09)*ease((1-t)/.098)
            bead.location=point+np.array([0,0,.135*k])
            bead.scale=((.884-.064*step)*k+.001,)*3
            bead.rotation_euler=(-.29+.12*sin(t*tau),-.22+.3*cos(t*tau),.08+.74*sin(t*tau))
            tint=blend(lin('FF5A4E'),lin('00BDE5'),ease((point[0]+2.45)/3.7))
            enamel.foreach_set('color',np.c_[gains[:,None]*tint,np.ones(len(gains))].astype('f').ravel())
            bead.data.update()
        lift=.5-.5*cos(phase-1.65)
        result.location=(5.87+.17*lift,3.63+.58*lift,-.14)
        result.rotation_euler=(-.22+.29*sin(phase),-.085-.24*cos(phase),.19*sin(phase))
        for i,o in enumerate(ladder):
            v=[.292,.408,.534,.684][i]+.036*sin(phase*2-i*.49)
            o.location=(4.93+1.65*v-.65*v*v,2.02+1.25*v+.52*v*v+(.58*lift-.16)*v,-.66+.52*v)
            o.scale=((.102+.105*v)*(1+.12*cos(phase*2-i*.49)),)*3
        save_render(dest/('%04d.png'%frame))
