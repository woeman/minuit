# The mimes: white faces, black tears, white gloves, sailor's jerseys. They are ordinary people from build.py with paint on.
#   MH_ASSETS=package/assets python3 tools/people/mime.py /tmp/people        then pack them as README.md says
from theo import *
WHITE=np.array([238,235,228.]); BLACK=np.array([20,17,18.]); RED=np.array([168,22,30.])
GLOVE=['hand','thumb','point','ptip','fing','tips']
def lay(a,c,k): return a*(1-k[...,None])+c*k[...,None]
def grease(tears,lips):                 # painted where it lies on the face, not on the picture of the skin
    def f(P,B,a):
        F=B['F']; hs=(VW[:,[I(x) for x in('head','jaw','eyeL','eyeR','neck')]].sum(1)>.5)[F].all(1); n=a.shape[0]
        hand=(VW[:,[I(x+s) for x in GLOVE for s in 'LR']].sum(1)>.35)[F].all(1)
        pos,face=bake(dict(F=F[hs],U=B['U'][hs],V=P,uv=B['uv']),n); ok=face>=0; x,y,z=(pos[ok][:,k] for k in range(3)); s=a[ok].copy()
        e=joint(P,'eyeL'); m=X.mouthpos(P); hd=joint(P,'head'); ax=np.abs(x); lum=s.mean(-1); med=np.median(lum)
        jaw=np.interp(z,[hd[2]-.3,hd[2]+.35,m[2]-.25,m[2]],[m[1]+.35,m[1]-.05,m[1]-.60,m[1]-.66])       # the paint stops along the jaw
        k=soft(y-jaw,.018)*soft(z-(hd[2]+.02),.02)*.96
        crack=np.clip(lum/med,.55,1.12)**.55; w=WHITE*crack[:,None]                               # pores and lines still show through it
        s=s*(1-k[:,None])+w*k[:,None]
        s=lay(s,WHITE*1.02,.0*k)
        for (dx,up,dn,wd) in tears:                                                                # a black diamond through each eye
            dy=y-e[1]; h=np.where(dy>0,up,dn); d=1-np.abs(ax-e[0]-dx)/wd-np.abs(dy)/h; s=lay(s,BLACK,soft(d,.035)*.94*(z>e[2]-.4))
        rim=np.hypot((ax-e[0])/.235,(y-e[1])/.115); s=lay(s,BLACK,soft(1-rim,.10)*.88*(z>e[2]-.4))   # kohl all round
        lx,ly=ax/lips[0],(y-m[1])/lips[1]; bow=1-lx**2-(ly-.35*np.clip(.35-lx,0,1)*-1*(ly>0))**2; s=lay(s,RED,soft(bow,.09)*.93*(z>m[2]-.35))
        a=a.copy(); a[ok]=s
        g=np.asarray(mask(B,hand,(n,n),7).filter(ImageFilter.GaussianBlur(2))).astype(np.float32)/255.; l=a.mean(-1); l=l/max(np.median(l[g>.9]),1); cotton=np.array([236,234,228.])*np.clip(.72+.28*l,.6,1.06)[...,None]
        return a*(1-g[...,None])+cotton*g[...,None]
    return f
def braces(shirt,c):                     # painted over the jersey: two at the front, crossed behind
    def f(p,u,v,part):
        x,y,z=p.T; ax=np.abs(x); o=shirt(p,u,v,part); t=(part==0)|(part>2); fr=z>.2
        k=np.where(fr,soft(.085-np.abs(ax-.95+.05*(y-3)),.006),soft(.085-np.abs(ax-np.abs(.22*(y-3.2))),.006))*t
        o=mix(o,C(c),k); b=np.hypot(ax-.95,y-1.75); return mix(o,C('#c9b27a'),soft(.06-b,.006)*t*fr)
    return f
