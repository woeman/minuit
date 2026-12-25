from mh import *
import json, io, itertools, struct, sys, os
from PIL import Image
CAT=json.load(open(A+'catalog.json'))
BM,BA=load('base.pack'); TM,TA=load('targets.pack'); TT=TM['targets']
BASE=BA['positions'].reshape(-1,3).astype(float); NV=len(BASE)
DELTA=True
def target(n):
    o,c,s=TT[n]; i=np.cumsum(TA['idx'][o:o+c].astype(np.int64)); d=np.zeros((c,3))
    for k,ax in enumerate('xyz'):
        v=(TA[ax+'lo'][o:o+c].astype(np.uint16)|(TA[ax+'hi'][o:o+c].astype(np.uint16)<<8))
        if DELTA: v=np.cumsum(v.astype(np.int64)).astype(np.uint16)
        d[:,k]=v.astype(np.int16)*s
    return i,d
def tri3(v,names):            # 0..1 -> weights of min / average / max
    return {names[0]:max(0,1-2*v),names[1]:1-abs(2*v-1),names[2]:max(0,2*v-1)}
def shape(p):
    P=BASE.copy()
    g={'male':p.get('gender',1),'female':1-p.get('gender',1)}
    y=p.get('years',30)       # child 12, young 25, old 90
    a={'child':1,'young':0,'old':0} if y<=12 else {'child':1-(y-12)/13,'young':(y-12)/13,'old':0} if y<25 else {'child':0,'young':1-(y-25)/65,'old':(y-25)/65}
    m=tri3(p.get('muscle',.5),['minmuscle','averagemuscle','maxmuscle']); w=tri3(p.get('weight',.5),['minweight','averageweight','maxweight'])
    race=p.get('race',{'caucasian':1}); h=p.get('height',.5); hh={'minheight':max(0,1-2*h),'maxheight':max(0,2*h-1)}
    pr=p.get('proportion',.6); pp={'uncommonproportions':max(0,1-2*pr),'idealproportions':max(0,2*pr-1)}
    W={}
    for G,A_ in itertools.product(g,a):
        ga=g[G]*a[A_]
        if ga<=0: continue
        for r,rv in race.items(): W[f'macrodetails/{r}-{G}-{A_}']=ga*rv
        for M,U in itertools.product(m,w):
            x=ga*m[M]*w[U]
            if x<=0: continue
            W[f'macrodetails/universal-{G}-{A_}-{M}-{U}']=x
            for H in hh: W[f'macrodetails/height/{G}-{A_}-{M}-{U}-{H}']=x*hh[H]
            for R in pp: W[f'macrodetails/proportions/{G}-{A_}-{M}-{U}-{R}']=x*pp[R]
    for k,v in p.get('face',{}).items():
        ks=[k] if k in TT else [k.replace('/','/l-',1),k.replace('/','/r-',1)]
        for q in ks: W[q]=v
    for n,v in W.items():
        if v>1e-4:
            if n not in TT: print('missing',n); continue
            i,d=target(n); P[i]+=d*v
    return P
# ---- the smaller skeleton
KEEP={'root':'hips','spine04':'spine','spine02':'chest','neck01':'neck','head':'head','jaw':'jaw'}
for s in 'LR': KEEP.update({f'eye.{s}':'eye'+s,f'clavicle.{s}':'clav'+s,f'upperarm01.{s}':'arm'+s,f'lowerarm01.{s}':'fore'+s,f'wrist.{s}':'hand'+s,f'finger1-1.{s}':'thumb'+s,
  f'upperleg01.{s}':'thigh'+s,f'lowerleg01.{s}':'shin'+s,f'foot.{s}':'foot'+s,**{f'toe{k}-1.{s}':'toes'+s for k in range(1,6)},f'finger2-1.{s}':'point'+s,f'finger2-2.{s}':'ptip'+s,**{f'finger{k}-1.{s}':'fing'+s for k in range(3,6)},**{f'finger{k}-2.{s}':'tips'+s for k in range(3,6)}})
MB={b['name']:b for b in BM['bones']}; ORDER=['hips','spine','chest','neck','head','jaw','eyeL','eyeR']+[x+s for s in 'LR' for x in ['clav','arm','fore','hand','thumb','point','ptip','fing','tips','thigh','shin','foot','toes']]
PAR={'spine':'hips','chest':'spine','neck':'chest','head':'neck','jaw':'head','eyeL':'head','eyeR':'head'}
for s in 'LR': PAR.update({'clav'+s:'chest','arm'+s:'clav'+s,'fore'+s:'arm'+s,'hand'+s:'fore'+s,'thumb'+s:'hand'+s,'fing'+s:'hand'+s,'tips'+s:'fing'+s,'point'+s:'hand'+s,'ptip'+s:'point'+s,'thigh'+s:'hips','shin'+s:'thigh'+s,'foot'+s:'shin'+s,'toes'+s:'foot'+s})
def owner(n):
    while n and n not in KEEP: n=MB[n].get('parent')
    return KEEP[n] if n else 'hips'
