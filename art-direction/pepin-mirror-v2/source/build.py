import bpy, math, numpy as np, pathlib, random
from mathutils import Vector, Quaternion
from math import pi,sin,cos,sqrt
folder=pathlib.Path(__file__).parent
bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(42)
rng=np.random.default_rng(542)
scene=bpy.context.scene
def mat(n,col,r=.5,m=0):
 a=bpy.data.materials.new(n); a.use_nodes=True; s=a.node_tree.nodes['Principled BSDF']; s.inputs['Base Color'].default_value=(*col,1); s.inputs['Roughness'].default_value=r;s.inputs['Metallic'].default_value=m; return a
def noise_mat(n,c1,c2,r,scale,strength=.2,distance=.035,m=0,st=(1,1,1)):
 a=mat(n,c1,r,m); N=a.node_tree.nodes; L=a.node_tree.links; s=N['Principled BSDF'];t=N.new('ShaderNodeTexCoord');f=N.new('ShaderNodeVectorMath');f.operation='MULTIPLY';f.inputs[1].default_value=st
 p=N.new('ShaderNodeTexNoise');p.inputs['Scale'].default_value=scale;p.inputs['Detail'].default_value=4;p.inputs['Roughness'].default_value=.6
 ramp=N.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].color=(*c1,1);ramp.color_ramp.elements[1].color=(*c2,1)
 bump=N.new('ShaderNodeBump');bump.inputs['Strength'].default_value=strength;bump.inputs['Distance'].default_value=distance
 L.new(t.outputs['Object'],f.inputs[0]);L.new(f.outputs[0],p.inputs[0]);L.new(p.outputs['Fac'],ramp.inputs[0]);L.new(ramp.outputs[0],s.inputs['Base Color']);L.new(p.outputs['Fac'],bump.inputs['Height']);L.new(bump.outputs[0],s.inputs['Normal'])
 return a
def addmat(o,m):
 o.data.materials.append(m)
 if o.type=='MESH':
  for p in o.data.polygons:p.use_smooth=True
 return o
def move(o,c):
 for cc in list(o.users_collection):cc.objects.unlink(o)
 c.objects.link(o);return o
def mesh(n,v,f,m=None):
 a=bpy.data.meshes.new(n);a.from_pydata(v,[],f);a.update();o=bpy.data.objects.new(n,a);scene.collection.objects.link(o)
 if m:addmat(o,m)
 return o
def ball(n,loc,scale,m=None,rot=None):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=20,location=loc);o=bpy.context.object;o.name=n;o.scale=scale
 if rot:o.rotation_euler=rot
 if m:addmat(o,m)
 return o
def cube(n,loc,scale,m,bevel=0,rot=0):
 vs=[(scale[0]*x*.5,scale[1]*y*.5,scale[2]*z*.5) for z in (-1,1) for y in (-1,1) for x in (-1,1)]
 faces=[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)]
 o=mesh(n,vs,faces);o.location=loc;o.rotation_euler.z=rot
 o.data.materials.append(m)
 if bevel:
  b=o.modifiers.new('Worn edges','BEVEL');b.width=bevel;b.segments=2
 return o
def tube(n,pts,diam,m):
 d=bpy.data.curves.new(n,'CURVE');d.dimensions='3D';d.resolution_u=10;d.bevel_depth=diam;d.bevel_resolution=2;s=d.splines.new('BEZIER');s.bezier_points.add(len(pts)-1)
 for p,v in zip(s.bezier_points,pts):p.co=v;p.handle_left_type=p.handle_right_type='AUTO'
 o=bpy.data.objects.new(n,d);scene.collection.objects.link(o);o.data.materials.append(m);return o
