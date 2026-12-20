import bpy, numpy as np
from mathutils import Vector, Matrix
from math import pi,sin
from pathlib import Path
p=Path(__file__).parent
s=bpy.context.scene
C=bpy.data.collections['PÉPIN · sculpt, eyes and editable strand grooms']
rng=np.random.default_rng(245)
def weights(x,a,b,c,d):
 lo=np.clip((x-a)/(b-a),0,1);hi=np.clip((d-x)/(d-c),0,1)
 return lo*lo*(3-2*lo)*hi*hi*(3-2*hi)
def face_deform(q):
 q=np.asarray(q);x,y,z=np.moveaxis(q,-1,0)
 # Narrow the lip and pads rather than shrinking the entire broad head.
 mux=weights(z,1.34,1.43,1.52,1.61)*weights(y,-.82,-.73,-.56,-.42)
 cheek=weights(z,1.36,1.48,1.60,1.73)*weights(abs(x),.10,.19,.29,.37)*weights(y,-.69,-.57,-.43,-.28)
 outer=weights(abs(x),.24,.33,.39,.45)*weights(z,1.50,1.56,1.76,1.84)
 bridge=weights(abs(x),-.08,0,.044,.115)*weights(z,1.54,1.61,1.71,1.80)*weights(y,-.77,-.65,-.54,-.45)
 return np.stack([x*(1-.12*mux-.034*cheek), y+.023*mux+.016*cheek-.009*bridge, z+.009*mux+.008*outer-.008*bridge],axis=-1)
def points_data(d):
 attr=d.attributes['position'].data;a=np.empty(len(attr)*3,dtype=np.float32);attr.foreach_get('vector',a);return attr,a.reshape((-1,5,3))
for o in list(C.objects):
 n=o.name
 if n.startswith(('Pépin / face sculpt','Black leathery nose','Nostril')):
  if n.startswith('Nostril'):
   o.location=face_deform(np.array(o.location)); o.scale.x*=.89
  else:
   for v in o.data.vertices:v.co=face_deform(np.array(v.co))
 if n.startswith(('Shadow at lip','Philtrum','Individual tapered')):
  for spl in o.data.splines:
   for bp in spl.bezier_points:
    v=np.array(bp.co)
    if n.startswith('Individual'):
     sgn=np.sign(v[0])
     far=max(0,min(1,(abs(v[0])-.13)/.3))
     v[0]-=sgn*.021*far;v[1]+=.061*far
     v[2]+=.014*sin(float(n.split('.')[-1])*.7)*far if '.' in n else 0
    bp.co=face_deform(v)
  o.data.bevel_depth*=.58 if n.startswith('Individual') else .79
 if n.startswith('Face fringe'):
  attr,a=points_data(o.data)
  a=face_deform(a).astype('f')
  # Temple fringe swept down into the lower ruff, with a mid-length jaw fringe.
  roots=a[:,0,:];x,y,z=roots.T;ww=weights(abs(x),.15,.245,.355,.43)*weights(z,1.35,1.43,1.61,1.75)
  for j,t in enumerate([0,.2,.48,.77,1]):
   a[:,j,0]+=np.sign(x)*ww*.022*t*t
   a[:,j,2]-=ww*.038*t*t
  attr.foreach_set('vector',a.ravel())
 if n.startswith('Directional coat'):
  attr,a=points_data(o.data); roots=a[:,0,:].copy();old=a-roots[:,None,:];x,y,z=roots.T
  # Coherent narrow locks and soft parting ridges from the chin, taper down with gravity.
  wt=weights(z,.53,.82,1.37,1.59)*weights(y,-.68,-.56,-.35,-.17)
  clump_sin=np.sin(x*44+z*14+np.sin(z*19)*.9)
  layer=np.cos(z*21+x*11)*.5+.5
  lens=(.102+.063*(.5+.5*clump_sin)+.026*layer)*rng.uniform(.82,1.14,len(x))
  target=np.stack([x*.26+clump_sin*.035, -.043+.011*np.cos(z*29+x*54),-lens],axis=1)
  for j,t in enumerate([0,.2,.48,.77,1]):
   q=target*t
   q[:,0]+=np.sign(x)*(.022+.011*layer)*sin(pi*t)
   q[:,1]-=sin(pi*t)*(.017+.009*layer)
   q[:,2]+=.013*sin(pi*t)
   q+=rng.normal(0,.0055,(len(x),3))*t
   a[:,j,:]=roots+old[:,j,:]*(1-wt[:,None]*.91)+q*wt[:,None]*.91
  attr.foreach_set('vector',a.astype('f').ravel())
  # Silky taper: thinnest at ends, subtle density contrast between locks.
  rd=o.data.attributes['radius'].data; arr=np.empty(len(rd),np.float32);rd.foreach_get('value',arr)
  arr=arr.reshape(-1,5)
  arr*=1-wt[:,None]*np.array([.18,.21,.27,.31,.10])[None,:]
  rd.foreach_set('value',arr.astype('f').ravel())
 if n.startswith('Inset velvet pinna'):
  for v in o.data.vertices:
   # A fine dark margin instead of a broad pink triangle.
   x,y,z=v.co
   sign=1 if x>0 else -1; cx=sign*(.245+.25*(z-1.84))
   v.co.x=.89*(x-cx)+cx
   v.co.y+=.006
 if n.startswith('Ear tufts'):
  attr,a=points_data(o.data);rr=a[:,0,:];ww=weights(rr[:,2],2.035,2.105,2.21,2.27)
  a[:,1:,:]=rr[:,None,:]+(a[:,1:,:]-rr[:,None,:])*(1-.22*ww[:,None,None])
  attr.foreach_set('vector',a.astype('f').ravel())
 if n.startswith('Upper eyelid'):
  # A fine almond hood with subtly asymmetric tilt, still broad-eyed in soft light.
  spl=o.data.splines[0]
  for k,v in enumerate(spl.bezier_points):
   f=k/(len(spl.bezier_points)-1)
   v.co.z-=.008*sin(pi*f)**2
   v.co.y-=.002*sin(pi*f)
  o.data.bevel_depth*=.78
 if n.startswith('Lower wetline'):
  o.data.bevel_depth*=.70
 if n.startswith('Olive iris /'):
  cc=o.data.color_attributes['Iris fibers']
  for v in cc.data:
   r,g,b,A=v.color
   L=(r+g+b)/3
   v.color=(r*.61+L*.22,g*.76+L*.16,b*.84+L*.28,A)
