"""Blender 4.5 · MaatUp · ceramic continuous shot. Frames 0-479 at 30 fps."""
import bpy, argparse, sys, math, json
from math import pi, sin, cos, tau, radians
from mathutils import Vector, Euler
from bpy_extras.object_utils import world_to_camera_view
from pathlib import Path
import numpy as np
root=Path(__file__).resolve().parents[1]
work=root/'review/hero-ceramic'
work.mkdir(exist_ok=True,parents=True)
ap=argparse.ArgumentParser()
ap.add_argument('--cuda',action='store_true')
ap.add_argument('--size',type=int,default=1920)
ap.add_argument('--samples',type=int,default=256)
ap.add_argument('--night',action='store_true')
ap.add_argument('--rim-pass',action='store_true')
ap.add_argument('--track',action='store_true')
ap.add_argument('--frames',type=int,nargs='+')
ap.add_argument('--save',action='store_true')
ap.add_argument('--start',type=int,default=0)
ap.add_argument('--stop',type=int,default=480)
args=ap.parse_args(sys.argv[sys.argv.index('--')+1:])
letters=movie=False
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine='CYCLES'
sc.cycles.samples=args.samples
sc.cycles.use_denoising=not movie
sc.cycles.denoising_input_passes='RGB_ALBEDO'
sc.cycles.denoising_prefilter='NONE'
sc.cycles.denoiser='OPENIMAGEDENOISE'
sc.cycles.max_bounces=3
sc.cycles.diffuse_bounces=1
sc.cycles.glossy_bounces=3
sc.cycles.sample_clamp_indirect=4
sc.cycles.adaptive_threshold=.29
sc.render.film_transparent=True
sc.render.resolution_x=args.size
sc.render.resolution_y=round(args.size*(.31 if letters else 2/3))
sc.render.resolution_percentage=100
sc.render.image_settings.file_format='PNG'
sc.render.image_settings.color_mode='RGBA'
sc.render.image_settings.color_depth='8'
sc.render.image_settings.compression=6
sc.render.use_persistent_data=True
sc.render.fps=30
sc.render.use_motion_blur=True
sc.render.motion_blur_shutter=.31
sc.frame_start=0
sc.frame_end=479
sc.cycles.adaptive_min_samples=1
sc.cycles.use_adaptive_sampling=True
sc.view_settings.view_transform='AgX'
sc.view_settings.look='AgX - Medium High Contrast'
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
    glow=(.89*f**3+.29*edge+.001)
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
    return ob,inside,rgb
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


def smooth(t,a=0,b=1):
    x=min(1.,max(0.,(t-a)/(b-a)))
    return x*x*(3-2*x)
def curve(name,P):
    data=bpy.data.curves.new(name,'CURVE')
    data.dimensions='3D'
    data.resolution_u=4
    spline=data.splines.new('BEZIER')
    spline.bezier_points.add(len(P)-1)
    for p,co in zip(spline.bezier_points,P):
        p.co=co
        p.handle_left_type=p.handle_right_type='AUTO'
    o=obj(name,data)
    o.hide_render=True
    return o
def graph(o):
    g=bpy.data.node_groups.new(o.name,'GeometryNodeTree')
    for d in ('INPUT','OUTPUT'):
        g.interface.new_socket(name='Geometry',in_out=d,socket_type='NodeSocketGeometry')
    o.modifiers.new('Flow','NODES').node_group=g
    def node(kind,x,y):
        n=g.nodes.new(kind)
        n.location=(x,y)
        return n
    return node,g.links.new,node('NodeGroupInput',-1100,450),node('NodeGroupOutput',760,450)
def drive(o,guide):
    node,link,src,end=graph(o)
    info=node('GeometryNodeObjectInfo',-850,0)
    info.inputs['Object'].default_value=guide
    sample=node('GeometryNodeSampleCurve',-525,0)
    link(info.outputs['Geometry'],sample.inputs['Curves'])
    move=node('GeometryNodeTransform',-210,410)
    link(src.outputs[0],move.inputs[0])
    link(sample.outputs['Position'],move.inputs['Translation'])
    link(move.outputs[0],end.inputs[0])
    return sample.inputs['Factor'],move.inputs['Scale'],move.inputs['Rotation']
def project(p):
    v=world_to_camera_view(sc,cam,Vector(p))
    return [round(v.x,6),round(1-v.y,6)]