def blend(name,objects,m,voxel=.018):
 bpy.ops.object.select_all(action='DESELECT')
 for o in objects:o.select_set(True)
 bpy.context.view_layer.objects.active=objects[0];bpy.ops.object.join();o=objects[0];o.name=name
 bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
 o.data.remesh_voxel_size=voxel;bpy.ops.object.voxel_remesh()
 o.data.materials.clear();addmat(o,m)
 p=o.modifiers.new('Sculpt smoothing','SMOOTH');p.factor=.85;p.iterations=7;bpy.ops.object.modifier_apply(modifier=p.name)
 p=o.modifiers.new('Smooth surface','SUBSURF');p.levels=1;bpy.ops.object.modifier_apply(modifier=p.name)
 return o
c=bpy.data.collections.new('PÉPIN · sculpt, eyes and editable strand grooms');scene.collection.children.link(c)
catroot=bpy.data.objects.new('PEPIN / rotate all geometry',None);c.objects.link(catroot)
def cat(o):move(o,c);o.parent=catroot;return o
black=noise_mat('Coat base / near-black brown with directional sheen',(.003,.0025,.0021),(.008,.006,.0048),.57,22,.18,.02,st=(1,2,1))
bs=black.node_tree.nodes['Principled BSDF'];bs.inputs['Sheen Weight'].default_value=.24;bs.inputs['Sheen Roughness'].default_value=.48
dm=mat('Soft eyelids / charcoal leather',(.011,.009,.007),.48)
nosemat=noise_mat('Black nose, lightly textured',(.004,.0031,.0025),(.013,.010,.008),.36,57,.25,.012)
nosemat.node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value=.22
earmat=noise_mat('Ear interior / warm near-black leather',(.022,.012,.01),(.069,.038,.032),.57,12,.16,.029)
whisk=mat('Whiskers / translucent dark sable',(.057,.042,.032),.42)
dark=mat('Mouth / nostrils',(.002,.0016,.0015),.7)
# Portrait proportions: crouched broad rough mass, shallow facial bridge, big chest, low rear.
b=[ball('ribcage',(0,.04,.82),(.43,.53,.66)),ball('haunch mass',(0,.47,.45),(.51,.55,.45)),ball('chest',(0,-.23,.94),(.43,.36,.52)),ball('throat',(0,-.28,1.26),(.32,.31,.48)),ball('neck connection',(0,-.07,1.30),(.35,.35,.29))]
for s in (-1,1):
 b += [ball('fore thigh',(s*.225,-.34,.70),(.17,.19,.43),rot=(-.09,0,0)),ball('fore wrist',(s*.215,-.44,.33),(.117,.139,.30),rot=(-.06,0,0)),ball('front paw',(s*.205,-.53,.117),(.139,.192,.106)),ball('folded thigh',(s*.382,.30,.44),(.24,.38,.42),rot=(.25,0,0)),ball('rear hock',(s*.38,.54,.20),(.19,.29,.20)),ball('rear paw',(s*.394,.22,.11),(.168,.29,.104))]
for x,y,z,r in [(.3,.67,.22,.13),(.49,.67,.153,.135),(.67,.55,.137,.132),(.78,.32,.128,.13),(.83,.10,.13,.122),(.80,-.13,.13,.115),(.70,-.36,.12,.106),(.56,-.55,.115,.097),(.38,-.64,.105,.088),(.19,-.67,.09,.075)]:
 b.append(ball('tail mass',(x,y,z),(r*1.15,r*1.37,r*.88)))
body=cat(blend('Pépin / continuous seated torso and plume-tail core',b,black))
h=[ball('braincase',(0,-.25,1.63),(.372,.322,.335)),ball('wide head wedge',(0,-.35,1.57),(.36,.282,.275)),ball('chin',(0,-.477,1.377),(.174,.168,.139)),ball('nose ridge',(0,-.554,1.564),(.107,.117,.18)),ball('forehead',(0,-.34,1.785),(.29,.233,.183))]
for s in (-1,1):
 h.extend([ball('cheekbone',(s*.224,-.381,1.521),(.151,.211,.200),rot=(0,s*.22,0)),ball('whisker pad',(s*.101,-.598,1.479),(.105,.101,.088),rot=(0,s*-.24,0))])
