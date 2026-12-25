# Builds the people of Minuit, one .glb each. Théo is made by theo.py.  See README.md in this folder.
from human import *
from PIL import ImageOps, ImageFilter
import extras as X
from extras import I
def rgb(h): return np.array([int(h[i:i+2],16) for i in (1,3,5)],float)
def dye(im,color,amt=1.0,dark=0):
    # greyscale cloth/hair times a colour, keeping folds and strands
    a=np.asarray(im).astype(np.float32); g=a[...,:3].mean(-1,keepdims=True); out=np.clip(g/max(dark or 200,1)*rgb(color),0,255)
    a=a.copy(); a[...,:3]=a[...,:3]*(1-amt)+out*amt; return Image.fromarray(a.astype(np.uint8),im.mode)
# Everything a face can do. js/acting.js mixes these; the names are the ones used there. lr: the same on both sides.
lr=lambda k,v=1:{k.replace('*','left'):v,k.replace('*','right'):v}
MORPH=dict(blink=lr('eye-*-closure'),squint=lr('eye-*-slit',.8),wide=lr('eye-*-opened-up'),
  browUpL={'eyebrows-left-up':1,'eyebrows-left-inner-up':.55},browUpR={'eyebrows-right-up':1,'eyebrows-right-inner-up':.55},browIn=lr('eyebrows-*-inner-up'),browDown=lr('eyebrows-*-down'),
  smile={'mouth-corner-puller':.9,'mouth-retraction':.2,**lr('eye-*-slit',.25)},frown={'mouth-depression':.6,'mouth-corner-puller':-.6,'mouth-compression':.2},
  open={'mouth-open':1},pout={'mouth-pursing':1,'mouth-protusion':.35,'mouth-open':-.1},ee={'mouth-retraction':.7,'mouth-parling':.4},press={'mouth-compression':1},
  puff={'cheek/l-cheek-volume-incr':1,'cheek/r-cheek-volume-incr':1,'mouth-compression':.4},sneer={**lr('nose-*-elevation'),'nose-compression':.5,'mouth-elevation':.4})
WHISKERS=('smile','frown','open','pout','puff')      # what moves a beard
def morphs(race):
    M={}
    for n,u in MORPH.items():
        D=np.zeros_like(BASE)
        for k,v in u.items():
            i,d=target(k if '/' in k else f'expression/units/{race}/{k}'); np.add.at(D,i,d*v)
        M[n]=D
    return M
def pmorph(M,f):
    m,a=load(f); r=a['refs'].reshape(-1,3); w=a['weights'].reshape(-1,3); return {n:(D[r]*w[:,:,None]).sum(1) for n,D in M.items()}
def cling(P,V,M,names=WHISKERS):          # hairs move with the nearest bit of skin
    vis=np.unique(BA['faceVerts'].reshape(-1,4)[(VW[:,[I('head'),I('jaw')]].sum(1)>.6)[BA['faceVerts'].reshape(-1,4)].all(1)].astype(int)); out={n:np.zeros((len(V),3)) for n in names}
    for a in range(0,len(V),2000):
        d=((V[a:a+2000,None]-P[vis][None])**2).sum(-1); k=np.argpartition(d,4,1)[:,:4]; w=1/np.maximum(np.take_along_axis(d,k,1),1e-4); w/=w.sum(1,keepdims=True)
        for n in names: out[n][a:a+2000]=(M[n][vis][k]*w[...,None]).sum(1)
    return out
def tex(n,size): return img(n,size,'RGBA' if n.endswith('.png') else 'RGB')
from PIL import ImageDraw
rs=np.random.RandomState(5)
def comps(F):
    p=np.arange(F.max()+1)
    def f(a):
        while p[a]!=a: p[a]=p[p[a]]; a=p[a]
        return a
    for q in F:
        r=f(q[0])
        for v in q[1:]: p[f(v)]=r
    return np.array([f(q[0]) for q in F])
def mask(g,sel,size,grow=5):
    im=Image.new('L',size,0);d=ImageDraw.Draw(im);uv=g['uv']*[size[0],size[1]];uv[:,1]=size[1]-uv[:,1]
    for q in g['U'][sel]: d.polygon([tuple(uv[k]) for k in q],fill=255,outline=255)
    return im.filter(ImageFilter.MaxFilter(grow)) if grow else im
