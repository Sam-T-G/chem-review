# The map's pictures, L0 to L14 and the empty L14 cabinet, and the list of what each one shows (scenes.json).
# Each helper below places a piece and writes it in the list with the same numbers, so a picture and its list agree.
# How to run it: README.md in this folder.
import sys,json; sys.dont_write_bytecode=True; sys.path.insert(0,__file__.rsplit('/',1)[0])
from kit import *
from shapely.geometry import LineString,Point
from shapely.ops import unary_union
WALL=.46
LIST=[]; HIDE=[]
def note(kind,p,w=None,h=None,r=None,**k): LIST.append(dict(kind=kind,p=p,w=w,h=h,r=r,**k))
def start():
    LIST.clear(); HIDE.clear(); reset(); m=M()
    m['field']=mat('field2',FIELD,.6); m['level']=mat('level2',LEVEL,.36,.3); m['rod']=mat('rod2',ROD,.45,.2); m['recess']=mat('recess',RECESS,.6)
    m['tface']=mat('tface','#7a6bd0',.45,.3)
    m['well']=mat('well','#5e4fb8',.5)
    m['green']=mat('green','#58a886',.34,.45,coat_rough=.1); m['pink']=mat('pink','#ff8fa3',.5,.2); m['wood']=mat('wood','#f3dcc0',.6)
    m['violet']=mat('violet','#5a4bb5',.34,.45,coat_rough=.1)
    for k,(c,i) in BALLS.items(): m['b'+k]=mat('b'+k,c,.3,.6,coat_rough=.12); m['i'+k]=mat('i'+k,i,.35,.3)
    return m
def electron(x,y,z,m,down=False,scale=1,on=True):
    """z is the foot of the arrow: the level it stands on, or free air or floor when on is False."""
    note('electron',(x,y,z+.33*scale),w=.36*scale,h=.66*scale,up=not down,placed=on,height=round(z,3)); return arrow(x,y,z,m,down=down,scale=scale,r=.052 if scale<2 else .045)
def atom(el,x,y,z,r,m,look=(0,-9),big=1,**k):
    note('atom',(x,y,z),r=r,el=el,**k); return ball(x,y,z,r,el,m['b'+el],m['i'+el],size=SIZE.get(el,1.12)*big,look=look)
def board(w,h,m,cx=0,z=0,rad=.5,rim=.26,y=0.04):
    note('board',(cx,y,z+h/2),w=w,h=h); stage(cx,z,w,h,m,y,rad=rad,rim=rim)
def lev(cx,z,w,m,t=.22,back=WALL,front=-.12):
    note('level',(cx,front,z-t/2),w=w,h=t,height=round(z,3)); return polycurve('shelf',rrect(cx,z-t/2,w,t,t/2),back+.03-front,min(.05,t*.24),m['level'],front)
def rod(a,b,m,r=.036,y=WALL-.03,mt='rod',kind='line',**k):
    note(kind,((a[0]+b[0])/2,y,(a[1]+b[1])/2),w=abs(b[0]-a[0]),h=max(abs(b[1]-a[1]),2*r),**k)
    a=Vector((a[0],y,a[1])); b=Vector((b[0],y,b[1])); d=b-a
    bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=d.length,vertices=40,location=(a+b)/2); o=bpy.context.object
    o.rotation_euler=d.to_track_quat('Z','Y').to_euler(); o.data.materials.append(m[mt]); bpy.ops.object.shade_smooth(); return o
def oneS(cx,mid,m,ax,aw,mw,split,mo=True,t=.29):
    for g in (-1,1):
        lev(cx+g*ax,mid,aw,m,t)
        if mo:
            for z in (mid+split,mid-split): rod((cx+g*(ax-aw/2+.04),mid-t/2),(cx+g*(mw/2-.04),z-t/2),m,r=.05)
    if mo: lev(cx,mid+split,mw,m,t); lev(cx,mid-split,mw,m,t)
def column(cx,z0,pitch,w,m,t=.17,box=2.72):
    """Period 2 column, empty: s, s*, [pair, single] in the order box, pair*, single*"""
    d=w*.62; ys=[z0+i*pitch for i in range(6)]
    note('orderbox',(cx,WALL-.03,(ys[2]+ys[3])/2-t/2),w=w*box,h=pitch*1.9)
    polycurve('order',rrect(cx,(ys[2]+ys[3])/2-t/2,w*box,pitch*1.9,.2),.05,.015,m['recess'],WALL-.03)
    for i in (0,1,3,5): lev(cx,ys[i],w,m,t)
    for i in (2,4): lev(cx-d,ys[i],w,m,t); lev(cx+d,ys[i],w,m,t)