head=cat(blend('Pépin / face sculpt',h,black,.012))
# Individually sculpted pinnae: closed tapering skin and matching inset folds.
def ear(s):
 levels=[(s*.230,-.19,1.805,.165,.100),(s*.274,-.161,1.934,.158,.081),(s*.311,-.137,2.062,.107,.056),(s*.345,-.11,2.145,.055,.032),(s*.364,-.088,2.175,.022,.013),(s*.368,-.082,2.186,.001,.004)]
 def sample(t,th):
  q=min(len(levels)-1.0001,t*(len(levels)-1));i=int(q);f=q-i
  x,y,z,w,a=[(1-f)*levels[i][j]+f*levels[i+1][j] for j in range(5)]
  return (x+w*cos(th),y+a*sin(th)+cos(th)*s*.055*(1-t),z)
 v=[sample(i/24,j*2*pi/32) for i in range(25) for j in range(32)]; f=[(32*i+j,32*i+(j+1)%32,32*(i+1)+(j+1)%32,32*(i+1)+j) for i in range(24) for j in range(32)]
 o=cat(mesh('Ear pinna '+str(s),v,f,black));p=o.modifiers.new('Silhouette sculpt','SUBSURF');p.levels=1
 v=[Vector(sample(.16+.72*i/18,pi*1.16+pi*.68*j/14))+Vector((0,-.005,-.005)) for i in range(19) for j in range(15)]
 f=[(15*i+j,15*i+j+1,15*(i+1)+j+1,15*(i+1)+j) for i in range(18) for j in range(14)]
 em=cat(mesh('Inset velvet pinna '+str(s),v,f,earmat));p=em.modifiers.new('Soft inner cartilage','SUBSURF');p.levels=1
 return o
ears=[ear(s) for s in (-1,1)]
# Cat eyes, inlaid elliptical layered cornea. Sclera absent except subtle olive limbal ring.
iris=mat('Iris / yellow green with hazel close to pupil',(.18,.28,.071),.49)
N=iris.node_tree.nodes;L=iris.node_tree.links;sh=N['Principled BSDF'];a=N.new('ShaderNodeVertexColor');a.layer_name='Iris fibers';L.new(a.outputs[0],sh.inputs['Base Color']);sh.inputs['Specular IOR Level'].default_value=.34;sh.inputs['Coat Weight'].default_value=.25;sh.inputs['Coat Roughness'].default_value=.085
pupil=mat('Soft black shaded pupil',(.001,.0013,.00072),.16);pupil.node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value=.62
limb=mat('Eye wetline / muted olive charcoal',(.025,.036,.016),.29)
# Almond patch slightly down toward nose; front face curves into profile at outer tips.
def eye(s):
 cx=s*.189; cz=1.666
 def loc(r,th,bulge=0):
  dx=.092*r*cos(th); dy=(-.632+.235*s*dx+.052*r*r)-bulge
  dz=.070*r*sin(th)*(.94-.13*s*cos(th))+.19*s*dx
  return (cx+dx,dy,cz+dz)
 M=128;R=22;vs=[loc(j/R,k*2*pi/M) for j in range(R+1) for k in range(M)]
 fs=[(j*M+k,j*M+(k+1)%M,(j+1)*M+(k+1)%M,(j+1)*M+k) for j in range(R) for k in range(M)]
 eye=cat(mesh('Olive iris / '+str(s),vs,fs,iris));co=eye.data.color_attributes.new(name='Iris fibers',type='FLOAT_COLOR',domain='POINT')
 for j in range(R+1):
  r=j/R
  for k in range(M):
   t=k*2*pi/M;n=(sin(t*31+r*23)*.11+sin(t*57-r*8)*.08+sin(t*15+r*14)*.055)*min(r*6,1)
   if r<.35: col=(.14+n*.29,.116+n*.24,.033+n*.12)
   elif r<.83: col=(.182+n*.37,.225+n*.40,.052+n*.18)
   else: col=(.084+n*.20,.133+n*.24,.032+n*.10)
   if r>.923:col=tuple(x*.38 for x in col)
   co.data[j*M+k].color=(*(max(.005,x) for x in col),1)
 # Midly expanded vertical feline pupils: indoor light, no synthetic highlighting.
 vs=[(cx,-.645,cz)]
 for k in range(70):
  t=2*pi*k/70; x=.049*cos(t); z=.052*sin(t)
  vs.append((cx+x,-.644+.235*s*x+.052*((x/.092)**2+(z/.070)**2),cz+z+.19*s*x))
 cat(mesh('Low-light oval pupil / '+str(s),vs,[(0,k+1,(k+1)%70+1) for k in range(70)],pupil))
 top=[loc(1,k*pi/20,.003) for k in range(21)]
 bot=[loc(1,pi+k*pi/20,.002) for k in range(21)]
 cat(tube('Upper eyelid',top,.008,dm));cat(tube('Lower wetline',bot,.006,limb))

