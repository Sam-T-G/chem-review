# The kit every MO picture is built from: shapes, materials, light and the render. Blender (bpy) with Cycles, on the CPU.
import bpy, math, sys, os, tempfile
from mathutils import Vector, Matrix
from shapely.geometry import Polygon, box
import numpy as np
REPO=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','..'))
OUT=os.path.abspath(os.environ.get('MO_ART_OUT') or os.path.join(tempfile.gettempdir(),'mo-art'))   # work files, never in the repo
os.makedirs(OUT,exist_ok=True)
FONT=REPO+'/node_modules/@expo-google-fonts/fredoka/600SemiBold/Fredoka_600SemiBold.ttf'
# The pictures' own colors. BALLS is ball color, letter color, as in src/theme/balls.ts.
FIELD,LEVEL,ROD,RECESS='#c9c0ee','#5443b0','#8f82d2','#a497df'
BALLS=dict(H=('#ffe0b0','#40366f'),He=('#62b9ec','#1d3f55'),Li=('#e24f37','#ffffff'),Be=('#aecb62','#34402a'),B=('#f0957a','#4a2520'),C=('#3a3060','#ffffff'),
 N=('#4f76ee','#ffffff'),O=('#e8485e','#ffffff'),F=('#5fcf9f','#1c4a38'),Ne=('#12909d','#ffffff'))
SIZE=dict(He=.86,Li=.98,Be=.86,Ne=.8)

def lin(h,a=1):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple((x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4) for x in c)+(a,)

def reset():
    _G.clear()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; s.render.engine='CYCLES'
    s.cycles.device='CPU'; s.cycles.use_denoising=True; s.cycles.denoiser='OPENIMAGEDENOISE'
    s.cycles.max_bounces=8; s.cycles.diffuse_bounces=5; s.cycles.sample_clamp_indirect=6
    s.cycles.use_adaptive_sampling=True; s.cycles.adaptive_threshold=.01
    s.render.film_transparent=True
    s.view_settings.view_transform='Khronos PBR Neutral'
    s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA'; s.render.image_settings.color_depth='16'
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True
    bg=w.node_tree.nodes['Background']; bg.inputs[0].default_value=lin('#e9e4fb'); bg.inputs[1].default_value=.55
    return s

def mat(name,color,rough=.35,coat=.0,sss=0,coat_rough=.08,spec=.5):
    m=bpy.data.materials.get(name)
    if m: return m
    m=bpy.data.materials.new(name); m.use_nodes=True
    b=m.node_tree.nodes['Principled BSDF'].inputs
    b['Base Color'].default_value=lin(color); b['Roughness'].default_value=rough
    b['Coat Weight'].default_value=coat; b['Coat Roughness'].default_value=coat_rough
    b['Specular IOR Level'].default_value=spec
    if sss:
        b['Subsurface Weight'].default_value=sss; b['Subsurface Radius'].default_value=(1,.7,.5); b['Subsurface Scale'].default_value=.05
    return m

def M():
    return dict(
      shell=mat('shell','#fffdfd',.4,.2,.1),
      liner=mat('liner','#8d80dd',.55),
      level=mat('level','#5a4bb5',.36,.35),
      gold=mat('gold','#ffc636',.24,.6,.1),
      pale=mat('pale','#cdc4f4',.4,.3,.1),
      carbon=mat('carbon','#3a3060',.32,.6),
      field=mat('field','#4f3fa6',.6),
      hyd=mat('hyd','#fbf6ee',.3,.6,.2),
      oxy=mat('oxy','#e8485e',.28,.6,.12),
      white=mat('white','#ffffff',.35,.3),
      inkl=mat('inkl','#40366f',.35,.3),
      plum=mat('plum','#962a8b',.42,.12,.25),
      amber=mat('amber','#ee8a2a',.42,.12,.25),
      amberink=mat('amberink','#5a3204',.4,.2),
      )

def link(o): bpy.context.scene.collection.objects.link(o); return o

def polycurve(name,poly,depth,bev,material,y=0):
    """Extrude a shapely polygon (x,z plane) by depth along y; front face at y, back at y+depth. Rounded edges."""
    c=bpy.data.curves.new(name,'CURVE'); c.dimensions='2D'; c.fill_mode='BOTH'
    c.extrude=depth/2-bev; c.bevel_depth=bev; c.bevel_resolution=7; c.offset=-bev
    for r in [poly.exterior]+list(poly.interiors):
        p=np.array(r.coords)[:-1]; s=c.splines.new('POLY'); s.points.add(len(p)-1)
        for i,(x,z) in enumerate(p): s.points[i].co=(x,z,0,1)
        s.use_cyclic_u=True
    o=bpy.data.objects.new(name,c); link(o); o.data.materials.append(material)
    o.rotation_euler=(math.pi/2,0,0); o.location=(0,y+depth/2,0)
    for s in c.splines: s.use_smooth=True
    return o