def cuff(P,cloth,hair):                  # the rolled edge of a glove
    out=[]
    for s in 'LR':
        a,b=joint(P,'hand'+s),joint(P,'fore'+s); d=(b-a)/np.linalg.norm(b-a); T=tris([dict(V=P,F=F0[(VW[:,[I('fore'+s),I('hand'+s)]].sum(1)>.5)[F0].all(1)])]); c=a+d*.42
        u=np.cross(d,[0,1.,0]); u/=np.linalg.norm(u); w=np.cross(d,u); th=np.linspace(0,2*np.pi,28,endpoint=False); R=np.array([np.cos(t)*u+np.sin(t)*w for t in th]); r=smooth(fill(np.array([cast(c,q,T,False) for q in R])),2,2)
        path=c+R*(r+.03)[:,None]; g=tube(path,.045,8,True,wt(1,{'fore'+s:.5,'hand'+s:.5})) if False else None
        V=[];uv=[]
        for i in range(28):
            for j in range(9): b_=2*np.pi*j/8; V.append(c+R[i]*(r[i]+.035+.05*np.cos(b_))+d*.075*np.sin(b_)); uv.append([i/28,j/8])
        out.append(geo(V,quads(28,9),uv,wt(len(V),{'fore'+s:.6,'hand'+s:.4})))
    return join(*out),dict(color='#ece9e2',rough=.95,double=True)
def headring(P,hair,c,N=64,low=lambda a:0*a):
    F=F0[(VW[:,I('head')]>.5)[F0].all(1)]; T=tris([dict(V=P,F=F)]+([dict(V=hair['V'],F=hair['F'])] if hair else [])); th=np.linspace(0,2*np.pi,N,endpoint=False); D=np.stack([np.sin(th),0*th,np.cos(th)],1)
    r=np.array([cast(c+[0,l,0],d,T) for l,d in zip(low(th),D)]); r=np.where(r>1.35,np.nan,r); return th,D,smooth(fill(r),3,2)
def tophat(P,cloth,hair):                # seen better days: leaning, dented, and gone soft in the crown
    c=np.array([0,joint(P,'eyeL')[1]+.60,joint(P,'head')[2]+.32]); N=64; low=lambda a:.10*np.cos(a)+.09*np.sin(a); th,D,r=headring(P,hair,c,N,low); r=r+.035
    prof=[(.62,.10,1),(.60,.13,1),(.40,.05,1),(.18,.0,1),(.03,.02,1)]+[(.0+.10*(q/9)**2*1.2-.05*np.sin(q/9*np.pi),.04+q/9*1.55,0) for q in range(10)]+[(-.02,1.63,0),(-.35,1.64,0),(-.75,1.60,0)]
    K=len(prof); V=np.zeros((N,K,3)); uv=np.zeros((N,K,2)); R0=r.mean()
    for j,(o,h,b) in enumerate(prof):
        q=min(1,max(0,h)/1.6); rr=(r*(1-.6*q)+R0*.6*q) if not b else r
        rr=np.maximum(rr+o,.02); dent=-.16*np.exp(-((th-1.1)/.35)**2)*np.exp(-((h-.95)/.3)**2)-.07*np.exp(-((th-4.4)/.5)**2)*np.exp(-((h-1.2)/.25)**2); rr=rr+(0 if b else dent)
        curl=.13*np.abs(np.sin(th))**2*max(0,o)/.6*b                                    # the brim turns up at the sides
        V[:,j]=c+D*rr[:,None]; V[:,j,1]+=low(th)*(1-.3*q)+h+curl+.02*np.sin(th*5+h*4)*q; V[:,j,0]+=.10*q*q; V[:,j,2]-=.07*q; uv[:,j]=np.stack([th*1.3,np.full(N,h*1.6+o)],1)
    F=quads(N,K); g=geo(V.reshape(-1,3),F,uv.reshape(-1,2),wt(N*K,HEAD)); g['F']=g['U']=F[:,::-1].copy()
    return g,dict(map=weave('#1d1b1d','linen'),rough=.8,double=True)
def ribbon(P,cloth,hair):
    g,_=tophat(P,cloth,hair); V=g['V'].reshape(64,-1,3); c=V.mean(0); W=[]; uv=[]
    for j,t in((0,0),(1,.5),(2,1)):
        q=V[:,5]*(1-t*.9)+V[:,7]*t*.9; m=q.mean(0); o=q-m; W.append(m+o*(1+.022/np.linalg.norm(o,axis=1,keepdims=True)))
    W=np.stack(W,1); return geo(W.reshape(-1,3),quads(64,3)[:,::-1],np.zeros((192,2)),wt(192,HEAD)),dict(color='#8c1a20',rough=.6,double=True)