for s in (-1,1):eye(s)
# Rounded triangular nose plus cleft; not a pink cartoon snout.
v=[(-.075,-.714,1.535),(-.045,-.73,1.557),(0,-.746,1.551),(.045,-.73,1.557),(.075,-.714,1.535),(.05,-.75,1.50),(0,-.766,1.483),(-.05,-.75,1.5),(0,-.780,1.526),(0,-.665,1.525)]
f=[(i,(i+1)%8,8) for i in range(8)]+[(i,9,(i+1)%8) for i in range(8)]
o=cat(mesh('Black leathery nose',v,f,nosemat));p=o.modifiers.new('Rounded planum','SUBSURF');p.levels=2
for s in (-1,1):
 cat(ball('Nostril',(s*.033,-.760,1.512),(.025,.017,.012),dark,rot=(0,s*-.27,0)))
 cat(tube('Shadow at lip',[(0,-.705,1.443),(s*.054,-.704,1.425),(s*.128,-.674,1.427),(s*.186,-.630,1.446)],.007,dark))
 for i in range(9):
  z=1.425+i*.015; x=s*(.08+.016*(i%4)); y=-.692+abs(x)*.2
  end=(s*(.34+i*.016),-.808+i*.024,z+(.020 if i>4 else -.031)-.042*(i%3))
  cat(tube('Individual tapered mystacial whisker',[(x,y,z),(s*.225,y-.035,z+.022),end],.00135+(i%3)*.00016,whisk))