def dyed(g,m,size,rules):       # g is the outfit on the average body, so the rules can use fixed heights
    col=img(m['diffuse'],size,'RGB'); 
    if not rules: return col
    gr=np.asarray(img(m['dye'],size,'RGB')).astype(np.float32).mean(-1); out=np.asarray(col).astype(np.float32).copy()
    c=comps(g['F']); C=g['V'][g['F']].mean(1); top=np.zeros(len(C));bot=np.zeros(len(C))
    for u in np.unique(c): y=g['V'][g['F'][c==u]][:,:,1]; top[c==u]=y.max();bot[c==u]=y.min()
    n=np.array([ (c==u).sum() for u in c])
    for test,color,cap in rules:
        sel=test(C[:,0],C[:,1],C[:,2],top,bot,n); mk=np.asarray(mask(g,sel,col.size))>0
        v=np.minimum(gr,cap); ref=np.median(v[mk]) if mk.any() else 200
        out[mk]=np.clip((v/ref)[mk][:,None]*rgb(color),0,255)
    return Image.fromarray(out.astype(np.uint8))
def nologo(im):       # the sweatshirt has a badge on the front: lay the plain back over it
    W=im.width; b=[int(W*x) for x in(.47,.09,.645,.25)]; s=im.crop([b[0]-int(.42*W),b[1],b[2]-int(.42*W),b[3]]); k=Image.new('L',s.size,0); ImageDraw.Draw(k).ellipse([4,4,s.width-4,s.height-4],fill=255); im.paste(s,b[:2],k.filter(ImageFilter.GaussianBlur(6))); return im
def felt(im,c):
    g=np.asarray(im.convert('L')).astype(np.float32); m=np.median(g); g=np.clip(g,m*.55,m*1.08); return Image.fromarray(np.clip((.6+.4*g/m)[...,None]*rgb(c),0,255).astype(np.uint8))
def weave(color,kind,n=256):
    y,x=np.mgrid[0:n,0:n]/n*2*np.pi; r=rs.rand(n,n)
    if kind=='knit': k=16; h=np.abs(np.sin(x*k/2+np.abs(np.sin(y*k/2))*1.1))*.6+.4*np.abs(np.sin(y*k/2)); a=.62+.45*h+.12*(r-.5)
    elif kind=='leather':
        q=np.asarray(Image.fromarray((rs.rand(32,32)*255).astype(np.uint8)).resize((n,n),Image.BICUBIC))/255.; f=np.asarray(Image.fromarray((rs.rand(128,128)*255).astype(np.uint8)).resize((n,n),Image.BICUBIC))/255.; a=.82+.2*q+.14*f
    else: k=48; a=.88+.09*np.sin(x*k)*np.sin(y*k)+.12*(r-.5)
    return Image.fromarray(np.clip(a[...,None]*rgb(color),0,255).astype(np.uint8))
STD=shape({})
REST={'expression/units/caucasian/'+k:v for k,v in {'eye-left-slit':.18,'eye-right-slit':.18,'mouth-corner-puller':.10,'eyebrows-left-inner-up':.22,'eyebrows-right-inner-up':.22,'eyebrows-left-up':.12,'eyebrows-right-up':.12}.items()}
def hairdye(im,c):
    a=np.asarray(im).astype(np.float32); g=a[...,:3].mean(-1); m=np.median(g[a[...,3]>200]) if a.shape[-1]==4 else np.median(g); v=(g/max(m,1))[...,None]; v=np.clip(v,0,1.6)**.9; a=a.copy(); a[...,:3]=np.clip(v*rgb(c),0,255); return Image.fromarray(a.astype(np.uint8),im.mode)
