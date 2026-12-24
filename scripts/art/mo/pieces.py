# The loose pieces of the lesson board (levels, electrons, atom balls), the board itself, and pieces.json.
# One straight camera for all of them, so a piece can sit anywhere. How to run it: README.md in this folder.
import sys,json,argparse; sys.dont_write_bytecode=True; sys.path.insert(0,__file__.rsplit('/',1)[0])
from kit import *
from PIL import Image
WALL=.46
ap=argparse.ArgumentParser(description='Renders the lesson board pieces and writes pieces.json.')
ap.add_argument('names',nargs='*',help='board level-mo level-ao up down up-ao down-ao atom-H ... atom-Ne; none means all')
ap.add_argument('--list',action='store_true',help='no render: only write pieces.json')
ap.add_argument('--px',type=float,default=176,help='pixels per scene unit')
ap.add_argument('--samples',type=int,default=128)
ap.add_argument('--to',default=REPO+'/src/modules/mo/art/pieces')
a=ap.parse_args(); META={}; os.makedirs(a.to,exist_ok=True)
def shelf(cx,z,w,m,catch=False):
    o=polycurve('shelf',rrect(cx,z-.085,w,.17,.085),WALL+.05,.04,m['lv']); o.is_shadow_catcher=catch
def lights():
    c=(0,0,0); area((-5,-7,7.5),c,4,1150,'#fff8ee',disk=True); area((7,-3,2),c,1.2,110,'#d5cbff',7); area((1,-14,1),c,6,300,'#fffaf5',gloss=False)
GLOW=2.4
def ball_lights():
    """For the balls, which the app shows as small as 30 px: one broad soft highlight at the top of the ball, clear of the letter, and no pale rim."""
    c=(0,0,0); area((-5,-7,7.5),c,4,1150,'#fff8ee',disk=True,gloss=False); area((7,-3,2),c,1.2,110,'#d5cbff',7,gloss=False); area((1,-14,1),c,6,300,'#fffaf5',gloss=False)
    # a glowing disc that only mirrors see; its reflection is a broad soft band near the ball's top
    m=mat('glow','#fffaf2'); b=m.node_tree.nodes['Principled BSDF'].inputs; b['Emission Color'].default_value=lin('#fffaf2'); b['Emission Strength'].default_value=GLOW
    bpy.ops.mesh.primitive_circle_add(vertices=64,radius=1,fill_type='NGON',location=(-.25,-.3,1.75)); o=bpy.context.object; o.data.materials.append(m)
    o.scale=(1.7,.55,1); o.visible_camera=o.visible_diffuse=o.visible_shadow=False
    # what a ball mirrors at its edge is dark, not the pale room
    n=bpy.context.scene.world.node_tree; bg=n.nodes['Background']; dark=n.nodes.new('ShaderNodeBackground'); dark.inputs[0].default_value=lin('#2a2060'); dark.inputs[1].default_value=.25
    mix=n.nodes.new('ShaderNodeMixShader'); n.links.new(n.nodes.new('ShaderNodeLightPath').outputs['Is Glossy Ray'],mix.inputs[0]); n.links.new(bg.outputs[0],mix.inputs[1]); n.links.new(dark.outputs[0],mix.inputs[2])
    n.links.new(mix.outputs[0],n.nodes['World Output'].inputs[0])
    for q in bpy.context.scene.objects:
        if q.is_shadow_catcher: q.visible_glossy=False
def save(name,W,H,q,**k):
    META[name]=dict(px=[W,H],**k)
    if a.list or (a.names and name not in a.names): return False
    render(name,W,H,a.samples,**q); Image.open(f'{OUT}/{name}.png').save(f'{a.to}/{name}.webp',quality=95 if name=='board' else 86,alpha_quality=92,method=6); return True
def piece(name,w,h,ax,ay,build,**k):
    """A frame of w by h units with the piece's anchor at (ax, ay) from its top left corner."""
    if not a.list and (not a.names or name in a.names):
        reset(); m=M(); m['lv']=mat('lv',LEVEL,.36,.3); m['pale']=mat('ghost','#8375cc',.4,.3); catcher('wall',WALL); build(m); (ball_lights if k['kind']=='atom' else lights)()
        c=camera((w/2-ax,.2,0),0,9,30,ortho=max(w,h)); c.data.shift_y=(ay-h/2)/max(w,h)
    save(name,round(w*a.px),round(h*a.px),dict(fade=.16,strength=.6),w=w,h=h,ax=ax,ay=ay,**k)
# anchor of a level: the middle of its top edge
piece('level-mo',2.8,1.8,1.1,.5,lambda m:shelf(0,0,1.18,m),kind='level',set='mo',width=1.18)
piece('level-ao',2.4,1.8,.9,.5,lambda m:shelf(0,0,.80,m),kind='level',set='ao',width=.80)
# anchor of an electron: its foot
def el(down,material):
    def b(m): shelf(0,0,3,m,catch=True); arrow(0,.1,0,m,down=down,material=material,t=.22,r=.06,rot=.32)
    return b
for n,d,mt,s in (('up',0,'gold','mo'),('down',1,'gold','mo'),('up-ao',0,'pale','ao'),('down-ao',1,'pale','ao')): piece(n,1.2,1.3,.45,1.0,el(d,mt),kind='electron',set=s,up=not d)
# anchor of an atom: the ball's middle
R=.68
# letters 1.36 times the map's, so they read at 30 px
for e,(c,i) in BALLS.items():
    piece('atom-'+e,3.4,3.2,1.3,1.3,lambda m:ball(0,-.3,0,R,e,mat('ball',c,.32,.6,coat_rough=.3),mat('ink',i,.6,spec=.1),size=SIZE.get(e,1.12)*1.36,look=(1,-9)),kind='atom',el=e,r=R)
# the board: half the pieces' pixels per unit; (0, 0) of the lesson is the middle of its field
W,H,PX=10.2,7.7,a.px/2; fw,fh=W+1.6,H+1.7
if not a.list and (not a.names or 'board' in a.names):
    reset(); m=M(); m['field']=mat('f2',FIELD,.6); catcher('floor',0); stage(0,0,W,H,m,WALL-.42,rim=.24,rad=.46)
    c=(0,0,H/2); area((-7,-9,H/2+9),c,6,2500,'#fff8ee',disk=True); area((W*.9,-3,H/2+2),c,1.2,260,'#d5cbff',9); area((0,-18,H/2+1),c,8,800,'#fffaf5',gloss=False)
    camera((0,0,H/2-.35),0,9,40,ortho=max(fw,fh))
save('board',round(fw*PX),round(fh*PX),dict(fade=.07),w=fw,h=fh,field=dict(left=.0678,top=.0581,w=W,h=H),kind='board')
with open(a.to+'/pieces.json','w') as f: f.write('{\n'+',\n'.join(f'  "{k}": {json.dumps(v)}' for k,v in META.items())+'\n}\n')