cat(tube('Philtrum',[(0,-.763,1.494),(0,-.732,1.470),(0,-.706,1.442)],.006,dark))
# Groom: actual 3D rendered Curves, direction and length vary across face, ruff, ears, sides and plume.
fur=mat('Individual black guard hairs',(.012,.009,.007),.63)
N=fur.node_tree.nodes;L=fur.node_tree.links;N.clear();out=N.new('ShaderNodeOutputMaterial');s=N.new('ShaderNodeBsdfHairPrincipled');s.parametrization='COLOR';s.inputs['Color'].default_value=(.0042,.00285,.00215,1);s.inputs['Roughness'].default_value=.52;s.inputs['Radial Roughness'].default_value=.62;s.inputs['IOR'].default_value=1.46;L.new(s.outputs[0],out.inputs[0])
def groom(name,objects,n,zone):
 print('Build',name,flush=True)
 points=[]; normals=[]; weights=[]
 for o in objects:
  d=o.data; d.calc_loop_triangles()
  for t in d.loop_triangles:
   if t.area>.0000001:
    points.append([o.matrix_world@d.vertices[i].co for i in t.vertices]);normals.append([o.matrix_world.to_3x3()@d.vertices[i].normal for i in t.vertices]);weights.append(t.area)
 p=rng.choice(len(weights),n,p=np.array(weights)/sum(weights));p0=np.asarray(points,dtype=np.float32)[p];pN=np.asarray(normals,dtype=np.float32)[p]
 u=np.sqrt(rng.random(n))[:,None];v=rng.random(n)[:,None];w=np.hstack([1-u,u*(1-v),u*v])[:,:,None]
 P=np.sum(p0*w,axis=1);nn=np.sum(pN*w,axis=1); nn/=np.maximum(1e-6,np.linalg.norm(nn,axis=1)[:,None]);x,y,z=P.T
 if zone==0:
  tail=(z<.31)&(x>.53)
  chest=(y<-.35)&(z>.65)&(z<1.51)
  side=(abs(x)>.31)&(z>.25)
  lens=np.where(tail,.145,np.where(chest,.135,np.where(side,.102,.072)))
  lens=np.where((z<.28)&(~tail),.035,lens)
  D=np.stack([np.sign(x)*.18,np.full(n,.28),np.full(n,-1)],axis=1)
  D[tail]=[.06,-.85,-.2]
  D[chest,0]=np.sign(x[chest])*.52
 elif zone==1:
  near=(y<-.56)&(z>1.55)&(z<1.787)&(abs(x)>.072)&(abs(x)<.305)
  exclude=(y<-.7)&(abs(x)<.083)
  keep=~(near|exclude)
  P=P[keep];nn=nn[keep];x,y,z=P.T;n=len(P)
  lens=np.where((z<1.57)&(abs(x)>.18),.085,np.where(z>1.82,.05,.022))
  D=np.stack([np.sign(x)*.77,np.full(n,.33),np.where(z>1.74,.47,-.72)],axis=1)
 else:
  lens=np.where(z>2.12,.057,.028)
  D=np.stack([np.sign(x)*.3,np.full(n,.16),np.full(n,1.)],axis=1)
 D-=np.sum(D*nn,axis=1)[:,None]*nn;D+=nn*.32+rng.normal(0,.14,(n,3));D/=np.maximum(1e-6,np.linalg.norm(D,axis=1)[:,None])
 lens=(lens*rng.uniform(.46,1.47,n))[:,None]
 rnd=rng.normal(0,.055,(n,3)); ts=np.array([0,.20,.48,.77,1.0])
 arr=np.array([(P+lens*(D*t+nn*(.23*sin(pi*t)-.13*t*t)+rnd*t*t)) for t in ts]).transpose(1,0,2).reshape(-1,3).astype('f')
 d=bpy.data.hair_curves.new(name);d.add_curves([5]*n);d.attributes['position'].data.foreach_set('vector',arr.ravel())
 rad=d.attributes.new(name='radius',type='FLOAT',domain='POINT');ra=(rng.uniform(.00042,.00112,n)[:,None]*np.array([1.,.96,.78,.42,.04])[None,:]).astype('f');rad.data.foreach_set('value',ra.ravel())
 o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);d.materials.append(fur);cat(o)