def flat(text,x,y,z,size,mt,thick=.14):
    note('text',(x,y,z),h=size*.7,text=text)
    g=glyph(text,size,thick,mt,lambda X,Z:0,bev=.035,vox=.014); g.location=(x,y,z); return g
def tile(cx,z,w,h,m,y,depth=.42,rad=.34,mt='shell',kind='card'):
    note(kind,(cx,y,z+h/2),w=w,h=h); return polycurve('tile',rrect(cx,z+h/2,w,h,rad),depth,.09,m[mt],y)
def label(text,x,y,z,key=None): note('text',(x,y,z),text=text,html=True,key=key or text)   # the app draws it as text; it is not in the image
def lights(k,c,soft=False):
    x,_,z=c; s=k/8
    area((x-6*s,-8*s,z+7.5*s),c,5.5*s,1500*s*s,'#fff8ee',disk=True,gloss=not soft); area((x+8*s,-3*s,z+2.5*s),c,1.2*s,150*s*s,'#d5cbff',7*s)
    area((x,-16*s,z+4.5*s),c,6*s,480*s*s,'#fffaf5',gloss=False); area((x,7*s,z+6.5*s),c,6*s,300*s*s,gloss=False)
def shoot(name,az=7,el=10,margins=(.12,.25,.07,.17),soft=False):
    s=bpy.context.scene; bpy.context.view_layer.update(); P=[]
    for o in s.objects:
        if o.type in('MESH','CURVE') and not o.is_shadow_catcher:
            if o.type=='MESH':
                n=len(o.data.vertices); st=max(1,n//500); P+=[o.matrix_world@o.data.vertices[i].co for i in range(0,n,st)]
            else: P+=[o.matrix_world@Vector(c) for c in o.bound_box]
    A=np.array(P); lo,hi=A.min(0),A.max(0); c=Vector((lo+hi)/2); k=max(hi[0]-lo[0],(hi[2]-lo[2])*1.3)
    catcher('floor',0); lights(k,c,soft)
    cam=camera(c,az,el,k*3.6,lens=100); cam.data.sensor_fit='HORIZONTAL'; s.render.resolution_x=s.render.resolution_y=1000
    from bpy_extras.object_utils import world_to_camera_view as wv
    bpy.context.view_layer.update(); Q=np.array([wv(s,cam,p)[:2] for p in P]); (x0,y0),(x1,y1)=Q.min(0),Q.max(0); w,h=x1-x0,y1-y0
    ml,mr,mt,mb=margins; b=max(w,h); X0,X1,Y0,Y1=x0-ml*b,x1+mr*b,y0-mb*b,y1+mt*b; cw,ch=X1-X0,Y1-Y0
    cam.data.lens=100/cw; cam.data.shift_x=((X0+X1)/2-.5)/cw; cam.data.shift_y=((Y0+Y1)/2-.5)/cw
    W=round(PX*cw/b); H=round(PX*ch/b); s.render.resolution_x=W; s.render.resolution_y=H; bpy.context.view_layer.update()
    # the list: every piece's own numbers, seen through this camera
    right=(cam.matrix_world.to_3x3()@Vector((1,0,0))).normalized()
    def f(v): return round(v,4)
    objs=[]
    for o in LIST:
        p=Vector(o['p']); q=wv(s,cam,p); d=dict(kind=o['kind'],x=f(q.x),y=f(1-q.y))
        if o['w']: d['w']=f(abs(wv(s,cam,p+Vector((o['w']/2,0,0))).x-wv(s,cam,p-Vector((o['w']/2,0,0))).x))
        if o['h']: d['h']=f(abs(wv(s,cam,p+Vector((0,0,o['h']/2))).y-wv(s,cam,p-Vector((0,0,o['h']/2))).y))
        if o['r']: d['r']=f(abs(wv(s,cam,p+right*o['r']).x-q.x))
        d.update({k:v for k,v in o.items() if k not in('kind','p','w','h','r')}); objs.append(d)
    labels={d.pop('key'):[d['x'],d['y']] for d in objs if 'key' in d}
    subject=[f((x0-X0)/cw),f((Y1-y1)/ch),f((x1-X0)/cw),f((Y1-y0)/ch)]
    def emit(name,objs):
        if RENDER: render(name,W,H,SPP,fade=.13); pack(name)
        save(name,W,H,subject,labels,objs)
    if name in IDS: emit(name,objs)
    if name+'-empty' in IDS:
        for o in HIDE:
            for q in (o,*o.children): q.hide_render=True
        emit(name+'-empty',[o for o in objs if o['kind'] in('board','cell')])

def L0(m):
    for z,n in ((0,1),(1,1),(2,3)):
        cubby(0,z,n,m)
        for i in range(n): note('box',(i+.5,0,z+.5),w=.8,h=.8,height=z)
    F=.122
    def put(x,z,**k): electron(x,.11,z+F,m,**k); LIST[-1]['height']=z
    for z in (0,1): put(.295,z,scale=.95); put(.65,z,down=True,scale=.95)
    put(.5,2); put(1.5,2)
    atom('C',2.02,.1,1.0,1.0,m,look=(11,-6))
    label('1s',0,0,.5); label('2s',0,0,1.5); label('2p',0,0,2.5); shoot('L0',11,9)
def L1(m):
    # two equal waves, peak over peak, on their own axis rods; no sum
    board(7.6,5.6,m)
    phase=0
    for z,c in ((4.05,'plum'),(1.55,'amber')):
        rod((-3.5,z),(3.5,z),m,r=.05,y=.2,kind='axis'); note('wave',(0,-.55,z),w=6.34,h=1.78,phase=phase,cycles=2,color=c)
        xs=np.linspace(-3.0,3.0,241); ln=LineString([(x,z+.72*math.sin((x+3)/6*4*math.pi+phase)) for x in xs])
        polycurve('wave',ln.buffer(.17,quad_segs=16),.95,.07,m[c],-.55)
    shoot('L1',9,12)
def hs(m,mo):
    board(8.9,5.6,m); mid=3.0
    oneS(0,mid,m,1.72,1.1,1.6,1.32,mo)
    for g in (-1,1): atom('H',g*3.36,-.4,mid-.13,1.05,m,look=(-g*4+6,-9))
    for g in (-1,1): label('1s',g*1.72,-.12,mid-.34,'1s-left' if g<0 else '1s-right')
def L2(m):
    board(8.2,5.3,m); mid=2.85
    for g in (-1,1): lev(g*1.42,mid,2.4,m,.48); atom('H',g*3.35,-.5,mid-.1,1.62,m,look=(-g*4+6,-9))
    shoot('L2',6)
def L3(m):
    hs(m,True)
    electron(-.44,-1.6,0,m,scale=1.75,on=False); electron(.44,-1.6,0,m,down=True,scale=1.75,on=False); shoot('L3',6)
def pair(el,cx,y,z,r,sticks,m,near=1.62,far=2.35,sr=.13,gap=.34,look=(0,-9),mt='violet',big=1):
    d=2*r*(near if sticks else far)/2
    for i in range(sticks): zz=z+(i-(sticks-1)/2)*gap*r; o=rod((cx-d,zz),(cx+d,zz),m,r=sr*r,y=y,mt=mt,kind='stick',pair=el.lower()+'2'); HIDE.append(o)
    for g in (-1,1): HIDE.append(atom(el,cx+g*d,y,z,r,m,look=look,big=big,pair=el.lower()+'2'))
def L4(m):
    # H2 with its stick in front, He2 apart on the step behind
    note('step',(0,1.0,.75),w=7.4,h=1.5)
    polycurve('step',rrect(0,.75,7.4,1.5,.3),2.4,.1,m['shell'],1.0)
    pair('He',0,2.1,1.5+1.05,1.05,0,m,far=2.35,look=(5,-10))
    pair('H',0,-.6,1.05,1.05,1,m,near=1.65,sr=.17,look=(5,-10)); shoot('L4',6,12)
def L5(m):
    board(8.0,5.4,m,cx=-.5); oneS(-1.55,2.95,m,1.62,1.1,1.6,1.3)
    # horseshoe magnet, poles up
    ro,ri=1.62,.82; cx,cz=2.85,ro
    from shapely import affinity as A
    ring=Point(0,0).buffer(ro,quad_segs=60).difference(Point(0,0).buffer(ri,quad_segs=60)).intersection(box(-9,-9,9,0))
    note('magnet',(cx,-1.75,(cz+2.2)/2+ .0),w=2*ro,h=cz+2.2)
    ln=[(ro*math.cos(t),-ro*math.sin(t)) for t in np.linspace(0,math.pi,120)]
    body=Polygon([(ro,1.45)]+ln+[(-ro,1.45),(-ri,1.45)]+[(-ri*math.cos(t),-ri*math.sin(t)) for t in np.linspace(0,math.pi,100)]+[(ri,1.45)])
    o=sdf_solid('mag',body,.95,.1,m['green'],res=.016); o.location=(cx,-1.75,cz)
    for g in (-1,1): x=g*(ro+ri)/2; o=sdf_solid('tip',box(x-.4,1.47,x+.4,2.2),.95,.1,m['shell'],res=.016); o.location=(cx,-1.75,cz)
    shoot('L5',5)
def orbital(cx,y,z,vert,m,L=1.42,R=.66,az=0,el=10):
    # 2p: two fat rounded lobes that meet at a small node; minus left/top, plus right/bottom
    C=.76; n=160; PR=[]
    for i in range(n+1):
        u=L*(1-math.cos(math.pi*i/n))/2
        r=R*max(0,1-((C-u)/C)**2)**.68 if u<=C else R*math.sqrt(max(0,1-((u-C)/(L-C))**2))
        PR.append((u,max(r,1e-4)))
    xs=np.array([p[0] for p in PR]); rs=np.array([p[1] for p in PR])
    bar=lambda w,h: box(-w/2,-h/2,w/2,h/2).buffer(.05)
    H_,V_=bar(.42,.05),bar(.05,.42); a=math.radians(el)
    for s in (1,-1):
        o=lathe('lobe',PR,m['plum'] if s>0 else m['amber'],128)
        rot=(Matrix.Rotation(math.pi/2 if s>0 else -math.pi/2,4,'Y') if vert else (Matrix.Identity(4) if s>0 else Matrix.Rotation(math.pi,4,'Y')))
        o.matrix_world=Matrix.Translation((cx+(0 if vert else s*.025),y,z-(s*.025 if vert else 0)))@rot
        gx,gz=(0,-s*C) if vert else (s*C,0)
        def surf(X,Z):
            if vert: rr=float(np.interp(abs(gz+Z+.1),xs,rs)); q=X
            else: rr=float(np.interp(abs(gx+X),xs,rs)); q=Z+.1
            return -math.sqrt(max(.01,rr*rr-q*q))
        g=glyph('',1,.07,m['white'] if s>0 else m['amberink'],surf,poly=unary_union([H_,V_]) if s>0 else H_,bev=.018,vox=.01)
        g.location=(cx+gx,y-.004,z+gz+.1); note('lobe',(cx+gx,y,z+gz),w=2*R if vert else L,h=L if vert else 2*R,sign='+' if s>0 else '−',axis='vertical' if vert else 'horizontal')
def L6(m):
    # cabinet: the pair side by side above, the pair end to end below
    W=7.0; zb=.3; h1=1.85; h2=3.35; T=zb+h1+.26+h2+.3
    out=rrect(0,T/2,W,T,.5); a=rrect(0,zb+h1/2,W-.6,h1,.3); b=rrect(0,zb+h1+.26+h2/2,W-.6,h2,.3); D=1.5
    note('board',(0,0,T/2),w=W,h=T)
    polycurve('cab',out.difference(a).difference(b),D,.07,m['shell'],0)
    for q in (a,b): polycurve('back',q.buffer(.03),.1,.01,m['field'],D-.2); polycurve('lin',q.buffer(.01).difference(q.buffer(-.02)),D-.35,.008,m['field'],.12)
    for g in (-1,1): orbital(g*1.66,.55,zb+.70,False,m); orbital(g*1.12,.55,zb+h1+.26+1.45,True,m)
    shoot('L6',6,9)
def L7(m):
    board(8.4,6.4,m); column(0,1.0,.95,1.2,m,.25)
    for g in (-1,1): atom('Li',g*3.05,-.45,3.15,1.2,m,look=(-g*4+6,-9))
    shoot('L7',6)
def L8(m):
    board(6.4,4.9,m)
    for g in (-1,1): lev(g*1.32,1.6,2.3,m,.36)
    electron(0,-.45,2.2,m,scale=3.0,on=False); shoot('L8',8)
def L9(m):
    for i,x in enumerate((-3.22,0,3.22)):
        board(3.05,6.3,m,cx=x,rad=.42,rim=.17)
        if i==0: lev(x,2.15,2.0,m,.38); lev(x,4.45,2.0,m,.38)
        else: column(x,.94,.93,1.02,m,.33,box=2.5)
    shoot('L9',7)
def ring(cx,cz,ro,ri,y,t,mt):
    note('letter',(cx,y,cz),r=ro,text='O'); return polycurve('O',Polygon([(cx+ro*math.cos(a),cz+ro*math.sin(a)) for a in np.linspace(0,2*math.pi,180)[:-1]],[[(cx+ri*math.cos(a),cz+ri*math.sin(a)) for a in np.linspace(0,2*math.pi,180)[:-1]]]),t,.09,mt,y)
def bead(x,y,z,r,mt):
    note('dot',(x,y,z),r=r)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64,ring_count=32,radius=r,location=(x,y,z)); b=bpy.context.object; b.data.materials.append(mt); bpy.ops.object.shade_smooth()
