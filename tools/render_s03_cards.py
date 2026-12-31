"""MaatUp | Vitrine panorâmica · Blender 4.5.
blender -b --factory-startup --python-exit-code 1 -P tools/render_s03_cards.py -- --cuda
"""
import argparse
import sys
import bpy
from math import cos, sin, pi, radians
from mathutils import Vector
from pathlib import Path

root = Path(__file__).resolve().parents[1]
args = argparse.ArgumentParser()
args.add_argument('--cuda', action='store_true')
args.add_argument('--cards', nargs='+', help='IDs to render (default: all)')
args.add_argument('--pilot', choices=['01','02'], help='Single study in review/s03-pilot')
args.add_argument('--samples', type=int, default=40)
args.add_argument('--output', type=Path, default=None)
opts = args.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
opts.output = opts.output or (root/'review/s03-pilot' if opts.pilot else root/'site/assets/s03')
opts.output.mkdir(exist_ok=True, parents=True)

gpu = False
if opts.cuda:
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'CUDA'
    prefs.refresh_devices()
    for device in prefs.devices:
        device.use = device.type == 'CUDA'
        gpu |= device.use

def linear(hexcode):
    return tuple(((int(hexcode[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4))

def satin(name, code, metal=0, rough=.35, glass=0, coat=.42, emit=0, grain=0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    tree = mat.node_tree
    shader = tree.nodes.get('Principled BSDF')
    color = (*linear(code),1)
    for key, value in {
        'Base Color':color, 'Metallic':metal, 'Roughness':rough,
        'Transmission Weight':glass, 'IOR':1.47, 'Specular IOR Level':.55,
        'Coat Weight':coat, 'Coat Roughness':.19,
        'Emission Color':color, 'Emission Strength':emit
    }.items():
        shader.inputs[key].default_value = value
    if grain:
        noise = tree.nodes.new('ShaderNodeTexNoise')
        noise.inputs['Scale'].default_value = 94
        noise.inputs['Detail'].default_value = 3
        tree.links.new(tree.nodes.new('ShaderNodeTexCoord').outputs['Object'], noise.inputs['Vector'])
        bump = tree.nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value = grain
        bump.inputs['Distance'].default_value = .012
        tree.links.new(noise.outputs['Fac'], bump.inputs['Height'])
        tree.links.new(bump.outputs[0], shader.inputs['Normal'])
    return mat

def aim(obj,target):
    obj.rotation_euler = (Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()

def light(name, pos, target, size, power, tint):
    data = bpy.data.lights.new(name,'AREA')
    data.energy = power
    data.color = linear(tint)
    data.shape = 'RECTANGLE'
    data.size, data.size_y = size
    obj = bpy.data.objects.new(name,data)
    bpy.context.collection.objects.link(obj)
    obj.location = pos
    aim(obj,target)

def studio(name,pos,target,lens,*,warm=580,overhead=245):
    scene = bpy.data.scenes.new(name)
    bpy.context.window.scene = scene
    scene.world = bpy.data.worlds.new('Dark studio')
    scene.world.color = (.042,.045,.064)
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'GPU' if gpu else 'CPU'
    scene.render.resolution_x, scene.render.resolution_y = 900,1200
    scene.render.resolution_percentage = 100
    scene.render.image_settings.color_mode = 'RGB'
    scene.cycles.samples = opts.samples
    scene.cycles.use_denoising = True
    scene.cycles.denoiser = 'OPENIMAGEDENOISE'
    scene.cycles.max_bounces = 12
    scene.cycles.transmission_bounces = 9
    scene.cycles.diffuse_bounces = 5
    scene.cycles.sample_clamp_indirect = 5
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.view_settings.exposure = -.38
    bpy.ops.object.camera_add(location=pos)
    cam = scene.camera = bpy.context.object
    cam.data.lens = lens
    aim(cam,target)
    light('Warm strip',(-4,1,5.6),(0,0,1.6),(.65,5.8),warm,'FF9967')
    light('Steel rim',(4.6,2.6,5.4),(0,0,2),(1.5,5.2),645,'92BBE5')
    light('Overhead',(-1,-3,8),(0,0,1),(5,3.5),overhead,'FFEBDB')
    return scene

def finish(obj,mat,width):
    obj.data.materials.append(mat)
    if width:
        bevel = obj.modifiers.new('Soft cut','BEVEL')
        bevel.width = width
        bevel.segments = 5
        bevel.harden_normals = True
        obj.modifiers.new('Flat faces','WEIGHTED_NORMAL').keep_sharp = True
    return obj

def block(name,pos,dims,mat,width=.012):
    bpy.ops.mesh.primitive_cube_add(location=pos,size=1)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = dims
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    return finish(obj,mat,width)

def panel(name,vertices,faces,mat,width):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices,[],faces)
    mesh.update()
    obj = bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj)
    return finish(obj,mat,width)

def profile():
    # Cubic contour, top crown to tip, mirrored about the local vertical.
    anchors = [(0,1.80),(.20,1.8),(.49,1.49),(1.42,1.30),
               (1.60,1.26),(1.61,1.2),(1.61,1.05),
               (1.61,-.36),(1.41,-1.10),(.16,-1.83),
               (.075,-1.88),(.04,-1.89),(0,-1.89)]
    pts=[]
    for i in range(0,len(anchors)-1,3):
        a,b,c,d=map(Vector,anchors[i:i+4])
        for j in range(24):
            t=j/24
            pts.append(a*(1-t)**3+b*3*t*(1-t)**2+c*3*t*t*(1-t)+d*t**3)
    return pts+[anchors[-1]]+[(-x,z) for x,z in reversed(pts[1:])]

def shield():
    scene=studio('Borda', (4.9,-10.8,4.7),(0,0,2.27),69)
    smoke=satin('Obsidian','39485A',.12,.18,.61,.52)
    steel=satin('Steel','587CA1',.68,.23,.14)
    bronze=satin('Red alloy','B25438',.8,.24)
    glint=satin('Copper edge','FF6933',.3,.2,emit=2.3)
    blue=satin('Blue edge','89B3E4',.28,.24,emit=1.18)
    base=satin('Graphite','171B22',.55,.32,grain=.14)
    stone=satin('Stone','292B31',.18,.48,coat=.12,grain=.3)
    block('Ground',(0,0,-.11),(60,60,.2),base)
    block('Cyclorama',(0,6,4),(35,.3,14),stone)
    light('Back wash',(-3,3,1),(-3,6,2),(3,4),190,'587CA1')
    for h,r,m in [(.03,2.44,base),(.122,2.24,bronze),(.15,2.22,base)]:
        bpy.ops.mesh.primitive_cylinder_add(vertices=192,radius=r,depth=.14,location=(0,0,h))
        finish(bpy.context.object,m,.025)
    light('Contour',(-2.5,-1.6,2.6),(0,0,2),(.48,4),70,'FF6E40')
    light('Caustic',(.1,.7,.48),(0,0,0),(2.35,.52),28,'F05E29')
    pts = profile()
    N = len(pts)
    def shell(s,y,depth,mat,inner=0,bevel=.015):
        # Shallow convex acrylic. Closed side walls for refraction.
        verts=[]
        rings = 42 if inner < .02 else 1
        steps = [s-(s-inner)*k/rings for k in range(rings+1)]
        cross = [(scale,depth) for scale in steps]+[(scale,0) for scale in reversed(steps)]
        for scale,offset in cross:
            for x,z in pts:
                u=x*scale
                verts.append((u,y+offset+.14*u*u+.045*(z*scale)**2,2.32+z*scale+.07*u))
        faces=[(k*N+i,k*N+(i+1)%N,((k+1)%len(cross))*N+(i+1)%N,((k+1)%len(cross))*N+i)
               for k in range(len(cross)) if k != rings or rings == 1 for i in range(N)]
        if rings > 1:
            # Cap the two faces separately, without a tunnel through the centre.
            faces.append(tuple(range(rings*N,(rings+1)*N)))
            faces.append(tuple(reversed(range((rings+1)*N,(rings+2)*N))))
        obj=panel('Contour',verts,faces,mat,bevel)
        for p in obj.data.polygons:p.use_smooth=True
    for index,(y,s,m,accent) in enumerate([(.41,1.02,steel,blue),(-.04,1,bronze,glint),(-.51,.974,steel,blue)]):
        shell(s,y,.152,m,s-.045,.019)
        shell(s-.012,y-.003,.018,accent,s-.019,.003)
        shell(s-.045,y+.012,.125,smoke,.015,0)
    shell(.874,-.505,.014,bronze,.865,.003)
    return scene

def villa():
    scene=studio('Imobiliárias',(6.55,-11.4,4.7),(0,-.36,1.73),51)
    cladding=satin('Basalt','333337',.23,.42,coat=.1,grain=.29)
    stone=satin('Limestone','8F8178',.08,.46,coat=.09,grain=.3)
    oxide=satin('Rose concrete','794036',.15,.45,coat=.1,grain=.24)
    oak=satin('Walnut','874833',.24,.37,grain=.19)
    steel=satin('Bronze','372E29',.78,.25)
    glass=satin('Glazing','C68B60',.08,.22,.79,emit=.055)
    warm=satin('Interior','F58F4D',rough=.56,emit=1.2)
    amber=satin('Linear light','FF9855',rough=.39,emit=5)
    water=satin('Reflecting pool','162333',.64,.145,coat=.65,grain=.035)
    block('Water',(0,-1,-.13),(80,80,.24),water)
    block('Backcloth',(0,5.4,5),(60,.3,21),cladding)
    light('Dusk',(-4,3,1),(-4,5,1.2),(6,3),210,'DE7547')
    light('Sky',(-1,3,3),(-2,5.4,4),(8,4),121,'587CA1')
    block('Foundation',(0,.14,.14),(5.6,4.6,.28),cladding)
    block('Terrace',(0,-.08,.34),(5.82,4.48,.16),stone)
    for i in range(4):
        block('Floating stair',(.69,-2.46-i*.38,.314-i*.095),(2.64,.44,.082),stone)
        block('Riser',(.69,-2.4-i*.38,.221-i*.085),(2.54,.32,.13),cladding)
    for i in range(12):
        block('Deck',(-2.76+i*.197,-2.95,.20),(.186,1.36,.17),oak)
    block('Double height wall',(-1.68,.58,1.79),(1.9,2.9,2.81),oxide)
    block('Chimney',(-1.83,.53,2.5),(.83,1.7,2.54),cladding)
    def room(x,y,z,w,h,finish,slats):
        block('Ceiling',(x,y+.85,z+h),(w,2.93,.23),finish)
        block('Reveal',(x,y+.55,z+h-.135),(w-.55,2.14,.06),steel)
        for side in (-1,1):
            block('Pier',(x+side*(w/2-.114),y+.85,z+h/2),(.23,2.93,h),finish)
        block('Inner wall',(x,y+1.65,z+h*.5),(w-.45,.045,h),warm)
        block('Lintel',(x,y-.17,z+h-.19),(w-.5,.04,.018),amber)
        block('Windows',(x,y+.06,z+.48*h),(w-.46,.035,h*.96),glass,.004)
        for i in range(7):
            block('Mullion',(x+(i/6-.5)*(w-.47),y+.009,z+h*.46),(.035,.066,h*.92),steel,.004)
        for i in range(slats):
            block('Brise soleil',(x-w/2+.30+i*.133,y-.32,z+h*.46),(.057,.38,h*.92),oak,.006)
        light('Eave wash',(x,y-.26,z+h-.22),(x,y+.1,z+.2),(w*.7,.16),23,'FF9B56')
        light('Reflected amber',(x,y+.85,z+h-.26),(x,y-.2,z),(w*.73,.29),47,'FF9B56')
    room(.56,-1.21,.42,4.15,1.25,cladding,9)
    block('Upper balcony',(-.45,-.33,1.84),(4.77,3.66,.2),stone)
    room(-.45,-1.48,1.94,4.77,1.23,stone,11)
    block('Return wing',(1.9,.42,2.32),(.92,2.3,1.08),cladding)
    for j in range(13):
        block('Screen',(2.383,-.68+.175*j,2.34),(.069,.083,1.02),oak,.006)
    block('Pool light',(0,-2.183,.259),(5.37,.014,.024),amber,.004)
    return scene


# Shared graphite set. The architecture changes, the camera response and
# three main softboxes stay the same across the entire series.
def set_floor(tint='587CA1', reflection=.28):
    floor = satin('Slate','181C24',.42,reflection,grain=.09)
    wall = satin('Graphite','25262E',.09,.56,coat=.08,grain=.13)
    block('Floor',(0,0,-.08),(60,60,.16),floor)
    block('Wall',(0,6,6),(52,.2,18),wall)
    light('Horizon',(-2,3.4,1.8),(-2,6,2),(4,3),210,tint)

def disk(name,radius,height,z,mat,bevel=.025,x=0,y=0):
    bpy.ops.mesh.primitive_cylinder_add(vertices=160,radius=radius,depth=height,location=(x,y,z))
    return finish(bpy.context.object,mat,bevel)

def fins():
    scene=studio('Firewall',(5.2,-10.5,5.8),(0,0,2.12),64)
    set_floor()
    iron=satin('Brushed iron','303744',.82,.31,grain=.23)
    blue=satin('Steel','587CA1',.7,.26,grain=.12)
    trim=satin('Polished edge','758FB0',.82,.17)
    lightline=satin('Light pipe','80AEED',.35,.22,emit=2.3)
    base=satin('Base','191922',.49,.27)
    block('Plinth',(0,0,.135),(4.65,2.78,.27),base,.065)
    for i in range(-5,6):
        h=3.24+.88*cos(.54*i+.28)
        x=i*.39
        y=.4*sin(i*.66)
        slab=block('Fin',(x,y,.27+h/2),(.255,1.69,h),blue if i in [-4,0,3] else iron,.062)
        angle=radians(-14+7*sin(i*.57))
        slab.rotation_euler.z=angle
        for d in [-1,1]:
            block('Channel',(x+d*.158,y,.27),(.042,1.92,.026),trim,.01).rotation_euler.z=angle
        strip=block('Edge',(x+.845*sin(angle),y-.845*cos(angle),.27+h/2),
                    (.026,.014,h-.16),lightline if i%3==0 else trim,.006)
        strip.rotation_euler.z=angle
    light('Grazing blue',(2,-3.8,3.4),(0,0,1.2),(.24,3),118,'97C0FF')
    return scene

def arch(x,y,z,r,w,depth,mat):
    # Extruded continuous doorway with open, rounded intrados.
    n=72
    verts=[]
    for dy in [0,depth]:
        for radius in [r,r-w]:
            points=[(-radius,0)]
            points += [(-radius*cos(i*pi/n),z+radius*sin(i*pi/n)) for i in range(n+1)]
            points.append((radius,0))
            verts.extend((x+u,y+dy,h) for u,h in points)
    m=n+3
    faces=[]
    for i in range(m-1):
        for a,b in [(0,2),(2,3),(3,1),(1,0)]:
            faces.append((a*m+i,b*m+i,b*m+i+1,a*m+i+1))
    faces.extend([(0,m,3*m,2*m),(m-1,3*m-1,4*m-1,2*m-1)])
    return panel('Vault',verts,faces,mat,min(.045,w*.22))

def clinic():
    scene=studio('Clínicas',(3.38,-11,3.8),(0,0,2.15),55)
    set_floor('8B6CA0',.38)
    clay=satin('Unglazed ceramic','94817E',rough=.54,coat=.08,grain=.26)
    ash=satin('Lavender stone','645470',rough=.45,coat=.15,grain=.22)
    pearl=satin('Porcelain','CDBAB1',rough=.41,coat=.18,grain=.14)
    amber=satin('Hidden light','FFAD77',emit=2.7)
    for i in range(5):
        x=(i-2)*.19
        y=-1.3+i*.81
        r=1.89-.17*i
        arch(x,y,2.28-.14*i,r,.355,.58,[clay,ash,pearl,ash,clay][i])
        arch(x,y+.58,2.28-.14*i,r-.28,.055,.025,amber)
    disk('Round step',1.32,.12,.06,ash,.036,.21,-.43)
    disk('Base',1.12,.12,.18,clay,.03,.21,-.43)
    disk('Desk',.79,.9,.69,ash,.055,.21,-.43)
    disk('Reveal',.78,.03,1.14,amber,.009,.21,-.43)
    disk('Worktop',.84,.12,1.21,pearl,.032,.21,-.43)
    light('Interior',(.4,2.7,2.5),(0,-1.4,1.6),(1.6,2.4),145,'FFC89A')
    light('Violet bounce',(2.6,-2.4,1.1),(.3,-.6,2),(.32,3),80,'B99CDD')
    return scene

def access():
    scene=studio('Acesso',(4.1,-8.5,8.6),(0,0,1.08),63)
    set_floor()
    copper=satin('Alloy','AD6043',.81,.25)
    graphite=satin('Blackened steel','202633',.82,.3,grain=.18)
    obsidian=satin('Cast resin','334961',.29,.21,.33)
    amber=satin('Engraved rim','FF7442',emit=1.5)
    sage=satin('Status','19B882',emit=1.35)
    disk('Low pedestal',2.23,.27,.135,graphite,.05)
    for i,r in enumerate([2.06,1.71,1.36,1.01,.66]):
        z=.55+i*.31
        disk('Precision barrel',r,z,z/2+.19,[graphite,copper,obsidian,graphite,copper][i],.055)
        disk('Recess',r-.07,.06,z+.19,graphite,.015)
        bpy.ops.mesh.primitive_torus_add(major_segments=160,minor_segments=14,
            major_radius=r-.155,minor_radius=.015,location=(0,0,z+.22))
        finish(bpy.context.object,amber if i in [0,3] else copper,0)
        if i in [1,3]:
            for j in range(48):
                a=j*pi/24
                tick=block('Index',((r-.16)*cos(a),(r-.16)*sin(a),z+.232),
                           (.19 if j%4==0 else .085,.016,.016),graphite,.004)
                tick.rotation_euler.z=a
    disk('Core',.48,.27,2.12,obsidian,.046)
    disk('Inlay',.37,.012,2.256,graphite,.004)
    block('Status notch',(0,0,2.27),(.08,.34,.022),sage,.01)
    light('Side strip',(4,-3,2),(0,0,1),(.26,3),155,'B6D2F8')
    return scene

def solar():
    scene=studio('Energia Solar',(5,-9.8,7.4),(0,0,1.1),52,warm=340,overhead=63)
    set_floor('AF6051',.27)
    casing=satin('Edge rail','556580',.85,.21)
    backing=satin('Backsheet','19202D',.52,.28)
    cell=satin('Cell','233853',.59,.18,.08,.58)
    glass=satin('Glass','678CBE',.38,.16,.33,.63)
    trace=satin('Busbar','AD9B88',.74,.29)
    base=satin('Platform','242630',.32,.32,grain=.12)
    block('Base',(0,0,.12),(5.32,4.54,.24),base,.06)
    for i in range(3):
        x=(i-1)*1.64
        angle=radians(26)
        def tile(name,y,z,w,h,d,m,bevel=.008,dx=0):
            obj=block(name,(x+dx,y*cos(angle)-z*sin(angle),1.68+y*sin(angle)+z*cos(angle)),(w,h,d),m,bevel)
            obj.rotation_euler.x=angle
        tile('Frame',0,0,1.58,4.32,.114,casing,.032)
        tile('Inlay',0,.059,1.514,4.25,.024,backing)
        block('Foot',(x,1.15,1.25),(.13,.14,2.06),casing)
        for a in range(3):
            for b in range(8):
                dx=(a-1)*.494
                y=(b-3.5)*.522
                tile('Crystal',y,.078,.481,.51,.024,glass if (b+i)%4==0 else cell,.009,dx)
                for bus in [-1,1]:
                    tile('Contact',y,.091,.004,.48,.002,trace,0,dx+bus*.107)
    light('Sun line',(-3.5,4.2,1.45),(0,0,1.6),(5.5,.18),240,'FF8254')
    light('Reflection',(-2,-.3,6.1),(0,0,1.6),(3,.42),105,'9DBBE2')
    return scene

def shop():
    scene=studio('Comércio Local',(4.6,-10.5,4.8),(0,0,2.1),62)
    set_floor('AF6051')
    wood=satin('Walnut','773E2B',rough=.43,grain=.28)
    charcoal=satin('Dark stone','373538',.21,.33,grain=.31)
    brass=satin('Brass','B27448',.8,.24)
    resin=satin('Tinted glass','917E77',.09,.11,.92,.54)
    shade=satin('Lacquer','884232',.51,.31)
    amber=satin('Lamp','FFAF68',emit=3.7)
    ash=satin('Ceramic','928176',rough=.36)
    disk('Plinth',2.54,.18,.09,charcoal,.046)
    block('Front',(0,-.42,.81),(4,1.24,1.25),charcoal,.048)
    for i in range(36):
        block('Walnut rib',(-1.9+i*.109,-1.07,.81),(.081,.1,1.16),wood,.018)
    block('Toe kick',(0,-1.075,.296),(3.92,.012,.025),amber)
    block('Counter',(0,-.42,1.49),(4.19,1.43,.16),charcoal,.05)
    for i in range(2):
        for j in range(2):
            x=-1.68+i*1.82
            y=-.88+j*.91
            block('Corner',(x,y,1.93),(.037,.037,.76),brass,.009)
    block('Display',(-.77,-.88,1.93),(1.82,.026,.76),resin,.007)
    block('Glass top',(-.77,-.42,2.315),(1.89,1,.042),resin,.014)
    for i in range(3):
        disk('Display stand',.234,.13+i*.064,1.64+i*.032,ash,.016,-1.33+i*.553,-.46)
    for i in range(5):
        disk('Saucer',.29,.05,1.59+.052*i,ash,.016,1.18,-.41)
    for i in range(3):
        block('Shelf',(0,1.49,1.12+.94*i),(3.92,.65,.09),wood,.02)
        block('Indirect',(0,1.27,1.06+.94*i),(3.88,.03,.03),amber)
        for j in range(6):
            disk('Canister',.193,.43,1.38+.94*i,wood if j%2 else charcoal,.03,-1.55+.55*j,1.51)
            disk('Lid',.195,.034,1.612+.94*i,brass,.012,-1.55+.55*j,1.51)
    x,y=.68,-.69
    disk('Cord',.017,5,6.44,brass,.003,x,y)
    disk('Cap',.106,.25,4,brass,.02,x,y)
    verts=[(x+.88*sin(j*pi/48)*cos(i*pi/48),y+.88*sin(j*pi/48)*sin(i*pi/48),3.17+.76*cos(j*pi/48))
           for j in range(25) for i in range(96)]
    faces=[(j*96+i,(j+1)*96+i,(j+1)*96+(i+1)%96,j*96+(i+1)%96) for j in range(24) for i in range(96)]
    dome=panel('Pendant',verts,faces,shade,0)
    for poly in dome.data.polygons:poly.use_smooth=True
    disk('Light',.874,.042,3.165,amber,.014,x,y)
    light('Pendant light',(x,y,3.13),(x,y,1.42),(1.27,1.27),94,'FFB46D')
    return scene

def bespoke():
    scene=studio('Sob Medida',(5.4,-10.6,5.9),(0,0,2.17),61)
    set_floor('8B6CA0')
    light('Bounce',(-2,-4.2,3.6),(0,0,2.2),(3,4),138,'FFE2CA')
    stone=satin('Basalt','272C37',.42,.33,grain=.18)
    sand=satin('Sandstone','877668',.14,.41,grain=.25)
    terra=satin('Copper','AF6051',.44,.32)
    blue=satin('Slate','465569',.55,.3)
    bronze=satin('Bronze','CD8966',.78,.28)
    ember=satin('Backlight','FF8350',emit=1.1)
    block('Platform',(0,0,.146),(4.76,2.92,.29),stone,.064)
    for j, row in enumerate(['bsot','tcob','oscb','bto ']):
        for i,code in enumerate(row):
            if code==' ':continue
            x,z=(i-1.5)*1.067,.827+j*1.067
            d=1.07+.37*sin(2.4*j+1.8*i)
            if code=='o':
                for side in [-1,1]:
                    block('Jamb',(x+side*.445,.6-d/2,z),(.134,d,1.014),stone,.025)
                    block('Shelf',(x,.6-d/2,z+side*.445),(.77,d,.132),stone,.025)
                block('Cavity',(x,.61,z),(.84,.05,.84),terra,.016)
                block('Halo',(x,.48,z+.348),(.76,.02,.039),ember,.008)
                light('Recess',(x,.33,z+.3),(x,-.44,z-.45),(.46,.1),7,'FF8350')
            else:
                m={'b':stone,'s':sand,'c':blue,'t':terra}[code]
                block('Module',(x,.58-d/2,z),(1.024,d,1.024),m,.066)
                if code=='t':
                    block('Pull',(x,.568-d,z),(.35,.042,.046),bronze,.018)
    return scene

scenes = {
    '01': ('01-borda-ddos', shield),
    '02': ('02-imobiliarias', villa),
    '03': ('03-firewall-rede', fins),
    '04': ('04-clinicas', clinic),
    '05': ('05-acesso-auditoria', access),
    '06': ('06-energia-solar', solar),
    '07': ('07-comercio-local', shop),
    '08': ('08-sob-medida', bespoke),
}
for key in ([opts.pilot] if opts.pilot else opts.cards or scenes):
    name, build = scenes[key]
    scene=build()
    scene.render.filepath=str(opts.output/(name+'.png'))
    bpy.ops.render.render(scene=scene.name,write_still=True)
    scene.render.image_settings.file_format='WEBP'
    scene.render.image_settings.quality=94
    bpy.data.images['Render Result'].save_render(str(opts.output/(name+'.webp')),scene=scene)