groom('Directional coat / ruff, body and heavy plume',[body],73000,0)
groom('Face fringe / clear eyelids and nose',[head],28500,1)
groom('Ear tufts / distinct pointed edge',[ears[0],ears[1]],5600,2)
# Building materials and actual planar reflection.
parquets=[noise_mat('Oak / '+str(i),(.058+.012*i,.032+.007*i,.013+.003*i),(.245+.015*i,.131+.010*i,.059+.004*i),.48,4.8,.28,.018,st=(.45,34,12)) for i in range(5)]
wall=noise_mat('Blue-grey old Paris paint',(.065,.089,.11),(.104,.136,.15),.84,3.2,.28,.028)
trim=mat('Paris moulding / dusty smoky blue',(.095,.12,.14),.69)
sill=mat('Painted antique white / window jamb',(.42,.37,.29),.62)
brass=noise_mat('Mirror / rubbed antique brass',(.11,.05,.017),(.46,.247,.074),.34,5.8,.18,.021,.72)
gold=mat('Frame edge bright gilding',(.46,.263,.091),.29,.67)
oak=noise_mat('Vintage dresser / walnut',(.037,.015,.008),(.131,.063,.027),.44,4,.27,.04,st=(.8,13,30))
glass=mat('Silvered mirror / real ray-traced specular',(.92,.95,.98),.025,1.0)
paper=mat('Painting canvas / subdued French blue',(.033,.049,.062),.94)
iron=mat('Balcony ironwork',(.023,.027,.031),.69,.65)
terracotta=mat('Glazed ceramic vase / smoke green',(.093,.13,.098),.34)
# Entire visual environment is 3D and editable.
cube('Floor foundation',(0,0,-.13),(18,15,.23),oak)
B=.147; C=sqrt(.5); many=40; period=4
for j in range(-many,many+1):
 for k in range(-12,13):
  u=(j+2*period*k+period*.5)*B;v=(j+.50)*B
  x=(u-v)*C;y=(u+v)*C
  if abs(x)<6.7 and -5.3<y<3.85:cube('Oak herringbone, left family',(x,y,-.008),(B*period-.002,B-.002,.017),parquets[(k*3+j*2)%5],.001,pi/4)
  u=(j+.50)*B;v=(j-(2*period-1)+2*period*k+period*.5)*B
  x=(u-v)*C;y=(u+v)*C
  if abs(x)<6.7 and -5.3<y<3.85:cube('Oak herringbone, right family',(x,y,-.008),(B*period-.002,B-.002,.017),parquets[(k*2+j*3+2)%5],.001,-pi/4)
cube('Back wall / Haussmann blue-grey',(0,3.04,2.1),(16,.24,4.35),wall)
cube('Left plaster',(-4.45,.4,2.1),(.24,4.4,4.35),wall)
cube('Baseboard',(0,2.89,.14),(15,.12,.28),trim,.025)
for x in [-4.65,-2.58,-.5,1.55,3.62,5.69]:
 for z in (.40,1.68,3.66):cube('Recessed timber wall panel edge',(x+.96,2.894,z),(1.94,.05,.062),trim,.015)
 for off in (0,1.91):cube('Wall panel fine upright',(x+off,2.895,1.99),(.044,.06,3.28),trim,.011)
# Large case window left behind cat; matte glazed light beyond.
frame=mat('Window daylight translucent material',(.74,.83,.89),.79)
en=frame.node_tree.nodes['Principled BSDF'];en.inputs['Emission Color'].default_value=(.72,.83,1.,1);en.inputs['Emission Strength'].default_value=.4
cube('French window daylight backing',(-2.92,2.82,2.20),(2.36,.075,3.25),frame,.018)
for x in (-4.10,-3.71,-2.92,-2.13,-1.74):cube('French window mullion',(x,2.75,2.21),(.071,.12,3.25),sill,.016)
for z in (.59,1.24,2.16,3.18,3.82):cube('French window cross rail',(-2.92,2.737,z),(2.43,.14,.077),sill,.014)
for x in np.linspace(-4.03,-1.8,9):
 tube('Balcony scrollwork',[(x,2.685,.66),(x+.065,2.685,.81),(x+.075,2.685,1.04),(x-.08,2.685,1.13),(x-.068,2.685,1.23),(x+.02,2.685,1.24)],.018,iron)
for z in (.65,1.3):cube('Balcony rail',(-2.93,2.66,z),(2.32,.12,.035),iron,.011)
for x,z,w,h in [(2.43,2.99,.88,.97),(3.60,2.42,.58,.72),(2.30,1.96,.62,.52)]:
 cube('Old print mount',(x,2.8,z),(w,.13,h),brass,.027);cube('Quiet landscape print',(x,2.715,z),(w-.096,.022,h-.108),paper,.010)