def rrect(cx,cz,w,h,r,q=16): return box(cx-w/2+r,cz-h/2+r,cx+w/2-r,cz+h/2-r).buffer(r,quad_segs=q)

def cubby(x,z,n,m,u=1.0,depth=.62,name='cub'):
    """Molded block with n square niches. (x,z)= lower-left corner, front face at y=0."""
    W=n*u; g=.012
    outer=rrect(x+W/2,z+u/2,W-g,u-g,.17)
    holes=[rrect(x+(i+.5)*u,z+u/2,.80,.80,.115) for i in range(n)]
    p=outer
    for h in holes: p=p.difference(h)
    polycurve(name+'f',p,depth,.032,m['shell'])
    for h in holes:
        ring=h.buffer(.012).difference(h.buffer(-.022))
        polycurve(name+'l',ring,depth-.09,.008,m['liner'],.05)
        polycurve(name+'b',h.buffer(.01),.06,.005,m['liner'],depth-.10)

def arrow_poly(h=.66,hw=.36,sw=.15,hh=.29,r=.034,down=False):
    p=Polygon([(-sw/2,0),(sw/2,0),(sw/2,h-hh),(hw/2,h-hh),(0,h),(-hw/2,h-hh),(-sw/2,h-hh)])
    ext=.06
    p=Polygon([(-sw/2,0),(sw/2,0),(sw/2,h-hh),(hw/2+.02,h-hh),(0,h+.05),(-hw/2-.02,h-hh),(-sw/2,h-hh)])
    p=p.buffer(-r).buffer(r,quad_segs=12)
    p=p.buffer(r*.8,quad_segs=12).buffer(-r*.8,quad_segs=12)
    x0,z0,x1,z1=p.bounds
    from shapely import affinity as A
    p=A.translate(p,0,-z0)
    if down: p=A.scale(p,1,-1,origin=(0,0)); p=A.translate(p,0,-p.bounds[1])
    return p

def sdf_solid(name,poly,t,r,material,res=.0085,pillow=0):
    """Solid from a polygon: exact rounded extrusion (radius r) by marching cubes on a distance field. y from 0 to t."""
    from skimage.measure import marching_cubes
    from skimage.draw import polygon2mask
    from scipy.ndimage import distance_transform_edt as edt, zoom, gaussian_filter
    pad=.05; x0,z0,x1,z1=poly.bounds; k=6; f=res/k
    nx=int((x1-x0+2*pad)/f)//k*k; nz=int((z1-z0+2*pad)/f)//k*k
    q=np.array(poly.exterior.coords); mk=polygon2mask((nx,nz),(q-[x0-pad,z0-pad])/f)
    d=(edt(~mk)-edt(mk))*f; d=gaussian_filter(d,k*.8)[k//2::k,k//2::k]
    ys=np.arange(-pad,t+pad,res); w2=np.abs(ys-t/2)-t/2+r
    a=(d+r)[:,None,:]; b=w2[None,:,None]
    # smooth max keeps the ridge of narrow parts soft
    m=np.minimum(np.maximum(a,b),0)+np.sqrt(np.maximum(a,0)**2+np.maximum(b,0)**2)-r
    v,f_,n,_=marching_cubes(m.astype(np.float32),0); v=v*res+[x0-pad+res/2,ys[0],z0-pad+res/2]
    me=bpy.data.meshes.new(name); me.from_pydata(v.tolist(),[],f_[:,::-1].tolist()); me.materials.append(material)
    me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    import bmesh; bb=bmesh.new(); bb.from_mesh(me); bmesh.ops.recalc_face_normals(bb,faces=bb.faces); bb.to_mesh(me); bb.free()
    o=bpy.data.objects.new(name,me); return link(o)

def stage(cx,z0,w,h,m,y,depth=.42,rim=.26,rad=.5):
    """Molded stage: white frame, violet field set back inside it. Front face at y."""
    out=rrect(cx,z0+h/2,w,h,rad); hole=rrect(cx,z0+h/2,w-2*rim,h-2*rim,rad-rim*.62)
    polycurve('frame',out.difference(hole),depth+.12,.07,m['shell'],y)
    polycurve('field',hole.buffer(.03),.1,.01,m['field'],y+depth)

def arrow(x,y,z,m,down=False,scale=1,t=.17,material='gold',rot=0,r=.052):
    o=sdf_solid('arrow',arrow_poly(down=down),t,r,m[material]); o.scale=(scale,)*3
    o.location=(x,y,z); o.rotation_euler=(0,0,rot); return o

def lathe(name,prof,material,seg=128,smooth=True):
    """prof: list of (axis,radius); axis along local X."""
    v=[];f=[];n=len(prof)
    for a,r in prof:
        for k in range(seg):
            t=2*math.pi*k/seg; v.append((a,r*math.cos(t),r*math.sin(t)))
    for i in range(n-1):
        for k in range(seg):
            f.append((i*seg+k,i*seg+(k+1)%seg,(i+1)*seg+(k+1)%seg,(i+1)*seg+k))
    f.append(tuple(range(seg))); f.append(tuple(range((n-1)*seg,n*seg)))
    me=bpy.data.meshes.new(name); me.from_pydata(v,[],f); me.materials.append(material)
    for p in me.polygons: p.use_smooth=True
    o=bpy.data.objects.new(name,me); link(o)
    me.validate(); 
    import bmesh; b=bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b,faces=b.faces); b.to_mesh(me); b.free()
    return o