for mname in ['Ear interior / warm near-black leather','Black nose, lightly textured']:
 m=bpy.data.materials[mname]; nodes=m.node_tree.nodes
 for a in nodes:
  if a.type=='VALTORGB':
   for k in a.color_ramp.elements:
    r,g,b,A=k.color
    k.color=(r*.61,g*.68,b*.74,A)
 if 'nose' in mname.lower():nodes['Principled BSDF'].inputs['Coat Weight'].default_value=.12
wh=bpy.data.materials['Whiskers / translucent dark sable'].node_tree.nodes['Principled BSDF']
wh.inputs['Base Color'].default_value=(.022,.019,.016,1)
hair=bpy.data.materials['Individual black guard hairs'].node_tree.nodes
for n in hair:
 if n.type=='BSDF_HAIR_PRINCIPLED':
  n.inputs['Roughness'].default_value=.46;n.inputs['Radial Roughness'].default_value=.56
  n.inputs['Color'].default_value=(.0055,.0044,.00365,1)
def area(name,pos,target,c,e,size,gloss=False):
 d=bpy.data.lights.new(name,'AREA');d.color=c;d.energy=e;d.shape='RECTANGLE';d.size=size;d.size_y=size*2.4
 o=bpy.data.objects.new(name,d);s.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();o.visible_glossy=gloss;o.visible_camera=False
area('Very soft chest bounce / mirror',(1.34,.60,1.37),(0,.40,1.10),(1,.84,.72),40,1.45)
area('Black fur edge without broad shine',(-2.08,.10,2.16),(0,.20,1.36),(.88,.94,1),105,1.44)
mirror=bpy.data.objects['03 / true mirror']
mirror.location=(2.85,-3.69,1.77)
mirror.rotation_euler=(Vector((.406,.61,1.26))-mirror.location).to_track_quat('-Z','Y').to_euler()
mirror.data.lens=54
root=bpy.data.objects['PEPIN / rotate all geometry']
# Subtle real head tilt: transform the entire assembled facial subsystem about neck.
headpivot=Vector((0,-.22,1.57));head=bpy.data.objects.new('Head assembly / editable tilt',None);C.objects.link(head);head.parent=root;head.location=headpivot
bpy.context.view_layer.update()
for o in list(C.objects):
 if o is head or o is root:continue
 if o.name.startswith(('Pépin / face sculpt','Face fringe','Ear','Inset velvet','Olive iris','Low-light oval','Upper eyelid','Lower wetline','Black leathery nose','Nostril','Shadow at lip','Philtrum','Individual tapered')):
  local_pos=o.location.copy();o.parent=head;o.location=local_pos-headpivot
head.rotation_euler.y=.055;head.rotation_euler.x=-.020
s.camera=mirror;root.rotation_euler.z=3.15
s.cycles.samples=62;s.cycles.adaptive_threshold=.027;s.cycles.use_denoising=False
s.render.threads=6;s.render.resolution_x=830;s.render.resolution_y=1120;s.render.resolution_percentage=100
bpy.ops.wm.save_as_mainfile(filepath=str(p/'Minuit-Pepin-Mirror-V2.blend'),compress=True)