# Fourth wall, visible as real geometry in the mirror.
cube('Opposite wall / visible in true reflection',(0,-5.12,2.15),(16,.18,4.37),wall)
cube('Opposite blue-grey baseboard',(0,-4.982,.15),(16,.075,.3),trim,.012)
for x in [-4.3,-2.6,-.9,.8,2.5,4.2]:
 for z in (.48,2.3,3.76):cube('Opposite wall trim',(x+.77,-4.985,z),(1.56,.058,.048),trim,.008)
 for off in (0,1.54):cube('Opposite wall upright',(x+off,-4.992,2.11),(.043,.052,3.29),trim,.008)
for x,z,w,h in [(-1.52,2.89,1.25,1.2),(.22,2.48,.63,.82),(1.34,2.80,.58,.76)]:
 cube('Reflected antique print mount',(x,-4.939,z),(w,.104,h),brass,.022)
 cube('Reflected blue art paper',(x,-4.878,z),(w-.08,.03,h-.08),paper,.008)
# Texture and three-dimensional facades near the existing tall window.
fac=mat('Paris pale limestone across the street',(.48,.46,.42),.84)
zinc=mat('Paris roofs / weathered zinc',(.27,.31,.35),.55,.19)
opening=mat('Stone facade window shadow',(.18,.23,.27),.82)
for i,x in enumerate([-4.04,-3.76,-3.48,-3.20,-2.92,-2.64,-2.36,-2.08,-1.80]):
 top=2.4+(.32 if i%3==1 else .16 if i%3==2 else 0)
 cube('Distant facade', (x,2.771,(top+.9)/2),(.271,.017,top-.9),fac,.002)
 cube('Mansard grey roof',(x,2.751,top+.057),(.267,.02,.13),zinc,.002)
 if i%3==1: cube('Roof chimney',(x+.085,2.763,top+.160),(.041,.035,.115),fac,.002)
 for z in [1.22,1.57,1.91,top-.12]:
  cube('Distant facade window',(x,2.750,z),(.072,.009,.103),opening,.001)
  cube('Paris window ledge',(x,2.744,z-.056),(.110,.011,.012),sill,.002)
# Mirror is a metal surface: all reflection comes from path tracing, not image textures.
M=(-.05,1.08,2.07);mw=2.24; mh=3.34;mx,my,mz=M
cube('Mirror dark wood backing',(mx,my+.07,mz),(mw+.22,.22,mh+.22),oak,.064)
mirror=cube('True reflection / polished silver',(mx,my-.071,mz),(mw,.022,mh),glass,0)
for i,(dist,radius,material) in enumerate([(0,.11,brass),(.072,.048,gold),(.135,.045,brass),(-.045,.025,gold)]):
 for s in [-1,1]:
  cube('Gilded frame vertical',(mx+s*(mw/2+dist),my-.101-i*.009,mz),(.095+radius*.36,radius+.04,mh+.16+dist*2),material,radius*.32)
  cube('Gilded frame horizontal',(mx,my-.108-i*.009,mz+s*(mh/2+dist)),(mw+.17+dist*2,radius+.03,.088+radius*.39),material,radius*.30)
for s in [-1,1]:
 for z in np.arange(mz-mh*.49,mz+mh*.50,.127):
  ball('Antique carved leaf',(mx+s*(mw/2+.07),my-.200,z),(.038,.031,.060),brass,rot=(0,-s*.24,0))
# Ottoman, side table and lamp in view/true reflection.
cube('Small slim side table top',(1.73,1.53,.76),(.87,.53,.098),oak,.052)
for x in (1.37,2.09):
 for y in (1.35,1.73):cube('Side table legs',(x,y,.36),(.072,.072,.78),oak,.025)
ball('Heavy glazed vase',(1.77,1.52,1.00),(.125,.126,.238),terracotta)
cube('Olive cloth-bound book',(2.02,1.38,.84),(.36,.22,.051),trim,.012,rot=.1)
cube('Brown cloth-bound book',(1.98,1.39,.89),(.33,.24,.048),oak,.012,rot=-.11)
for i in range(12):
 x=1.77+rng.uniform(-.26,.26); yy=1.52+rng.uniform(-.18,.18);z=rng.uniform(1.39,1.83)
 tube('Subtle branch',[(1.77,1.52,1.14),(1.77+(x-1.77)*.4,yy,1.38),(x,yy,z)],.005,iron)
 for k in range(4):ball('Branch leaf',(x+rng.uniform(-.051,.051),yy+rng.uniform(-.056,.056),z-rng.uniform(0,.21)),(.045,.016,.021),terracotta,rot=(.40,.34*k,.78*k))