def person(name,p,out):
    P=shape({**p,'face':{**REST,**p.get('face',{})}}); race=max(p.get('race',{'caucasian':1}).items(),key=lambda x:x[1])[0]; M=morphs(race); G=GLB(); hide=np.zeros(NV,bool)
    def fit(kind,i):
        it=item(kind,i); g=proxy(P,it['file']); 
        if len(g['dele']): hide[np.asarray(g['dele'],int)]=True
        return g,it['material']
    shoe,sm=fit('shoes',p['shoes'][0]); cloth,cm=fit('outfits',p['outfit']); lift=-shoe['V'][:,1].min()*.1; hair=None
    hs=hide.copy()
    if p.get('hair'): hair,hm=fit('hair',p['hair'][0]); hide[:]=hs
    ct=p['cloth']() if p.get('cloth') else dyed(proxy(STD,item('outfits',p['outfit'])['file']),cm,1024,p.get('dye'))      # cloth: a picture made elsewhere
    if not p.get('cloth') and p['outfit']=='male_casualsuit02': ct=nologo(ct)
    B=body(P); F=B['F']; vis=~hide[F].all(1); head=(VW[:,[I(x) for x in('head','jaw','neck','eyeL','eyeR')]].sum(1)>.35)[F].all(1)
    full=Image.open(A+'textures/'+item('skins',p['skin'])['material']['diffuse']).convert('RGB'); a=np.asarray(full).astype(np.float32)
    if p.get('skintint'): a=a*np.array(p['skintint'],np.float32)
    if p.get('tights'):
        sel=(VW[:,[I(x+s) for x in('thigh','shin','foot') for s in 'LR']].sum(1)>.4)[F].all(1); k=np.asarray(mask(B,sel,full.size))[...,None]/255.; a=a*(1-k)+(a.mean(-1,keepdims=True)*.16*rgb(p['tights'])/60)*k
    bd=None
    if p.get('beard'):
        kind,n,L,bc=p['beard']; bd,(bf,bw)=X.facial(P,kind,n,L); k=Image.new('L',full.size,0); d=ImageDraw.Draw(k); uv=B['uv']*full.width; uv[:,1]=full.width-uv[:,1]; fi=np.where((VW[:,[I('head'),I('jaw')]].sum(1)>.6)[F].all(1))[0]
        for q,w in zip(B['U'][fi],bw):
            if w>0: d.polygon([tuple(uv[j]) for j in q],fill=int(min(1,w)*255))
        k=np.asarray(k.filter(ImageFilter.GaussianBlur(7)))[...,None]/255.*p.get('stubble',.45); a=a*(1-k)+(a*.25+rgb(bc)*.55)*k
    if p.get('paint'): a=p['paint'](P,B,a)                                    # greasepaint: see mime.py
    full=Image.fromarray(np.clip(a,0,255).astype(np.uint8))
    for nm,k,sz in(('head',vis&head,1024),('skin',vis&~head,512)):
        if not k.any(): continue
        uu=B['uv'][B['U'][k].reshape(-1)]; lo=np.clip([uu[:,0].min()-.004,1-uu[:,1].max()-.004],0,1); hi=np.clip([uu[:,0].max()+.004,1-uu[:,1].min()+.004],0,1); W=full.width; c=full.crop([int(lo[0]*W),int(lo[1]*W),int(hi[0]*W),int(hi[1]*W)]); s=min(1,sz/max(c.size)); c=c.resize([max(8,int(x*s)) for x in c.size],Image.LANCZOS)
        G.part(B,G.mat(nm,map=G.image(c,88),rough=.55),k,lift=lift,name=nm,morphs=M if nm=='head' else None,remap=np.concatenate([lo,hi]))
    e=proxy(P,CAT['eyeMesh']); ei=np.asarray(tex(item('eyes',p.get('eyes','brown'))['material']['diffuse'],512)).astype(np.float32); et=p.get('eyetint')
    if et: ei[...,:3]=np.clip(ei[...,:3]*np.where((ei[...,:3].max(-1)-ei[...,:3].min(-1)>45)[...,None],np.array(et),1),0,255)
    ei[...,:3]*=.86; sat=ei[...,:3].mean(-1,keepdims=True); ei[...,:3]=sat+(ei[...,:3]-sat)*.75
    G.part(e,G.mat('eyes',map=G.image(Image.fromarray(ei.astype(np.uint8),'RGBA'),90),rough=.08,alpha=.5),lift=lift,name='eyes')
    for kind,i,sz in(('eyebrows',p.get('brow','eyebrow001'),512),('eyelashes',p.get('lash','eyelashes01'),512),('teeth','teeth_base',512)):
        it=item(kind,i); g=proxy(P,it['file']); im=tex(it['material']['diffuse'],sz)
        if kind=='eyebrows': im=dye(im,p.get('browcolor','#3a2c22'),.75,90)
        mo=pmorph(M,it['file']); G.part(g,G.mat(kind,map=G.image(im,85),alpha=.35,double=True),lift=lift,name=kind,morphs=mo if kind!='teeth' else {'open':mo['open']})
    if hair:
        im=hairdye(tex(hm['dye'],1024),p['hair'][1]) if len(p['hair'])>1 else tex(hm['diffuse'],1024)
        keep=None
        if p.get('hat'):                    # nothing of the hair may poke through the hat
            hy=proxy(P,item('hats',p['hat'][0])['file'])['V'][:,1].min(); keep=(hair['V'][hair['F']][:,:,1]<hy+.55).all(1)
        if p.get('under'): keep=(hair['V'][hair['F']][:,:,1]<joint(P,'eyeL')[1]+p['under']).all(1)      # the same, for a hat made by hand
        G.part(hair,G.mat('hair',map=G.image(im,84),rough=.6,alpha=.4,double=True),keep,lift=lift,name='hair')
    kc=None
    G.part(cloth,G.mat('cloth',map=G.image(ct,84),normal=G.image(tex(cm['normal'],1024).convert('RGB'),86) if cm.get('normal') else None,rough=.85,double=p['outfit'].startswith('toigo_dress')),kc,lift=lift,name='cloth')
    si=tex(sm['dye'] if len(p['shoes'])>1 and sm.get('dye') else sm['diffuse'],512).convert('RGB'); si=dye(si,p['shoes'][1],dark=110) if len(p['shoes'])>1 else si
    G.part(shoe,G.mat('shoes',map=G.image(si,82),rough=.45),None if p.get('tights') else (shoe['V'][shoe['F']][:,:,1]<shoe['V'][:,1].min()+1.0).all(1),lift=lift,name='shoes')   # nothing above the ankle may show through trousers
    if p.get('hat'):
        g,m=fit('hats',p['hat'][0]); G.part(g,G.mat('hat',map=G.image(felt(tex(m['diffuse'],512),p['hat'][1]),84),normal=G.image(tex(m['normal'],512).convert('RGB'),84),rough=.9,double=True),lift=lift,name='hat')
    if bd: G.part(bd,G.mat('beard',color=bc,rough=.7,double=True),lift=lift,name='beard',morphs=cling(P,bd['V'],M))
    for k,fn,kind,rough in(('scarf',X.scarf,'knit',.95),('apron',X.apron,'linen',.9),('bag',X.bag,'leather',.5),('cap',X.cap,'linen',.85),('glasses',X.glasses,None,.25)):
        if not p.get(k): continue
        v=p[k]; g=fn(P,cloth) if k=='scarf' else fn(cloth,P) if k=='apron' else fn(P,cloth,**p.get('bagopt',{})) if k=='bag' else fn(P,hair,p.get('brim',.75)) if k=='cap' else fn(P)
        G.part(g,G.mat(k,color='#ffffff' if kind else v,map=G.image(weave(v,kind),85) if kind else None,rough=rough,double=k in('apron','scarf','cap')),lift=lift,name=k)
    for k,fn in p.get('extra',{}).items(): g,mt=fn(P,cloth,hair); G.part(g,G.mat(k,**{a:(G.image(v,85) if a=='map' else v) for a,v in mt.items()}),lift=lift,name=k)
    G.skin({n:joint(P,n)*.1+[0,lift,0] for n in ORDER}); G.write(f'{out}/{name}.glb'); print(name,'height',round(P[BA['faceVerts']][:,1].max()*.1+lift,3),os.path.getsize(f'{out}/{name}.glb')//1000,'kB')
arm=lambda x,y:(np.abs(x)>2.2)|(y>1.6)
jacket=lambda x,y,z,t,b,n:(t>6.2)&(b<.9)&(n>1000)
shirt=lambda x,y,z,t,b,n:(t>6)&(n<400)
pants=lambda x,y,z,t,b,n:b<-6
sweat=lambda x,y,z,t,b,n:(t>6)&(b>0)&(n>1000)
one_top=lambda x,y,z,t,b,n:(y>1.45)|((np.abs(x)>2.6)&(y>0))
one_low=lambda x,y,z,t,b,n:~((y>1.45)|((np.abs(x)>2.6)&(y>0)))
suit=lambda x,y,z,t,b,n:(n>1000)&(b>0)
PEOPLE=dict(
 concierge=dict(gender=0,years=66,muscle=.4,weight=.66,height=.5,skin='old_caucasian_female',eyes='blue',hair=['rehmanpolanski_hair_bun_brown','#b5b0aa'],browcolor='#8f867c',brow='eyebrow003',outfit='female_elegantsuit01',dye=[(lambda x,y,z,t,b,n:t>4,'#6f5866',255),(lambda x,y,z,t,b,n:t<4,'#3d3440',255)],shoes=['shoes04','#241f20'],tights='#2a2426',apron='#d9cdb8',glasses='#2a2220',
   face={'nose/nose-point-down':.4,'nose/nose-volume-incr':.4,'cheek/cheek-volume-incr':.3,'mouth/mouth-upperlip-volume-decr':.4,'head/head-round':.4,'neck/neck-double-incr':.4}),
 resident=dict(gender=1,years=64,muscle=.45,weight=.62,height=.6,skin='old_caucasian_male',skintint=(.9,.82,.74),eyes='brownlight',hair=['short04','#8a857e'],browcolor='#5f5952',brow='eyebrow010',beard=('beard',7000,.06,'#8f8982'),stubble=.4,outfit='toigo_male_double-breasted_suit',dye=[(suit,'#7d6a4c',255),(pants,'#54483a',255),(lambda x,y,z,t,b,n:(n<100)&(n>90)&(np.abs(x)<1.5),'#7a2f2f',255),(lambda x,y,z,t,b,n:n==436,'#6d2b31',255)],shoes=['shoes04','#3a2a20'],hat=['fedora01','#4a4238'],
   face={'nose/nose-scale-vert-incr':.3,'nose/nose-hump-incr':.5,'ears/ear-scale-incr':.4,'head/head-rectangular':.5,'neck/neck-double-incr':.3}),
 mother=dict(gender=0,years=36,muscle=.45,weight=.48,height=.6,skin='young_caucasian_female',eyes='green',hair=['long01','#4e3020'],browcolor='#5a3722',brow='eyebrow008',outfit='male_casualsuit05',dye=[(jacket,'#8b5442',255),(shirt,'#e6dccb',255),(pants,'#34425e',235)],shoes=['shoes04','#4a3226'],scarf='#b3965a',
   face={'nose/nose-point-up':.3,'nose/nose-scale-horiz-decr':.3,'cheek/cheek-bones-incr':.4,'head/head-oval':.6,'mouth/mouth-lowerlip-volume-incr':.3,'eyes/eye-scale-incr':.25}),
 postman=dict(gender=1,years=29,muscle=.48,weight=.45,height=.44,race={'african':1},skin='young_african_male',skintint=(1.3,1.27,1.25),eyes='darkbrown',hair=['short04','#16120f'],browcolor='#120e0c',brow='eyebrow007',outfit='male_casualsuit01',dye=[(one_top,'#cba548',255),(one_low,'#2b3a58',222)],shoes=['shoes05'],cap='#28395a',bag='#2a3b5c',bagopt=dict(size=(1.9,1.4,.55)),face={'head/head-oval':.3,'chin/chin-width-incr':.2}),
 commuter=dict(gender=0,years=41,muscle=.45,weight=.42,height=.62,notie=1,race={'asian':1},skin='middleage_asian_female',eyes='darkbrown',hair=['toigo_curled_under_bob','#2a1f1a'],browcolor='#241a16',brow='eyebrow002',outfit='toigo_female_double-breasted_suit',dye=[(suit,'#34343a',255),(pants,'#26262b',255),(lambda x,y,z,t,b,n:n==436,'#dcdad6',255)],shoes=['shoes03','#5a2626'],bag='#a9843c',bagopt=dict(side=-1,size=(1.3,1.0,.38)),face={'head/head-diamond':.3}),
 student=dict(gender=1,years=21,muscle=.42,weight=.4,height=.62,skin='young_caucasian_male2',eyes='lightblue',hair=['short02','#7d6242'],browcolor='#8a693e',brow='eyebrow004',outfit='male_casualsuit02',dye=[(sweat,'#505c4a',205),(pants,'#5a6470',235)],shoes=['shoes05'],bag='#2f2f32',bagopt=dict(side=-1,size=(1.7,1.3,.5)),face={'nose/nose-point-up':.3,'head/head-triangular':.3,'ears/ear-wing-incr':.4,'chin/chin-height-incr':.2}),
 child=dict(gender=1,years=12,muscle=.45,weight=.5,height=.5,skin='young_caucasian_male2',skintint=(1.03,1.0,.98),eyes='blue',hair=['short02','#3d2a1c'],browcolor='#5b3b22',brow='eyebrow004',outfit='male_casualsuit02',dye=[(sweat,'#456577',205),(pants,'#444a57',235)],shoes=['shoes05','#5e2f2b'],face={'cheek/cheek-volume-incr':.4,'eyes/eye-scale-incr':.3,'head/head-round':.3}),
 driver=dict(gender=1,years=48,muscle=.5,weight=.68,height=.52,race={'caucasian':.6,'african':.4},skin='middleage_caucasian_male',skintint=(.80,.70,.62),eyes='darkbrown',hair=['short04','#26201c'],browcolor='#1e1815',brow='eyebrow011',beard=('beard',5000,.035,'#1e1714'),stubble=.35,outfit='male_casualsuit01',dye=[(one_top,'#8fa9bd',255),(one_low,'#23283a',222)],shoes=['shoes04','#1e1c1c'],face={'nose/nose-volume-incr':.4,'head/head-square':.4,'neck/neck-double-incr':.3}),
 colleague=dict(gender=0,years=31,muscle=.45,weight=.45,height=.6,race={'african':.4,'caucasian':.6},skin='young_african_female',skintint=(1.22,1.30,1.34),eyes='darkbrown',notie=1,hair=['long01','#1d1512'],browcolor='#1a1310',brow='eyebrow009',outfit='toigo_female_double-breasted_suit',dye=[(suit,'#d9cfbd',255),(pants,'#34343f',255),(lambda x,y,z,t,b,n:n==436,'#e2ded6',255)],shoes=['shoes04','#2a2020'],glasses='#1d1a19',face={'mouth/mouth-lowerlip-volume-incr':.3,'cheek/cheek-bones-incr':.3,'head/head-oval':.4}),
 # the Métro, the bakery and the Gare du Nord
 baker=dict(gender=1,years=54,muscle=.55,weight=.8,height=.56,skin='middleage_caucasian_male',skintint=(1.02,.93,.88),eyes='brownlight',hair=['short04','#5b4a3c'],browcolor='#4a3a2e',brow='eyebrow011',beard=('moustache',2600,.13,'#4d3d31'),stubble=.25,outfit='male_casualsuit01',dye=[(one_top,'#e9e5da',255),(one_low,'#8d8f94',222)],shoes=['shoes04','#2a2725'],apron='#efe9da',cap='#ece7da',brim=.04,
   face={'nose/nose-volume-incr':.6,'cheek/cheek-volume-incr':.6,'head/head-round':.6,'neck/neck-double-incr':.6}),
 seller=dict(gender=0,years=47,muscle=.42,weight=.58,height=.5,skin='middleage_caucasian_female',eyes='green',hair=['rehmanpolanski_hair_bun_brown','#7d3f26'],browcolor='#6a3a26',brow='eyebrow008',outfit='female_elegantsuit01',dye=[(lambda x,y,z,t,b,n:t>4,'#5f7a86',255),(lambda x,y,z,t,b,n:t<4,'#2f3438',255)],shoes=['shoes04','#2a2220'],tights='#2a2426',apron='#a8443a',
   face={'cheek/cheek-bones-incr':.4,'mouth/mouth-lowerlip-volume-incr':.3,'head/head-round':.3,'nose/nose-point-up':.3}),
 agent=dict(gender=0,years=39,muscle=.5,weight=.52,height=.62,race={'african':1},skin='middleage_african_female',skintint=(1.25,1.22,1.2),eyes='darkbrown',hair=['toigo_curled_under_bob','#1c1513'],browcolor='#17110f',brow='eyebrow009',outfit='male_casualsuit05',dye=[(jacket,'#1f5a57',255),(shirt,'#e4e4de',255),(pants,'#22272c',235)],shoes=['shoes04','#1c1b1b'],cap='#1c4f4c',
   face={'cheek/cheek-bones-incr':.4,'head/head-oval':.4,'mouth/mouth-lowerlip-volume-incr':.2}),
 busker=dict(gender=1,years=70,muscle=.4,weight=.42,height=.5,skin='old_caucasian_male',skintint=(.93,.84,.76),eyes='blue',hair=['short01','#c9c4ba'],browcolor='#a29b8f',brow='eyebrow010',beard=('moustache',3200,.17,'#bdb6aa'),stubble=.3,outfit='male_casualsuit05',dye=[(jacket,'#3d3a36',255),(shirt,'#d8cdb8',255),(pants,'#5a4a3a',235)],shoes=['shoes01','#3a2a20'],scarf='#3f5d7a',
   face={'nose/nose-scale-vert-incr':.4,'nose/nose-hump-incr':.3,'ears/ear-scale-incr':.5,'head/head-rectangular':.4,'cheek/cheek-volume-decr':.3}),
 porter=dict(gender=1,years=44,muscle=.62,weight=.62,height=.52,skin='middleage_caucasian_male',skintint=(.9,.78,.68),eyes='darkbrown',hair=['short02','#2a211c'],browcolor='#241b16',brow='eyebrow007',beard=('beard',6000,.05,'#2a211c'),stubble=.4,outfit='male_casualsuit05',dye=[(jacket,'#7c2f30',255),(shirt,'#e2ddd0',255),(pants,'#2a2c33',235)],shoes=['shoes05'],cap='#6e2728',
   face={'chin/chin-width-incr':.4,'head/head-square':.4,'nose/nose-hump-incr':.3}),
 # the coach to Liverpool
 waitress=dict(gender=0,years=27,muscle=.45,weight=.46,height=.56,skin='young_caucasian_female',skintint=(1.0,.95,.92),eyes='brownlight',hair=['ponytail01','#3a231a'],browcolor='#3a261d',brow='eyebrow009',outfit='female_elegantsuit01',dye=[(lambda x,y,z,t,b,n:t>4,'#ece8df',255),(lambda x,y,z,t,b,n:t<4,'#1d1d22',255)],shoes=['shoes04','#1c1a1b'],tights='#1f1c1f',apron='#23252b',
   face={'nose/nose-point-up':.4,'cheek/cheek-bones-incr':.3,'mouth/mouth-lowerlip-volume-incr':.3,'eyes/eye-scale-incr':.2,'head/head-oval':.4}),
 coachman=dict(gender=1,years=58,muscle=.5,weight=.76,height=.54,skin='middleage_caucasian_male',skintint=(1.03,.92,.86),eyes='blue',hair=['short02','#8d8983'],browcolor='#77716a',brow='eyebrow010',beard=('moustache',2600,.10,'#8a857e'),stubble=.2,outfit='male_casualsuit05',dye=[(jacket,'#2b3f63',255),(shirt,'#e8e6df',255),(pants,'#34363d',235)],shoes=['shoes04','#1c1a1a'],
   face={'nose/nose-volume-incr':.6,'cheek/cheek-volume-incr':.5,'head/head-round':.4,'neck/neck-double-incr':.4}),
)
if __name__=='__main__':
    os.makedirs(sys.argv[1],exist_ok=True)
    for n in sys.argv[2:] or PEOPLE: person(n,PEOPLE[n],sys.argv[1])