def wide(x,y,z=0):
    return np.array(Vector(focus)+cam.rotation_euler.to_matrix()@Vector(((x-.5)*17.56,(.5-y)*17.56*2/3,z)))
# Optical centre follows the pulse without rotating the artwork or cropping the outlet.
base=cam.location.copy()
camera_keys=[(0,0,0,0),(4.7,-.48,-.31,2.88),(7.25,-.13,-.44,4.36),
             (10.96,1.14,.36,3.67),(14.36,0,0,0),(479/30,0,0,0)]
for sec,x,y,z in camera_keys:
    cam.location=base+cam.rotation_euler.to_matrix()@Vector((x,y,-z))
    cam.keyframe_insert(data_path='location',frame=round(sec*30))
for fc in cam.animation_data.action.fcurves:
    for pt in fc.keyframe_points:
        pt.interpolation='BEZIER'
        pt.handle_left_type=pt.handle_right_type='AUTO_CLAMPED'
cam.data.dof.use_dof=True
cam.data.dof.aperture_blades=8
# Swept circular fillet on the studio Bezier spine. Use arc length, not control point index.
spine=curve('Spine',path)
bpy.context.view_layer.update()
path=np.array([v.co[:] for v in spine.data.splines[0].bezier_points])
arc=np.r_[0,np.cumsum(np.linalg.norm(np.diff(path,axis=0),axis=1))]
wire,inside,rgb=tube()
bpy.ops.mesh.primitive_uv_sphere_add(segments=64,ring_count=32,radius=.354,location=path[0])
mouth=bpy.context.object
mouth.data.materials.append(coat('Coral intake','FF5A4E',.11))
for f in mouth.data.polygons:f.use_smooth=True
N=len(path)
def attr(data,name,values):
    a=data.attributes.new(name,'FLOAT','POINT')
    a.data.foreach_set('value',np.asarray(values,dtype='f').ravel())
attr(wire.data,'distance',np.repeat(np.r_[arc,[arc[-1]]*28],84))
# Three soft, elongated slugs. Geometry Nodes stores the travelling field on the tube itself.
node,link,src,end=graph(wire)
def calc(mode,a,b,x,y):
    n=node('ShaderNodeMath',x,y)
    n.operation=mode
    for k,v in enumerate([a,b]):
        if isinstance(v,(int,float)):n.inputs[k].default_value=v
        else:link(v,n.inputs[k])
    return n.outputs[0]
dist=node('GeometryNodeInputNamedAttribute',-1150,0)
dist.data_type='FLOAT'
dist.inputs['Name'].default_value='distance'
heads=[]
for i in range(3):
    head=node('ShaderNodeValue',-930,-300*i)
    heads.append(head.outputs[0])
    diff=calc('SUBTRACT',dist.outputs[0],heads[-1],-735,-300*i)
    v=calc('ABSOLUTE',diff,0,-555,-300*i)
    field=v if i==0 else calc('MINIMUM',field,v,-505+190*i,80)