# Warm wall practical, clear silhouette aids black fur readability.
glow=mat('Window practical / amber fabric emitter',(.67,.32,.13),.62)
bs=glow.node_tree.nodes['Principled BSDF'];bs.inputs['Emission Color'].default_value=(1.,.43,.17,1);bs.inputs['Emission Strength'].default_value=2.1
ball('Antique electric lamp base',(2.02,-.66,.14),(.24,.24,.14),brass)
tube('Antique lamp stem',[(2.02,-.66,.14),(2.02,-.66,1.43)],.04,brass)
bpy.ops.mesh.primitive_cone_add(vertices=36,radius1=.28,radius2=.16,depth=.32,location=(2.02,-.66,1.48));addmat(bpy.context.object,glow)
def light(n,loc,target,color,w,size,shape='DISK',size_y=None):
 d=bpy.data.lights.new(n,'AREA');d.color=color;d.energy=w;d.shape=shape;d.size=size
 if size_y:d.size_y=size_y
 o=bpy.data.objects.new(n,d);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();o.visible_glossy=False;return o
light('Tall window / large neutral grazing key',(-2.83,-.2,3.23),(0,.12,1.39),(.83,.93,1),473,2.15,'RECTANGLE',3.2)
light('Warm wall practical edge',(2.3,-.32,2.0),(0,-.12,1.62),(1,.71,.43),202,1.82)
light('Cream ceiling bounce',(0,1.65,3.96),(0,0,1),(.94,.96,1),95,2.3)
light('Soft eye catchlight and ear detail',(-.45,-2.35,1.97),(0,-.24,1.57),(.94,.96,1),55,1.4)
light('Mirror face light from side of glass',(-1.30,1.15,2.57),(0,0,1.40),(.88,.94,1),125,1.15,'RECTANGLE',1.7)
world=bpy.data.worlds.new('Paris window fill');world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.31,.40,.53,1);world.node_tree.nodes['Background'].inputs[1].default_value=.23;scene.world=world
def camera(n,p,target,lens):
 d=bpy.data.cameras.new(n);d.lens=lens;d.clip_start=.02;d.dof.use_dof=False
 o=bpy.data.objects.new(n,d);scene.collection.objects.link(o);o.location=p;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();o.visible_glossy=False;return o
front=camera('01 / direct likeness',( .94,-4.23,1.77),(.02,-.05,1.12),55)
profile=camera('02 / model profile',(4.60,-.34,1.72),(.07,-.02,1.12),58)
mir=camera('03 / true mirror',(1.94,-3.38,1.73),(.35,.73,1.26),52)
mir.data.lens=53
scene.render.engine='CYCLES';scene.cycles.samples=28;scene.cycles.use_denoising=False;scene.cycles.max_bounces=7;scene.cycles.diffuse_bounces=3;scene.cycles.glossy_bounces=4
scene.render.threads_mode='FIXED'; scene.render.threads=5
scene.render.resolution_x=770;scene.render.resolution_y=1040;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG'
scene.view_settings.view_transform='AgX'
def shot(cam,rot,n):
 scene.camera=cam;catroot.rotation_euler.z=rot;scene.render.filepath=str(folder/n)
 scene.render.resolution_percentage=66;scene.cycles.samples=12
 bpy.ops.render.render(write_still=True)
scene.camera=mir;catroot.rotation_euler.z=pi+.16
bpy.ops.wm.save_as_mainfile(filepath=str(folder/'Minuit-Pepin-Mirror.blend'),compress=True)