B2=np.array([ORDER.index(owner(b['name'])) for b in BM['bones']]); NB=len(ORDER)
VW=np.zeros((NV,NB))
for v in range(NV):
    a,b=BA['wOff'][v],BA['wOff'][v+1]; np.add.at(VW[v],B2[BA['wBone'][a:b]],BA['wVal'][a:b])
def joint(P,n): 
    b=[k for k,v in KEEP.items() if v==n]; return np.mean([P[BM['joints'][MB[k]['head']]].mean(0) for k in b],0)
def normals(P,F):
    N=np.zeros_like(P); a,b,c,d=(P[F[:,k]] for k in range(4)); n=np.cross(c-a,d-b)
    for k in range(4): np.add.at(N,F[:,k],n)
    return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
def proxy(P,f):
    m,a=load(f); r=a['refs'].reshape(-1,3); w=a['weights'].reshape(-1,3); o=a['offsets'].reshape(-1,3)
    sc=np.array([abs(P[i][k]-P[j][k])/q for k,(i,j,q) in enumerate(m['scale'])]) if m.get('scale') and all(m['scale']) else np.ones(3)
    V=(P[r]*w[:,:,None]).sum(1)+o*sc; W=(VW[r]*np.clip(w,0,None)[:,:,None]).sum(1); W/=np.maximum(W.sum(1,keepdims=True),1e-9)
    sizes=a['faceSizes']; assert (sizes==4).all() or True
    F=a['faceVerts']; U=a['faceUVs']
    if (sizes==4).all(): F=F.reshape(-1,4);U=U.reshape(-1,4)
    else:
        f2=[];u2=[];k=0
        for s in map(int,sizes):
            q=list(F[k:k+s]);u=list(U[k:k+s]); 
            if s==3:q.append(q[2]);u.append(u[2])
            f2.append(q);u2.append(u);k+=s
        F=np.array(f2);U=np.array(u2)
    return dict(V=V,W=W,F=F.astype(int),U=U.astype(int),uv=a['uvs'].reshape(-1,2),dele=a['deleteVerts'],m=m)
def body(P):
    sizes=len(BA['faceVerts'])//4
    return dict(V=P,W=VW,F=BA['faceVerts'].reshape(-1,4).astype(int),U=BA['faceUVs'].reshape(-1,4).astype(int),uv=BA['uvs'].reshape(-1,2))