def conform(obj,surf,thick):
    """Wrap a flat glyph mesh (local x,z ; y thickness) on y=surf(x,z)."""
    me=obj.data
    for v in me.vertices:
        s=surf(v.co.x,v.co.z); v.co.y+=s
_G={}
def glyph_c(text,size,thick,material,surf,**k):
    key=(text,size,material.name)
    if key not in _G: g=glyph(text,size,thick,material,surf,**k); _G[key]=g.data; return g
    g=bpy.data.objects.new('glyph',_G[key]); return link(g)
def glyph(text,size,thick,material,surf,bev=.018,vox=.009,poly=None):
    if poly is None:
        c=bpy.data.curves.new('t','FONT'); c.body=text; c.font=bpy.data.fonts.load(FONT); c.size=size
        c.align_x='CENTER'; c.extrude=thick/2-bev; c.bevel_depth=bev; c.bevel_resolution=4; c.offset=-bev; c.space_character=1.12; c.resolution_u=24
        o=bpy.data.objects.new('t',c); link(o)
    else:
        o=polycurve('t',poly,thick,bev,material); o.rotation_euler=(0,0,0); o.location=(0,0,0)
    bpy.context.view_layer.update()
    dg=bpy.context.evaluated_depsgraph_get()
    me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o)
    n=len(me.vertices); a=np.empty(n*3); me.vertices.foreach_get('co',a); a=a.reshape(-1,3)
    c=(a.max(0)+a.min(0))/2; a-=c; b=np.stack([a[:,0],-a[:,2],a[:,1]],1)
    me.vertices.foreach_set('co',b.ravel()); me.materials.clear(); me.materials.append(material)
    g=bpy.data.objects.new('glyph',me); link(g)
    r=g.modifiers.new('r','REMESH'); r.mode='VOXEL'; r.voxel_size=vox; r.use_smooth_shade=True
    s=g.modifiers.new('s','SMOOTH'); s.factor=.5; s.iterations=6
    bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get()
    me2=bpy.data.meshes.new_from_object(g.evaluated_get(dg)); bpy.data.objects.remove(g)
    g=bpy.data.objects.new('glyph',me2); link(g); conform(g,surf,thick)
    if not me2.materials: me2.materials.append(material)
    me2.materials[0]=material
    return g

def ball(x,y,z,r,letter,material,lmat,size=.98,look=(0,0)):
    """Atom. look=(yaw,pitch) turns the letter to the camera."""
    bpy.ops.mesh.primitive_uv_sphere_add(segments=160,ring_count=80,radius=1)
    b=bpy.context.object; b.data.materials.append(material); bpy.ops.object.shade_smooth()
    e=bpy.data.objects.new('e',None); link(e); b.parent=e
    g=glyph_c(letter,size,.07,lmat,lambda X,Z:-math.sqrt(max(0.05,1-X*X-Z*Z))-.004); g.parent=e
    e.location=(x,y,z); e.scale=(r,r,r); e.rotation_euler=(math.radians(look[1]),0,math.radians(look[0])); return e