def L10(m):
    # O=O with two lone pairs on each O, beside a closed card
    board(8.2,5.4,m,cx=-1.2); cz=2.75; Y=.02
    for g in (-1,1):
        cx=-1.95+g*1.5; ring(cx,cz,.86,.45,Y,.42,m['bO'])
        for d in (-.27,.27): bead(cx+g*1.27,Y+.1,cz+d*1.15,.2,m['gold']); bead(cx+d*1.15,Y+.1,cz+1.27,.2,m['gold'])
    for d in (-.2,.2): rod((-1.95-.52,cz+d),(-1.95+.52,cz+d),m,r=.12,y=.2,mt='violet',kind='stick',pair='o2')
    tile(2.75,0,2.5,3.3,m,-1.5,.5,.4,'violet'); flat('?',2.75,-1.5-.06,1.68,2.0,m['white'],.18); shoot('L10',5)
def pencil(tip,to,m,L=3.4,r=.2):
    """A pencil with its point at tip, its body toward to."""
    e=bpy.data.objects.new('pencil',None); link(e)
    def part(kind,z0,z1,r0,r1,mt,n=64):
        bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r0,radius2=r1,depth=z1-z0,location=(0,0,(z0+z1)/2)); o=bpy.context.object
        o.data.materials.append(m[mt]); o.parent=e; b=o.modifiers.new('b','BEVEL'); b.width=min(.03,max(r1,.02)*.4); b.segments=3; b.limit_method='ANGLE'; b.angle_limit=.6
        if n>9: bpy.ops.object.shade_smooth_by_angle(angle=.7)
    c=r*2.6; part('lead',0,c*.3,.02,r*.3,'inkl'); part('wood',c*.27,c,r*.27,r*.98,'wood'); part('body',c,L-.5,r*1.06,r*1.06,'green',6)
    part('band',L-.52,L-.28,r*1.02,r*1.02,'shell'); part('rubber',L-.3,L,r*.98,r*.9,'pink')
    d=(Vector(to)-Vector(tip)).normalized(); e.location=tip; e.rotation_euler=d.to_track_quat('Z','Y').to_euler()
    mid=Vector(tip)+d*L/2; note('pencil',mid,w=abs(d.x)*L+2*r,h=abs(d.z)*L+2*r)