write=node('GeometryNodeStoreNamedAttribute',430,400)
write.data_type='FLOAT'
write.inputs['Name'].default_value='slug'
link(src.outputs[0],write.inputs[0])
link(field,write.inputs['Value'])
link(write.outputs[0],end.inputs[0])
# The illuminated vein follows the front inner wall, with a fine hot core and a soft tail.
palette=np.array([lin(c) for c in ['FF5A4E','AF6953','338B9D','00BDE5','00BDE5']])
pigment=np.array([np.interp(arc/arc[-1],[0,.34,.52,.69,1],v) for v in palette.T]).T
channel=(.31+7.4*np.exp(-((inside-.62)/.174)**2)+.79*np.maximum(inside,0)**3)
c=wire.data.color_attributes.new(name='Vein',type='FLOAT_COLOR',domain='POINT')
tone=np.concatenate([channel[:,:,None]*pigment[:,None,:],np.zeros((28,84,3))]).reshape(-1,3)
c.data.foreach_set('color',np.c_[tone,np.ones(len(tone))].astype('f').ravel())
m=material.copy()
wire.data.materials[0]=m
tree=m.node_tree
nodes=tree.nodes
L=tree.links.new
bs=nodes.get('Principled BSDF')
a=nodes.new('ShaderNodeAttribute')
a.attribute_name='slug'
fade=nodes.new('ShaderNodeMapRange')
fade.interpolation_type='SMOOTHERSTEP'
fade.inputs[2].default_value=1.57
fade.inputs[3].default_value=1
fade.inputs[4].default_value=0
L(a.outputs['Fac'],fade.inputs[0])
vein=nodes.new('ShaderNodeVertexColor')
vein.layer_name='Vein'
add=nodes.new('ShaderNodeMixRGB')
add.blend_type='ADD'
L(fade.outputs[0],add.inputs[0])
L(bs.inputs['Emission Color'].links[0].from_socket,add.inputs[1])
L(vein.outputs[0],add.inputs[2])
L(add.outputs[0],bs.inputs['Emission Color'])
# Ease the material into and out of the tube. Mid-course velocity is constant.
enter=[.06,1.04,2.01]
absorb=[4.,4.96,5.92]
exit_at=[11.,11.96,12.92]
land=[11.96,12.92,13.88]
queue=[(.255,.356),(.219,.508),(.235,.698)]
incoming=[]
for i,(x,y) in enumerate(queue):
    p=wide(x,y,1.23)
    feed=curve('Feed %d'%i,[wide(.01,y+.04,1.0),wide(.128,y-.018,1.39),p,
        p+[.61,-.16,.36],[-4.82,-.36-.29*i,1.63],[-3.74,-1.63,1.25],path[0]])
    cube=block('Intake %d'%i,(0,0,0),1,(0,0,0),'FF5A4E',1.1,1)
    driver=drive(cube,feed)
    # Arc fractions to the holding point are computed on the evaluated Bezier guide.
    temp=feed.to_mesh()
    points=np.array([v.co[:] for v in temp.vertices])
    feed.to_mesh_clear()
    d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(points,axis=0),axis=1))]
    hold=d[np.argmin(np.linalg.norm(points-p,axis=1))]/d[-1]
    incoming.append((cube,driver,hold))
flecks=[]
for i,(x,y,s) in enumerate([(.34,.363,.31),(.322,.467,.34),(.41,.455,.24),(.307,.63,.3),(.445,.699,.36),(.283,.57,.25)]):
    flecks.append((block('Satellite %d'%i,(0,0,0),s,(0,0,0),'FF5A4E',.91,1),wide(x,y,.14),s))

# Solve the isosurface of two moving metaballs along each ray. Reuse this topology
# as it cools to a rounded supercube, avoiding remesher flicker and surface swaps.
solids=[]
for i in range(3):
    bpy.ops.mesh.primitive_cube_add(size=2)
    ball=bpy.context.object
    ball.name='Condensation %d'%i
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.subdivide(number_cuts=21)
    bpy.ops.object.mode_set(mode='OBJECT')
    data=ball.data
    dirs=unit(np.array([v.co[:] for v in data.vertices]))
    col=data.color_attributes.new(name='Inlay',type='FLOAT_COLOR',domain='POINT')
    for j,d in enumerate(dirs):
        col.data[j].color=(*lin('00BDE5')*(1.22+.48*d[1]+.16*d[2]),1)
    for f in data.polygons:f.use_smooth=True
    data.materials.append(material)
    solids.append(ball)
def remesh(o,u):
    if u<=0: return
    axis=np.array([-.68,-.73,0])
    q=(dirs@axis)[:,None]
    low=np.ones_like(q)*.77
    high=np.ones_like(q)*2.05
    gap=.88*(1-smooth(u,.19,.59))
    for _ in range(12):
        mid=(low+high)*.5
        density=.88/mid**2+.31/(mid**2+gap**2-2*gap*mid*q+.012)
        low=np.where(density>1,mid,low)
        high=np.where(density>1,high,mid)
    rounded=(np.sum(dirs**10,axis=1,keepdims=True))**(-1/10)
    vertices=dirs*blend(low*.87,rounded,smooth(u,.31,.84))
    o.data.vertices.foreach_set('co',vertices.astype('f').ravel())
    o.data.update()
grains=[]
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=1)
grain=bpy.context.object
grain.data.materials.append(coat('Residue','00BDE5',.9))
for j in range(57):
    grains.append(obj('Dust',grain.data))