def area(loc,target,size,power,color='#ffffff',sy=None,gloss=True,disk=False):
    l=bpy.data.lights.new('a','AREA'); l.energy=power; l.color=lin(color)[:3]; l.shape='RECTANGLE'; l.size=size; l.size_y=sy or size
    if disk: l.shape='ELLIPSE'
    o=bpy.data.objects.new('a',l); link(o); o.location=loc; o.visible_glossy=gloss
    o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o

def catcher(kind,at):
    s=60
    if kind=='floor': v=[(-s,-s,at),(s,-s,at),(s,s,at),(-s,s,at)]
    else: v=[(-s,at,-s),(s,at,-s),(s,at,s),(-s,at,s)]
    me=bpy.data.meshes.new('c'); me.from_pydata(v,[],[(0,1,2,3)]); o=bpy.data.objects.new('c',me); link(o)
    o.is_shadow_catcher=True; o.data.materials.append(mat('floor','#e6e1fa',.8)); return o

def camera(target,az,el,dist,lens=None,ortho=None,fstop=None,focus=None,shift=(0,0)):
    c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); link(o); bpy.context.scene.camera=o
    a,e=math.radians(az),math.radians(el); d=Vector((math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e)))
    o.location=Vector(target)+d*dist; o.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler()
    if ortho: c.type='ORTHO'; c.ortho_scale=ortho
    else: c.lens=lens or 85
    c.shift_x,c.shift_y=shift
    if fstop: c.dof.use_dof=True; c.dof.aperture_fstop=fstop; c.dof.focus_distance=focus or dist
    c.clip_end=500; return o

SHADOW=np.array([int('4a3f8c'[i:i+2],16)/255 for i in (0,2,4)])
def render(name,w,h,spp=128,tint=True,strength=1.0,fade=.16):
    """Writes out/<name>.png: straight alpha, contact shadow tinted violet."""
    from PIL import Image
    s=bpy.context.scene; s.render.resolution_x=w; s.render.resolution_y=h; s.render.resolution_percentage=100
    s.cycles.samples=spp; tmp=f'{OUT}/_{name}.png'; s.render.filepath=tmp
    bpy.ops.render.render(write_still=True)
    def load(p):
        im=bpy.data.images.load(p); im.colorspace_settings.name='Non-Color'; a=np.empty(w*h*4,np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im)
        return a.reshape(h,w,4)[::-1].astype(np.float64)
    a=load(tmp)
    cats=[o for o in s.objects if o.is_shadow_catcher]
    for o in cats: o.hide_render=True
    vis=s.cycles.samples; s.cycles.samples=200; mb=s.cycles.max_bounces; s.cycles.max_bounces=0; s.cycles.use_adaptive_sampling=False; s.cycles.use_denoising=False; L=[o for o in s.objects if o.type=='LIGHT']; [setattr(o,'hide_render',True) for o in L]; s.render.filepath=tmp
    bpy.ops.render.render(write_still=True); cov=load(tmp)[...,3]
    s.cycles.max_bounces=mb; s.cycles.use_denoising=True; s.cycles.use_adaptive_sampling=True; [setattr(o,'hide_render',False) for o in L]
    for o in cats: o.hide_render=False
    al=a[...,3]; pre=a[...,:3]*al[...,None]; sh=np.clip(al-cov,0,1)
    if fade:
        X=np.arange(w)/w; Y=np.arange(h)/h; st=lambda e:(lambda u:u*u*(3-2*u))(np.clip(e/fade,0,1))
        sh=sh*np.minimum(st(X),st(1-X))[None,:]*np.minimum(st(Y),st(1-Y))[:,None]
    sh2=sh*strength; pre=pre+sh2[...,None]*SHADOW; al2=np.clip(cov+sh2,0,1)
    # drop faint residue so the picture has no visible edge
    al2=np.where((cov<.003)&(al2<.006),0,al2)
    rgb=np.where(al2[...,None]>0,pre/np.maximum(al2[...,None],1e-4),0)
    out=np.concatenate([np.clip(rgb,0,1),al2[...,None]],2)
    n=np.random.default_rng(1).uniform(-.5,.5,out.shape)/255; n[al2==0]=0
    Image.fromarray((np.clip(out+n,0,1)*255+.5).astype(np.uint8),'RGBA').save(f'{OUT}/{name}.png'); os.remove(tmp)
    print('edge alpha',name,al2[0].max(),al2[-1].max(),al2[:,0].max(),al2[:,-1].max())

def project(pt):
    from bpy_extras.object_utils import world_to_camera_view as w
    bpy.context.view_layer.update(); p=w(bpy.context.scene,bpy.context.scene.camera,Vector(pt)); return round(p.x,4),round(1-p.y,4)