def slab(cx,z,w,h,m,slots,y=-.25,t=.5):
    """The writing strip: a white slab with empty slots cut in it. slots: x, z, w, h from the slab's lower left corner."""
    note('strip',(cx,y,z+h/2),w=w,h=h); out=rrect(cx,z+h/2,w,h,.36)
    for sx,sz,sw,sh in slots:
        q=rrect(cx-w/2+sx+sw/2,z+sz+sh/2,sw,sh,min(.24,sh*.45)); out=out.difference(q); note('slot',(cx-w/2+sx+sw/2,y,z+sz+sh/2),w=sw,h=sh)
        polycurve('sb',q.buffer(.03),.08,.01,m['recess'],y+t-.12)
    polycurve('slab',out,t,.07,m['shell'],y)
def L11(m):
    # an empty diagram, and a strip to write on with one long empty slot: no name, no count
    board(3.5,5.9,m,cx=-2.8,rim=.2); column(-2.8,.95,.86,1.1,m,.3,box=2.5)
    slab(1.8,0,5.3,3.3,m,[(.36,.85,4.58,1.6)],y=-.5); pencil((.75,-.62,1.55),(3.6,-2.0,5.4),m,4.7,.3); shoot('L11',7,9)
def L12(m):
    board(7.0,5.0,m,cx=-.9)
    for g in (-1,1): lev(-1.45+g*1.2,1.75,2.1,m,.34); electron(-1.45+g*1.2,0.0,1.75,m,scale=2.8)
    tile(2.75,0,2.1,2.5,m,-1.5,.5,.38,'violet'); flat('?',2.75,-1.56,1.27,1.7,m['white'],.18); shoot('L12',5)