# ---- GLB
class GLB:
    def __init__(s): s.b=bytearray(); s.j=dict(asset=dict(version='2.0',generator='minuit tools/build-people'),scene=0,scenes=[dict(nodes=[])],nodes=[],meshes=[],accessors=[],bufferViews=[],materials=[],textures=[],images=[],samplers=[dict(magFilter=9729,minFilter=9987,wrapS=10497,wrapT=10497)],skins=[]); s.tex={}
    def view(s,d):
        while len(s.b)%4: s.b.append(0)
        o=len(s.b); s.b+=d; s.j['bufferViews'].append(dict(buffer=0,byteOffset=o,byteLength=len(d))); return len(s.j['bufferViews'])-1
    def acc(s,a,ct,ty,norm=False,mm=False):
        d=dict(bufferView=s.view(a.tobytes()),componentType=ct,count=len(a) if ty!='SCALAR' else a.size,type=ty)
        if norm:d['normalized']=True
        if mm:d['min']=[float(x) for x in a.min(0)];d['max']=[float(x) for x in a.max(0)]
        s.j['accessors'].append(d); return len(s.j['accessors'])-1
    def image(s,im,q=82,key=None):
        if key and key in s.tex: return s.tex[key]
        f=io.BytesIO(); im.save(f,'WEBP',quality=q,method=4,alpha_quality=80)
        s.j['images'].append(dict(bufferView=s.view(f.getvalue()),mimeType='image/webp')); s.j['textures'].append(dict(sampler=0,extensions=dict(EXT_texture_webp=dict(source=len(s.j['images'])-1))))
        i=len(s.j['textures'])-1
        if key: s.tex[key]=i
        return i
    def part(s,g,mat,keep=None,scale=.1,lift=0,name='part',morphs=None,remap=None):
        F,U=g['F'],g['U']
        N=g['N'] if 'N' in g else normals(g['V'],F)
        if keep is not None: F,U=F[keep],U[keep]
        key=F.reshape(-1).astype(np.int64)*1000000+U.reshape(-1); u,inv=np.unique(key,return_inverse=True); vi=u//1000000;ti=u%1000000
        q=inv.reshape(-1,4); T=np.concatenate([q[:,[0,1,2]],q[:,[0,2,3]]]); T=T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2])]
        pos=(g['V'][vi]*scale+[0,lift,0]).astype('<f4'); w=g['W'][vi]; top=np.argsort(-w,1)[:,:4]; ww=np.take_along_axis(w,top,1); ww/=ww.sum(1,keepdims=True)
        wi=np.floor(ww*255).astype(int); wi[:,0]+=255-wi.sum(1); top=np.where(wi>0,top,0)
        uv=g['uv'][ti].copy(); uv[:,1]=1-uv[:,1]
        if remap is not None: uv=(uv-remap[:2])/(remap[2:]-remap[:2])
        n=N[vi]; n=np.concatenate([n,np.zeros((len(n),0))],1)
        prim=(dict(material=mat,indices=s.acc(T.astype('<u4').reshape(-1),5125,'SCALAR'),attributes=dict(
          POSITION=s.acc(pos,5126,'VEC3',mm=True),NORMAL=s.acc(n.astype('<f4'),5126,'VEC3'),TEXCOORD_0=s.acc(uv.astype('<f4'),5126,'VEC2'),
          JOINTS_0=s.acc(top.astype('u1'),5121,'VEC4'),WEIGHTS_0=s.acc(wi.astype('u1'),5121,'VEC4',True))))
        me=dict(name=name,primitives=[prim])
        if morphs:
            prim['targets']=[dict(POSITION=s.acc((d[vi]*scale).astype('<f4'),5126,'VEC3',mm=True)) for d in morphs.values()]; me['extras']=dict(targetNames=list(morphs)); me['weights']=[0]*len(morphs)
        s.j['meshes'].append(me); return len(T)
    def mat(s,name,color='#ffffff',map=None,normal=None,rough=.8,alpha=None,double=False,nscale=1):
        c=[(int(color[i:i+2],16)/255) for i in (1,3,5)]; c=[x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c]
        m=dict(name=name,pbrMetallicRoughness=dict(baseColorFactor=c+[1],metallicFactor=0,roughnessFactor=rough))
        if map is not None:m['pbrMetallicRoughness']['baseColorTexture']=dict(index=map)
        if normal is not None:m['normalTexture']=dict(index=normal,scale=nscale)
        if alpha:m['alphaMode']='MASK';m['alphaCutoff']=alpha
        if double:m['doubleSided']=True
        s.j['materials'].append(m); return len(s.j['materials'])-1
    def skin(s,J):
        base=len(s.j['nodes']); 
        for n in ORDER:
            p=J[n]-(J[PAR[n]] if n in PAR else 0); s.j['nodes'].append(dict(name=n,translation=[float(x) for x in p]))
        for n in ORDER:
            if n in PAR: s.j['nodes'][base+ORDER.index(PAR[n])].setdefault('children',[]).append(base+ORDER.index(n))
        ib=np.zeros((NB,16),'<f4'); 
        for i,n in enumerate(ORDER): ib[i]=[1,0,0,0,0,1,0,0,0,0,1,0,*(-J[n]),1]
        s.j['skins']=[dict(joints=[base+i for i in range(NB)],inverseBindMatrices=s.acc(ib,5126,'MAT4'))]
        s.j['scenes'][0]['nodes']=[base]
        for i,m in enumerate(s.j['meshes']): s.j['nodes'].append(dict(name=m['name'],mesh=i,skin=0)); s.j['scenes'][0]['nodes'].append(len(s.j['nodes'])-1)
    def write(s,f):
        s.j['buffers']=[dict(byteLength=len(s.b))]; s.j['extensionsUsed']=['EXT_texture_webp']; s.j['extensionsRequired']=['EXT_texture_webp']
        j=json.dumps({k:v for k,v in s.j.items() if v!=[]},separators=(',',':')).encode(); j+=b' '*(-len(j)%4); 
        while len(s.b)%4:s.b.append(0)
        open(f,'wb').write(struct.pack('<III',0x46546C67,2,28+len(j)+len(s.b))+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(s.b),0x4E4942)+bytes(s.b))
def img(n,size=1024,mode='RGB'):
    im=Image.open(A+'textures/'+n).convert(mode); 
    return im if max(im.size)<=size else im.resize((size,size*im.size[1]//im.size[0]),Image.LANCZOS)
def item(kind,i): return next(x for x in CAT[kind] if x['id']==i)