def flower(P,cloth,hair):                # a paper carnation on a stalk that bobs when he looks at you
    g,_=tophat(P,cloth,hair); V=g['V'].reshape(64,-1,3); a=V[6,6]; tip=a+[.10,1.55,.25]; path=[a*(1-t)+tip*t+np.array([.18*np.sin(t*np.pi),0,.10*np.sin(t*np.pi)]) for t in np.linspace(0,1,9)]
    out=[]; rs2=np.random.RandomState(4); up=np.array([.25,.75,.6]); up/=np.linalg.norm(up); u=np.cross(up,[1.,0,0]); u/=np.linalg.norm(u); w=np.cross(up,u)
    for ring,(n,L,op) in enumerate(((9,.30,1.25),(8,.26,.85),(6,.20,.45),(4,.13,.15))):
        for i in range(n):
            t=2*np.pi*(i+ring*.4)/n+rs2.uniform(-.1,.1); o=np.cos(t)*u+np.sin(t)*w; s=np.cross(up,o); d=np.cos(op)*up+np.sin(op)*o; Q=[]
            for v in(0,.5,1):
                for h in(-1,0,1): Q.append(path[-1]+d*L*v+s*h*L*.42*(.35+.9*v)+up*(.035*(h!=0)*v+rs2.uniform(-.018,.018)*v))
            out.append(geo(Q,quads(3,3,False),np.zeros((9,2)),wt(9,HEAD)))
    return join(*out),dict(color='#c4161f',rough=.8,double=True)
def stalk(P,cloth,hair):
    g,_=tophat(P,cloth,hair); a=g['V'].reshape(64,-1,3)[6,6]; tip=a+[.10,1.55,.25]; path=np.array([a*(1-t)+tip*t+np.array([.18*np.sin(t*np.pi),0,.10*np.sin(t*np.pi)]) for t in np.linspace(0,1,9)])
    V=[]
    for q in path:
        for j in range(6): b=2*np.pi*j/5; V.append(q+[.022*np.cos(b),0,.022*np.sin(b)])
    return geo(V,quads(9,6,False),np.zeros((54,2)),wt(54,HEAD)),dict(color='#2c5a2a',rough=.8,double=True)
def silk(P,cloth,hair): return scarf(P,cloth,seed=4,**FOULARD),dict(map=cloth_tile('silk','#b01a22'),rough=.55,double=True)
from extras import scarf
top=lambda p,t,b,n:t>6
def suit_(c,a,b,st,trousers): return lambda:tailor(S2,[(top,braces(breton(a,b,.235,.105),st) if st else breton(a,b,.235,.105),205,.8),(legs,plain(trousers),235,.8)])
MIMES=dict(
 mime=dict(gender=1,years=38,muscle=.42,weight=.36,height=.66,skin='middleage_caucasian_male',eyes='ice',hair=['short01','#141113'],browcolor='#050505',brow='eyebrow004',outfit=S2,cloth=suit_(0,'#ece7dc','#17161a','#7f151b','#1b1a1e'),shoes=['shoes05','#1a1819'],
   paint=grease([(0,.62,.72,.085)],(.215,.105)),under=.62,extra=dict(gloves=cuff,tophat=tophat,ribbon=ribbon,stalk=stalk,flower=flower),
   face={'cheek/cheek-bones-incr':.7,'cheek/cheek-volume-decr':.5,'nose/nose-scale-vert-incr':.4,'nose/nose-point-down':.3,'chin/chin-height-incr':.4,'head/head-rectangular':.3,'eyes/eye-scale-incr':.35,'ears/ear-scale-incr':.3}),
 mimette=dict(gender=0,years=30,muscle=.42,weight=.4,height=.58,skin='young_caucasian_female',eyes='grey',hair=['toigo_blunt_bob_with_bangs','#121013'],browcolor='#050505',brow='eyebrow002',outfit=S2,cloth=suit_(0,'#ece7dc','#17161a',None,'#1b1a1e'),shoes=['shoes05','#1a1819'],
   paint=grease([(0,.30,.80,.07)],(.17,.11)),extra=dict(gloves=cuff,scarf=silk),
   face={'cheek/cheek-bones-incr':.4,'head/head-oval':.5,'eyes/eye-scale-incr':.45,'mouth/mouth-lowerlip-volume-incr':.3,'nose/nose-scale-horiz-decr':.3}),
)
if __name__=='__main__':
    os.makedirs(sys.argv[1],exist_ok=True)
    for n in sys.argv[2:] or MIMES: person(n,MIMES[n],sys.argv[1])