bpy.data.objects.remove(grain,do_unlink=True)
def state(frame):
    sc.frame_set(frame)
    t=frame/30
    cam.data.dof.aperture_fstop=95-91*smooth(t,4,7.1)*(1-smooth(t,7.45,10.93))
    cam.data.dof.focus_distance=(cam.location-Vector((0,0,0))).length
    for i,h in enumerate(heads):
        h.default_value=(t-absorb[i])*arc[-1]/7
    for j,(o,p,s) in enumerate(flecks):
        k=smooth(t,enter[j%3]+.19,.95+enter[j%3])
        r=smooth(t,absorb[j%3]-.98,absorb[j%3]-.13)
        o.hide_render=k==0 or r==1
        o.location=blend(p+np.array([-.83*(1-k),.095*sin(t*1.52+j),.16*cos(j+t)]),path[0],r)
        o.rotation_euler=(-.3+.16*sin(t+j),-.39+.19*cos(t-j),.2*sin(t*1.24+j))
        o.scale=(max(.0001,s*k*(1-r)),)*3
    for i,(o,(factor,scale,rot),hold) in enumerate(incoming):
        u=t-enter[i]
        k=smooth(u,0,1.16)
        m=smooth(t,absorb[i]-.92,absorb[i]+.03)
        o.hide_render=u<=0 or t>=absorb[i]+.14
        factor.default_value=hold*(k+.018*sin(8*(u-1))*math.exp(-max(0,u-1)*5)*k+.009*sin(t*3+i)*k)*(1-m)+m
        scale.default_value=(max(.0001,.736*smooth(u,0,.79)*(1-smooth(t,absorb[i]-.33,absorb[i]+.14))),)*3
        rot.default_value=(-.21+.14*sin(t+i),-.56+.21*cos(t+i),.19*sin(t*1.83+i)+m*.71)
    sc.view_layers[0].update()
    dg=bpy.context.evaluated_depsgraph_get()
    entry=[]
    for o,_,_ in incoming:
        if o.hide_render:entry.append(None)
        else:
            bounds=o.evaluated_get(dg).bound_box
            entry.append(project((Vector(bounds[0])+Vector(bounds[6]))*.5))
    solved=[]
    for i,b in enumerate(solids):
        u=max(0,min(1,(t-exit_at[i])/.96))
        dissolve=smooth(t,14.84+.065*(2-i),15.59+.065*(2-i))
        b.hide_render=u==0 or dissolve==1
        if b.hide_render:
            solved.append(None)
            continue
        e=smooth(u)
        target=wide(.929,.33-.084*i,-.48)
        bump=sin(pi*e)
        b.location=blend(path[-1],target,e)+np.array([.17-.55*i,.52+.43*i,.36])*bump
        b.location.y+=.28*dissolve
        b.rotation_euler=(-.094+.23*bump,-.243+.61*bump,-.16*bump)
        b.scale=(.448*smooth(u,0,.56)*(1-dissolve)+.0001,)*3
        remesh(b,u)
        solved.append(project(b.location))
    for j,p in enumerate(grains):
        i=j%3
        u=smooth(t,14.91+.066*(2-i)+.08*sin(j),15.89+.078*cos(j))
        p.hide_render=u==0 or u==1
        if p.hide_render:continue
        p.location=wide(.929,.33-.084*i,-.48)+np.array([(.23+.44*u)*sin(7.87*j),u*(.95+.36*sin(j*2.1))+.29*sin(j*4.2),.46*cos(j)])
        p.scale=(.048*sin(pi*u)**1.5,)*3
    return dict(t=round(t,5),problems=entry,solutions=solved,
        accents=[None if o.hide_render else project(o.location) for o,_,_ in flecks],
        floor=[project((x,y,0)) for x,y in [(-4,-2.24),(-1.26,-2.23),(4.1,-2.24)]])
dest=work/'rim' if args.rim_pass else work/('tracking' if args.track else ('tests' if args.frames else 'frames'))
dest.mkdir(exist_ok=True)
for frame in (args.frames or range(args.start,args.stop)):
    name=dest/f'{frame:04d}'
    if not args.frames and name.with_suffix('.png').exists():continue
    p=state(frame)
    print('STAGE',frame,p,flush=True)
    name.with_suffix('.json').write_text(json.dumps(p))
    if args.track: continue
    sc.render.use_border=True
    sc.render.border_min_x=.0 if frame<183 else .06
    sc.render.border_max_x=.998
    sc.render.border_max_y=.80 if frame<330 else .968
    sc.render.border_min_y=.04
    if args.rim_pass:
        sc.render.border_min_x=.055
        sc.render.border_max_x=.18
        sc.render.border_min_y=.115
        sc.render.border_max_y=.66
    sc.render.filepath=str(name.with_suffix('.png'))
    bpy.ops.render.render(write_still=True)
if args.save:
    bpy.ops.wm.save_as_mainfile(filepath=str(work/'hero.blend'),compress=True)