def L13(m):
    # three cards: N atoms over a masked well
    for x in (-2.85,0,2.85):
        w,h=2.6,4.7; o=rrect(x,h/2,w,h,.42); q=rrect(x,1.05,1.75,1.25,.26)
        note('card',(x,0,h/2),w=w,h=h); note('well',(x,0,1.05),w=1.75,h=1.25)
        polycurve('card',o.difference(q),.6,.08,m['shell'],0); polycurve('qb',q.buffer(.03),.1,.01,m['well'],.36); flat('?',x,.36,1.05,1.05,m['white'],.12)
        atom('N',x,-.35,3.1,.95,m,look=(6,-9))
    shoot('L13',7)
TEN=(('H',1),('He',0),('Li',1),('Be',0),('B',1),('C',2),('N',3),('O',2),('F',1),('Ne',0))
def L14(m):
    r=.5; w,h=3.75,1.1; g=.13; e=.2; W=2*w+g+2*e; H=5*h+4*g+2*e; D=1.25; note('board',(0,0,H/2),w=W,h=H)
    out=rrect(0,H/2,W,H,.45); hs_=[]
    for i,(el,b) in enumerate(TEN):
        cx=(-1 if i%2==0 else 1)*(w+g)/2; z=e+(4-i//2)*(h+g); q=rrect(cx,z+h/2,w,h,.24); note('cell',(cx,0,z+h/2),w=w+.18,h=h+.18,pair=el.lower()+'2'); hs_.append(q); out=out.difference(q)
        polycurve('back',q.buffer(.03),.1,.01,m['field'],D-.2); polycurve('lin',q.buffer(.01).difference(q.buffer(-.018)),D-.3,.008,m['field'],.1)
        pair(el,cx,.42,z+r+.02,r,b,m,near=1.75,far=2.55,sr=.13,gap=.46,look=(4,-8),big=1.42)
    polycurve('cab',out,D,.05,m['shell'],0); shoot('L14',4,6,soft=True)

import argparse
from PIL import Image
ap=argparse.ArgumentParser(description='Renders MO map pictures and writes scenes.json.')
ap.add_argument('ids',nargs='*',help='L0 ... L14, L14-empty; none means all')
ap.add_argument('--list',action='store_true',help='no render: only write the list')
ap.add_argument('--px',type=int,default=1400,help='pixels along the longer side of the subject')
ap.add_argument('--samples',type=int,default=40)
ap.add_argument('--to',default=REPO+'/src/modules/mo/art/map',help='folder for the .webp files and scenes.json')
a=ap.parse_args(); ALL=[f'L{i}' for i in range(15)]+['L14-empty']
IDS=a.ids or ALL; PX,SPP,RENDER=a.px,a.samples,not a.list; os.makedirs(a.to,exist_ok=True)
def pack(name):
    im=Image.open(f'{OUT}/{name}.png'); im.save(f'{a.to}/{name}-desk.webp',quality=86,alpha_quality=92,method=6)
    im.thumbnail((900,900),Image.LANCZOS); im.save(f'{a.to}/{name}-phone.webp',quality=86,alpha_quality=92,method=6)
def save(name,W,H,subject,labels,objs):
    f=a.to+'/scenes.json'; d=json.load(open(f)) if os.path.exists(f) else {}
    im=Image.new('L',(W,H)); im.thumbnail((900,900))
    d[name]=dict(size=dict(desk=[W,H],phone=list(im.size)),box=dict(desk=subject,phone=subject),labels=dict(desk=labels,phone=labels),objects=objs)
    with open(f,'w') as h:   # one object a line, so a change reads well in a diff
        J=lambda v: json.dumps(v,ensure_ascii=False)
        h.write('{\n'+',\n'.join(f'  "{k}": {{\n    "size": {J(d[k]["size"])},\n    "box": {J(d[k]["box"])},\n    "labels": {J(d[k]["labels"])},\n    "objects": [\n'+',\n'.join('      '+J(o) for o in d[k]['objects'])+'\n    ]\n  }' for k in ALL if k in d)+'\n}\n')
for i in dict.fromkeys(i.replace('-empty','') for i in IDS): globals()[i](start())
