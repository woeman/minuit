# Théo and his wardrobe: one head (owner.glb) and a file for each of his looks (owner-<look>.glb).  See README.md in this folder.
# He always wears a beret and a very thin moustache. The baguette he always carries is made by baguette.py.
from build import *
from extras import cast,tris,fill,smooth,grow,geo,join,quads,tube,near,torso,wt,NECK,F0
HE=dict(gender=1,years=31,muscle=.46,weight=.42,height=.6,skin='young_caucasian_male',eyes='brown',eyetint=(.75,1.05,1),
  face={**REST,'nose/nose-hump-incr':.45,'nose/nose-scale-horiz-decr':.35,'chin/chin-width-decr':.3,'eyes/eye-eyefold-angle-down':.3,'head/head-oval':.5,'mouth/mouth-upperlip-volume-incr':.2,'cheek/cheek-bones-incr':.5,'cheek/cheek-volume-decr':.25})
P=shape(HE); HAIRC='#2e1f16'
DOWN=np.array([0,-1.,0])

# ---------- cloth ----------
# Patterns are painted on the clothes themselves: every dot of the picture knows where on him it is.
# u runs round the body, arm or leg, v along it, in decimetres.
def bake(g,n):
    pos=np.zeros((n,n,3),np.float32); face=np.full((n,n),-1,np.int32); uv=g['uv']*n
    for k,(q,t) in enumerate(zip(g['F'],g['U'])):
        for i in((0,1,2),(0,2,3)):
            a,b,c=(uv[t[j]] for j in i); d=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
            if abs(d)<1e-9: continue
            x0,y0=np.floor(np.minimum(np.minimum(a,b),c)).astype(int); x1,y1=np.ceil(np.maximum(np.maximum(a,b),c)).astype(int); x0,y0=max(x0,0),max(y0,0); x1,y1=min(x1,n-1),min(y1,n-1)
            if x1<x0 or y1<y0: continue
            Y,X=np.mgrid[y0:y1+1,x0:x1+1]+.5; w1=((X-a[0])*(c[1]-a[1])-(c[0]-a[0])*(Y-a[1]))/d; w2=((b[0]-a[0])*(Y-a[1])-(X-a[0])*(b[1]-a[1]))/d; m=(w1>-.02)&(w2>-.02)&(w1+w2<1.02)
            r,s=(Y[m]-.5).astype(int),(X[m]-.5).astype(int); w1,w2=w1[m][:,None],w2[m][:,None]; r=n-1-r
            pos[r,s]=g['V'][q[i[0]]]*(1-w1-w2)+g['V'][q[i[1]]]*w1+g['V'][q[i[2]]]*w2; face[r,s]=k
    return pos,face
def wrap(g,pos,face,ok):
    sj={n:joint(STD,n) for n in ORDER}; W=g['W'][g['F']].mean(1); G=lambda *n:W[:,[I(x) for x in n]].sum(1)
    part=np.argmax(np.stack([G('hips','spine','chest','neck','clavL','clavR','head'),G('armL','foreL','handL','thumbL','fingL','tipsL','pointL','ptipL'),G('armR','foreR','handR','thumbR','fingR','tipsR','pointR','ptipR'),G('thighL','shinL','footL','toesL'),G('thighR','shinR','footR','toesR')]),0)[face[ok]]
    p=pos[ok].astype(float); u=np.arctan2(p[:,0],p[:,2]-.1)*1.5; v=p[:,1].copy()
    for k,s in((1,'L'),(2,'R')):
        m=part==k; q=p[m]; A,B,C=(sj[x+s] for x in('arm','fore','hand')); d1=(B-A)/np.linalg.norm(B-A); d2=(C-B)/np.linalg.norm(C-B); h=(d1+d2)/np.linalg.norm(d1+d2); t=((q-B)@h)>0; o=np.where(t[:,None],q-B,q-A); d=np.where(t[:,None],d2,d1); al=(o*d).sum(1); r=o-d*al[:,None]; e=np.clip(((q-B)@h)/1.4+.5,0,1); e=e*e*(3-2*e); down=(1-e)*((q-A)@d1)+e*(np.linalg.norm(B-A)+(q-B)@d2)
        n1=np.cross(d,[0,0,1.]); n1/=np.linalg.norm(n1,axis=1,keepdims=True); n2=np.cross(d,n1); u[m]=np.arctan2((r*n2).sum(1),(r*n1).sum(1)*(1 if s=='L' else -1))*.55; v[m]=-down
    for k,s in((3,'L'),(4,'R')):
        m=part==k; q=p[m]; ys=[sj[x+s][1] for x in('foot','shin','thigh')]; cx=np.interp(q[:,1],ys,[sj[x+s][0] for x in('foot','shin','thigh')]); cz=np.interp(q[:,1],ys,[sj[x+s][2] for x in('foot','shin','thigh')]); u[m]=np.arctan2(q[:,0]-cx,q[:,2]-cz)*.8
    return p,u,v,part
C=lambda h:rgb(h)
soft=lambda x,w:1/(1+np.exp(np.clip(-x/w,-60,60)))
def band(t,period,width,w=.004):         # 1 inside a stripe
    q=(t/period)%1*period; return soft(width/2-np.abs(q-period/2),w)
def mix(a,b,k): return a*(1-k[:,None])+b*k[:,None]
plain=lambda c:lambda p,u,v,part:np.tile(C(c),(len(u),1))
def breton(base,ink,period=.21,width=.075,yoke=5.25):    # the sailor's jersey: nothing on the shoulders
    return lambda p,u,v,part:mix(C(base),C(ink),band(v,period,width)*np.where((part==0)|(part>2),soft(yoke-v,.004),soft(-v-.63,.004)))
def cord(c,wale=.085): return lambda p,u,v,part:C(c)*(.86+.20*np.abs(np.sin(np.pi*u/wale)))[:,None]
def pinstripe(c,ink,gap=.3): return lambda p,u,v,part:mix(C(c),C(ink),band(u,gap,.02)*.7)
def tooth(a,b,s=.20):                    # houndstooth
    def f(p,u,v,part):
        x,y=(u/s*4)%4,(v/s*4)%4; h=x<2; w=y<2; d=((x+y)%2)<1; return mix(C(a),C(b),np.where(h&w,1,np.where(~h&~w,0,d*1.)).astype(float))
    return f
def glencheck(c,ink,over,s=1.05):        # fine lines crossing broad ones, with a thin bright check on top
    def f(p,u,v,part):
        x,y=(u/s)%1,(v/s)%1; a=lambda t,o:np.where(t<.5,(np.sin(o/s*2*np.pi*12)>0),.0)*1.; k=.5*a(x,u)+.5*a(y,v); k=k+.18*((x<.5)&(y<.5)); o=mix(C(c),C(ink),np.clip(k*.55,0,1)); return mix(o,C(over),.55*np.maximum(band(u+.26*s,s,.022),band(v+.26*s,s,.022)))
    return f
def waistcoat(shirt,front,back):         # painted over the shirt: a V at the neck, points below the belt
    def f(p,u,v,part):
        x,y,z=p.T; ax=np.abs(x); vee=.12+np.clip(y-4.0,0,9)*.52; arm=1.62-.12*np.clip(y-4.2,0,9); hem=1.45-.45*np.exp(-((ax-.45)/.35)**2); fr=z>.25
        k=((part==0)|(part>2))&(y>np.where(fr,hem,1.45))&(ax<arm+np.where(fr,0,.05))&(~fr|(ax>vee))&(y<6.55); o=shirt(p,u,v,part); vf=front(p,u,v,part); vb=back(p,u,v,part); o=np.where((k&fr)[:,None],vf,o); o=np.where((k&~fr)[:,None],vb,o)
        edge=k&fr&((ax<vee+.05)|(ax>arm-.05)|(y<hem+.05)); o=np.where(edge[:,None],o*.6,o)
        for b in(1.9,2.4,2.9,3.4,3.9): r=np.hypot(x-.03,y-b); o=np.where((k&fr&(r<.075))[:,None],C('#2a1c12')*(1+(r[:,None]<.04)*.7),o)
        return np.where((k&fr&(ax<.012))[:,None],o*.5,o)
    return f
def tailor(name,rules,n=1024):
    it=item('outfits',name); g=proxy(STD,it['file']); pos,face=bake(g,n); ok=face>=0; p,u,v,part=wrap(g,pos,face,ok); c=comps(g['F']); Cn=np.array([(c==k).sum() for k in range(c.max()+1)]); top=np.array([g['V'][g['F'][c==k]][:,:,1].max() if Cn[k] else 0 for k in range(c.max()+1)]); bot=np.array([g['V'][g['F'][c==k]][:,:,1].min() if Cn[k] else 0 for k in range(c.max()+1)])
    cf=c[face[ok]]; gr=np.asarray(img(it['material']['dye'],n,'RGB').resize((n,n))).astype(np.float32).mean(-1)[ok]; col=np.asarray(img(it['material']['diffuse'],n,'RGB').resize((n,n))).astype(np.float32)[ok].copy()
    for test,paint,cap,keep in rules:     # keep: how much of the cloth's own shading shows
        m=test(p,top[cf],bot[cf],Cn[cf]); w=np.minimum(gr[m],cap); s=np.clip(w/np.median(w),.35,1.25); col[m]=np.clip(paint(p[m],u[m],v[m],part[m])*(1-keep+keep*s)[:,None],0,255)
    out=np.zeros((n,n,3),np.float32); out[ok]=col; cov=ok.copy()
    for _ in range(6):                    # bleed past the seams
        for ax,d in((0,1),(0,-1),(1,1),(1,-1)):
            o2=np.roll(out,d,ax); c2=np.roll(cov,d,ax)&~cov; out[c2]=o2[c2]; cov|=c2
    out[~cov]=col.mean(0); return Image.fromarray(out.astype(np.uint8))

# ---------- things made for him ----------
HEAD={'head':1}
EYE=(joint(P,'eyeL')+joint(P,'eyeR'))/2; HB=np.array([0,EYE[1]+.62,joint(P,'head')[2]*.5+(EYE[2]-.95)*.5])
rim=lambda a:.20*np.cos(a)+.09*np.sin(a)      # pushed back off the forehead, lower over his right ear
def beret(hair):
    F=F0[(VW[:,I('head')]>.5)[F0].all(1)]; T=tris([dict(V=P,F=F),dict(V=hair['V'],F=hair['F'])]); N=64;K=22; th=np.linspace(0,2*np.pi,N,endpoint=False); D=np.stack([np.sin(th),0*th,np.cos(th)],1)
    r0=np.array([cast(HB+[0,rim(a),0],d,T) for a,d in zip(th,D)]); r0=fill(np.where(r0>1.6,np.nan,r0)); r0=smooth(np.maximum(np.maximum(r0,np.roll(r0,1)),np.roll(r0,-1)),3,2)+.03
    flop=.5+.5*np.cos(th-np.radians(245)); Rm=r0+.24+.34*flop**1.5+.05*np.sin(th*3+1); V=np.zeros((N,K,3)); uv=np.zeros((N,K,2))
    for j in range(K):
        s=j/(K-1)
        if s<.3: q=s/.3; r=r0+(Rm-r0)*np.sin(q*np.pi/2)**.9; h=.10*q+.20*q*q
        else: q=(s-.3)/.7; r=Rm*np.cos(q*np.pi/2)**.75; h=.30+.62*np.sin(q*np.pi/2)**.8
        w=np.sin(min(1,s/.3)*np.pi)*.022*np.sin(th*17+2*np.sin(th*3))+.02*np.sin(th*5+s*6)*np.sin(s*np.pi)
        V[:,j]=HB+D*(r+w)[:,None]; V[:,j,1]+=rim(th)*np.clip(1-s*.5,0,1)+h-.42*flop*(r/Rm)**2*np.sin(min(1,s/.3)*np.pi/2)*1.0+.0; uv[:,j]=np.stack([np.sin(th)*r*1.2,np.cos(th)*r*1.2],1)
    # it has to clear his head everywhere
    ctr=HB-[0,.1,0]
    for i in range(N):
        for j in range(1,K):
            d=V[i,j]-ctr; l=np.linalg.norm(d); t=cast(ctr,d/l,T)
            if t==t and t<1.9 and l<t+.05: V[i,j]=ctr+d/l*(t+.05)
    V[:,-1]=V[:,-1].mean(0); X_=smooth(V.reshape(N,-1),1,2).reshape(N,K,3); X_[:,1:-1]=(X_[:,:-2]+2*X_[:,1:-1]+X_[:,2:])/4; X_[:,0]=V[:,0]; X_[:,-1]=X_[:,-2].mean(0)+[0,.004,0]; V=X_
    inner=V[:,0]+[0,.16,0]-D*.05; tip=V[0,-1]
    return join(geo(V.reshape(-1,3),quads(N,K),uv.reshape(-1,2),wt(N*K,HEAD)),
      tube(V[:,0]+[0,.03,0],.034,6,True,wt(1,HEAD),flat=1.6,up=D),
      tube([tip-[0,.02,0],tip+[.01,.05,0],tip+[.03,.11,.01]],[.026,.02,.017],7,False,wt(1,HEAD),up=np.array([0,0,1.])))
def whisk(M):
    # two thin strokes from the middle of the lip to a waxed tip that turns up
    m=X.mouthpos(P); face=F0[(VW[:,[I('head'),I('jaw')]].sum(1)>.6)[F0].all(1)]; face=face[(P[face].mean(1)[:,2]>EYE[2]-.9)&(np.abs(P[face].mean(1)[:,1]-m[1])<.8)]; T=tris([dict(V=P,F=face)]); r=np.random.RandomState(8); parts=[]; hold=[]
    def at(x,y): t=cast(np.array([x,y,9.]),np.array([0,0,-1.]),T,False); return 9-t if t==t else np.nan
    for s in(1,-1):
        q=np.linspace(0,1,26); x=.022+.36*q; y=.155-.075*q**1.4+.13*np.clip((q-.74)/.26,0,1)**1.7; z=np.array([at(s*a,m[1]+b) for a,b in zip(x,y)]); ok=~np.isnan(z); z=np.interp(q,q[ok],z[ok]); z=smooth(z,1,2,False); lift=.008+.05*np.clip((q-.8)/.2,0,1)
        path=np.stack([s*x,m[1]+y,z+lift],1); rad=.0155*np.clip(q/.10+.35,0,1)*np.clip((1.04-q)/.55,.16,1)
        parts.append(tube(path,rad,7,False,wt(1,HEAD),flat=1,up=np.array([0,0,1.]))); hold.append(path)
        n=300; i=r.rand(n)**.9*24; k=i.astype(int); f=(i-k)[:,None]; o=path[k]*(1-f)+path[k+1]*f; d=path[k+1]-path[k]; d/=np.linalg.norm(d,axis=1,keepdims=True); up=np.array([0,1.,0]); o=o+up*(r.randn(n,1)*.007*np.clip(1.1-i/24,.2,1)[:,None])+[0,0,.004]
        d=d+up*(r.randn(n,1)*.10-.04)+[0,0,.12]; L=r.uniform(.04,.08,(n,1))*np.clip(1.2-i/24,.3,1)[:,None]; w=np.array([0,.0035,0]); hv=np.stack([o-w,o+w,o+d*L],1).reshape(-1,3); t=np.arange(3*n).reshape(-1,3); fc=np.concatenate([t,t[:,2:]],1); parts.append(geo(hv,fc,np.zeros((3*n,2)),wt(3*n,HEAD)))
    g=join(*parts); vis=np.unique(face); k=np.argpartition(((g['V'][:,None]-P[vis][None])**2).sum(-1),4,1)[:,:4]     # it moves with the lip underneath
    dd=1/np.maximum(((g['V'][:,None]-P[vis][k])**2).sum(-1),1e-4); dd/=dd.sum(1,keepdims=True); g['W']=(VW[vis][k]*dd[...,None]).sum(1); g['W']/=g['W'].sum(1,keepdims=True)
    return g,{n:(D[vis][k]*dd[...,None]).sum(1) for n,D in M.items()}
def rollneck(cloth,h=.62):
    T=tris([dict(V=P,F=NECK)]); n=joint(P,'neck'); N=64; th=np.linspace(0,2*np.pi,N,endpoint=False); D=np.stack([np.sin(th),0*th,np.cos(th)],1); ty=-.30*np.cos(th); prof=[(-.55,.10),(-.25,.06),(.1,.05),(h-.06,.05),(h,.09),(h-.05,.135),(h*.55,.16),(.08,.17),(.03,.13)]; V=[];uv=[]
    R=[smooth(np.clip(fill(np.array([cast(n+[0,np.clip(y+t,.0,.5),0],d,T) for d,t in zip(D,ty)])),.4,.85),4,2) for y,_ in prof]
    for i in range(N):
        for j,(y,pad) in enumerate(prof): V.append(n+D[i]*(R[j][i]+pad+.01*np.sin(th[i]*5+j))+[0,y+ty[i],0]); uv.append([i/N*8,j*.12])
    W=np.zeros((len(V),NB)); yy=np.tile([a for a,_ in prof],N); k=np.clip((yy+.2)/.8,0,1); W[:,I('neck')]=.35+.45*k; W[:,I('chest')]=.65-.45*k; return geo(V,quads(N,len(prof)),uv,W)
def knot(cloth,w=.17):
    n=joint(P,'neck'); T=tris([dict(V=cloth['V'],F=torso(cloth)),dict(V=P,F=NECK)]); y=n[1]-.36; z=np.nanmax([cast(np.array([0,y+d,0]),np.array([0,0,1.]),T) for d in(-.1,0,.1)]+[.5])+.16; V=[];uv=[]
    for i in range(17):
        for j in range(13):
            a=2*np.pi*i/16; b=np.pi*j/12; q=1+.12*np.sin(a*3+b*2)+.07*np.sin(a*7); V.append([np.sin(a)*np.sin(b)**.7*w*q*.85,y+np.cos(b)*w*.75+.03*np.sin(a*2),z-.03+np.cos(a)*np.sin(b)**.7*w*.6*q]); uv.append([i/8,j/12])
    return geo(V,quads(17,13,False)[:,::-1],uv,wt(len(V),{'neck':.3,'chest':.7}))
def coat(cloth,length=5.9,belt=False):
    # the long part of an overcoat, from the waist to below the knee, open in front
    legs_=cloth['F'][(cloth['W'][:,[I(x+s) for x in('arm','fore','hand','fing','tips','point','ptip','thumb') for s in 'LR']].sum(1)[cloth['F']]<.2).all(1)]; T=tris([dict(V=cloth['V'],F=legs_)]); hip=joint(P,'hips'); y0=hip[1]+1.25; c=np.array([0,0,.12]); NX,NY=89,34; ys=np.linspace(y0,y0-length,NY); A=np.zeros((NY,NX)); R=np.zeros((NY,NX))
    for i,y in enumerate(ys):
        s=i/(NY-1); g=.015+.20*np.clip(s-.2,0,1); A[i]=np.linspace(g,2*np.pi-g,NX); R[i]=[cast(c+[0,y,0],np.array([np.sin(t),0,np.cos(t)]),T) if y>-2 else np.nan for t in A[i]]
    for i in range(NY): R[i]=np.where(np.isnan(R[i]),R[i-1]*1.0 if i else 1.5,R[i])
    R=np.maximum.accumulate(R,0); R=grow(R,1)
    for _ in range(4): R=smooth(smooth(R,1,1,False).T,1,1,False).T
    s=np.linspace(0,1,NY)[:,None]; R=R+.05+.10*np.clip(s*6,0,1)+s*(.20+.10*np.sin(A*7+1))+.10*np.clip(s*3,0,1)*np.clip(np.cos(A),0,1); V=np.stack([np.sin(A)*R,np.repeat(ys[:,None],NX,1),c[2]+np.cos(A)*R],-1); f=quads(NY,NX,False); W=near(cloth,V.reshape(-1,3)).reshape(NY,NX,-1); keep=W.copy()
    for _ in range(24): W=np.pad(W,((1,1),(1,1),(0,0)),mode='edge'); W=(W[1:-1,1:-1]*2+W[:-2,1:-1]+W[2:,1:-1]+W[1:-1,:-2]+W[1:-1,2:])/6; W[:3]=keep[:3]
    hold=(np.clip(s*1.6,0,.30)*(.55-.45*np.cos(A)))[...,None]; W=W*(1-hold); W[...,I('hips')]+=hold[...,0]; uv=np.stack([A*1.6,V[...,1]*1.6],-1).reshape(-1,2); g=geo(V.reshape(-1,3),f,uv,W.reshape(NY*NX,-1)); out=[g]; b=None
    out.append(tube(V[-1],.03,6,False,W[-1],flat=1,up=np.array([0,1.,0])))
    if belt:
        n=72; a=np.linspace(0,2*np.pi,n,endpoint=False); q=np.array([cast(c+[0,y0,0],np.array([np.sin(t),0,np.cos(t)]),T) for t in a]); q=smooth(np.maximum(np.maximum(fill(q),np.roll(q,1)),np.roll(q,-1)),2,2)+.13; ring=np.stack([np.sin(a)*q,0*a+y0,c[2]+np.cos(a)*q],1); D=np.stack([np.sin(a),0*a,np.cos(a)],1); wr=near(cloth,ring); out.append(tube(ring,.03,8,True,wr,flat=6.5,up=D))
        z=ring[0]+[0,0,.05]; e=np.linspace(0,2*np.pi,20,endpoint=False); b=tube(np.stack([z[0]+np.sign(np.cos(e))*np.abs(np.cos(e))**.5*.20,z[1]+np.sign(np.sin(e))*np.abs(np.sin(e))**.5*.25,z[2]+0*e],1),.035,6,True,np.repeat(wr[:1],20,0),up=np.array([0,0,1.]))
        x=np.linspace(0,1,10); tail=np.stack([-.12-.25*x,y0-.05-1.0*x,np.interp(x,[0,1],[ring[0,2]+.08,ring[0,2]+.16])],1); out.append(tube(tail,.022,6,False,np.repeat(wr[:1],10,0),flat=7,up=np.array([0,0,1.])))
    return join(*out),b
def cloth_tile(kind,a,b=None,n=256):      # small repeating pictures for scarves and coats
    y,x=np.mgrid[0:n,0:n]/n; r=rs.rand(n,n)
    if kind=='wool': q=np.asarray(Image.fromarray((rs.rand(64,64)*255).astype(np.uint8)).resize((n,n),Image.BICUBIC))/255.; return Image.fromarray(np.clip((.90+.10*q+.10*(r-.5))[...,None]*rgb(a),0,255).astype(np.uint8))
    if kind=='rib': return Image.fromarray(np.clip((.62+.42*np.abs(np.sin(x*np.pi*8))+.05*(r-.5))[...,None]*rgb(a),0,255).astype(np.uint8))
    if kind=='dots': k=4; X_=(x*k+.5*(np.floor(y*k)%2))%1-.5; Y_=(y*k)%1-.5; m=(np.hypot(X_,Y_)<.16)[...,None]*1.; return Image.fromarray((rgb(a)*(1-m)+rgb(b)*m).astype(np.uint8))
    if kind=='tartan':
        t=lambda z:np.where((z%1)<.42,1.,0)*.5; k=t(x)+t(y); o=rgb(a)*(1-k[...,None]*.75)+rgb(b)*k[...,None]*.75; l=((np.abs((x%1)-.71)<.02)|(np.abs((y%1)-.71)<.02))[...,None]; o=np.where(l,o*.3+rgb('#efe3c8')*.7,o); return Image.fromarray(np.clip(o*(.92+.12*r[...,None]),0,255).astype(np.uint8))
    if kind=='stripe': m=(np.sin(y*2*np.pi*3)>.2)[...,None]*1.; return Image.fromarray(np.clip((rgb(a)*(1-m)+rgb(b)*m)*(.93+.1*r[...,None]),0,255).astype(np.uint8))
    if kind=='silk': return Image.fromarray(np.clip((.97+.05*np.sin((x+y)*2*np.pi*40))[...,None]*rgb(a),0,255).astype(np.uint8))
    return weave(a,kind)

# ---------- the wardrobe ----------
FOULARD=dict(loops=[(-.14,-.01,.07,.34,0),(-.04,-.03,.07,.26,2.1)],drop=.40,puff=.05,crease=2.2,slack=.42,ends=((.13,.05,.85,.10,.16),(-.12,.04,.62,.09,.15)))          # knotted at the throat
OPEN=dict(loops=[(-.20,-.02,.08,.52,.6),(-.10,-.03,.07,.40,2.4)],drop=.85,puff=.06,crease=2.2,slack=.45,ends=((.62,.03,3.6,.24,.02),(-.62,.03,3.2,.24,.02)))   # just hung round the neck
BIG=dict(loops=[(-.34,.07,.24,.70,0),(.0,.0,.22,.64,1.7),(.24,-.08,.17,.44,3.9)],ends=((.42,.12,3.9,.46,.12),(-.38,.08,2.6,.42,.12)))
S5='male_casualsuit05'; S2='male_casualsuit02'; S1='male_casualsuit01'; DB='toigo_male_double-breasted_suit'; DJ='toigo_suit_with_dinner_jacket'; BT='toigo_suit_with_jacket_and_bowtie'; WS='male_worksuit01'
legs=lambda p,t,b,n:b<-6
all_=lambda p,t,b,n:b>-99
btn=lambda p,t,b,n:(n<300)&(t-b<.3)
bow=lambda t,b,n:(t<6.9)&(b>6.1)&(n>300)&(n<600)
db_jacket=lambda p,t,b,n:(n==1601)|(n==72); db_shirt=lambda p,t,b,n:(n==104)|(n==474)|(n==436); 
bt_jacket=lambda p,t,b,n:n==6267; bt_shirt=lambda p,t,b,n:(n==730)|((n==276)&(b>3.9)); bt_bow=lambda p,t,b,n:(n==580)|(n==316)
LOOKS=dict(
 mariniere=dict(outfit=S2,dye=[(lambda p,t,b,n:t>6,breton('#efe8d8','#1d2b4c'),205,.8),(legs,plain('#27304a'),235,.8)],shoes=('shoes05',),beret='#16171b',scarf=('silk','#b3202a',None,FOULARD)),
 camel=dict(outfit=BT,drop=bt_bow,dye=[(bt_jacket,plain('#b98a52'),255,.8),(btn,plain('#94683a'),255,.6),(bt_shirt,plain('#1b1a1c'),255,.2),(legs,plain('#2a2a2f'),255,.8)],shoes=('shoes01','#241a16'),beret='#5d1622',roll='#1b1a1c',coat='#b98a52',scarf=('knit','#5d1622',None,OPEN)),
 velours=dict(outfit=DB,drop=lambda p,t,b,n:n==436,dye=[(db_jacket,cord('#235040'),255,.35),(db_shirt,plain('#e9dec6'),255,.2),(btn,plain('#6b4524'),255,.8),(legs,cord('#b4803c',.07),255,.35)],shoes=('shoes01','#5a3420'),beret='#d9c9a6',roll='#e9dec6',scarf=('knit','#d19a2b',None,dict(loops=X.LOOPS)),glasses='#b08a3e'),
 tweed=dict(outfit=BT,dye=[(bt_jacket,glencheck('#a8977c','#453a33','#a3402c'),255,.7),(bt_shirt,plain('#f0eadd'),255,.7),(btn,plain('#7d6a50'),255,.6),(bt_bow,plain('#7a1f2b'),255,.6),(legs,glencheck('#a8977c','#453a33','#a3402c'),255,.7)],shoes=('shoes01','#6d3c22'),beret='#28402f',glasses='#3b2416'),
 atelier=dict(outfit=S5,dye=[(jac5:=(lambda p,t,b,n:(t>6.2)&(b<.9)&(n>1000)),plain('#2453a6'),255,.9),(lambda p,t,b,n:(t>6)&(n<400),breton('#f1ebdd','#a32530',yoke=9),70,.1),(legs,plain('#d8cbb0'),215,.8)],shoes=('shoes05','#8f8a80'),beret='#b4532c',scarf=('dots','#c02a2e','#f4ead6',FOULARD),glasses='#1c1a1a'),
 smoking=dict(outfit=DJ,drop=lambda p,t,b,n:bow(t,b,n),dye=[(lambda p,t,b,n:(n==194)|(n==474),plain('#151517'),255,.1)],shoes=('shoes04','#141214'),beret='#121214',roll='#151517',scarf=('silk','#8e1524',None,OPEN)),
 gilet=dict(outfit=S1,dye=[(lambda p,t,b,n:(p[:,1]>1.45)|((np.abs(p[:,0])>2.6)&(p[:,1]>0)),waistcoat(pinstripe('#e8edf1','#7f9ab8',.14),tooth('#e6dcc6','#33291f'),plain('#4a2530')),255,.75),(lambda p,t,b,n:~((p[:,1]>1.45)|((np.abs(p[:,0])>2.6)&(p[:,1]>0))),pinstripe('#5a4334','#a58a6c',.24),222,.75)],shoes=('shoes01','#7d4a26'),beret='#6f7278',scarf=('dots','#23365f','#f0e6cf',FOULARD)),
 trench=dict(outfit=BT,drop=lambda p,t,b,n:(n==580)|(n==316)|((n==276)&(b<3)),dye=[(bt_jacket,plain('#cbb48c'),255,.8),(bt_shirt,plain('#22335a'),255,.3),(legs,plain('#1f2a44'),255,.8)],shoes=('shoes01','#4b2a1a'),beret='#1e2c50',coat='#cbb48c',belt=True,scarf=('tartan','#a02a28','#1f3f38',BIG)),
 rose=dict(outfit=DB,drop=lambda p,t,b,n:n==436,dye=[(db_jacket,plain('#c98a8c'),255,.9),(db_shirt,breton('#f2ece0','#20283f',.19,.07,99),255,.1),(btn,plain('#f0e2d0'),255,.6),(legs,plain('#c98a8c'),255,.9)],shoes=('shoes05',),beret='#3f1d3a',scarf=('silk','#0f5c4d',None,OPEN),glasses='#8a5a2b'),
 salopette=dict(outfit=WS,dye=[(lambda p,t,b,n:n==1048,breton('#f3ecdd','#b3262c',.21,.08,5.6),255,.7),(lambda p,t,b,n:n==2312,plain('#8a5a36'),235,.8),(lambda p,t,b,n:n==44,plain('#a8823c'),255,.6)],shoes=('shoes05',),beret='#b3202a',scarf=('silk','#1d2b4c',None,FOULARD)),
)
def skintex():
    a=np.asarray(Image.open(A+'textures/'+item('skins',HE['skin'])['material']['diffuse']).convert('RGB')).astype(np.float32); return Image.fromarray(np.clip(a*np.array([1.0,.985,.97]),0,255).astype(np.uint8))
def flesh(G,B,full,k,nm,size,lift,M=None):
    uu=B['uv'][B['U'][k].reshape(-1)]; lo=np.clip([uu[:,0].min()-.004,1-uu[:,1].max()-.004],0,1); hi=np.clip([uu[:,0].max()+.004,1-uu[:,1].min()+.004],0,1); W=full.width; c=full.crop([int(lo[0]*W),int(lo[1]*W),int(hi[0]*W),int(hi[1]*W)]); s=min(1,size/max(c.size)); c=c.resize([max(8,int(x*s)) for x in c.size],Image.LANCZOS)
    G.part(B,G.mat(nm,map=G.image(c,88),rough=.55),k,lift=lift,name=nm,morphs=M,remap=np.concatenate([lo,hi]))
B=body(P); ISHEAD=(VW[:,[I(x) for x in('head','jaw','eyeL','eyeR')]].sum(1)>.5)[B['F']].all(1); HAIR=item('hair','short01')
def bones(G,lift,f):
    G.skin({n:joint(P,n)*.1+[0,lift,0] for n in ORDER}); G.write(f); print(os.path.basename(f),os.path.getsize(f)//1000,'kB',flush=True)
def head(out):
    G=GLB(); M=morphs('caucasian'); full=skintex(); m=X.mouthpos(P)
    flesh(G,B,full,ISHEAD,'head',1024,0,M)
    e=proxy(P,CAT['eyeMesh']); ei=np.asarray(tex(item('eyes','brown')['material']['diffuse'],512)).astype(np.float32); ei[...,:3]=np.clip(ei[...,:3]*np.where((ei[...,:3].max(-1)-ei[...,:3].min(-1)>45)[...,None],np.array(HE['eyetint']),1),0,255); ei[...,:3]*=.86; sat=ei[...,:3].mean(-1,keepdims=True); ei[...,:3]=sat+(ei[...,:3]-sat)*.75
    G.part(e,G.mat('eyes',map=G.image(Image.fromarray(ei.astype(np.uint8),'RGBA'),90),rough=.08,alpha=.5),name='eyes')
    for kind,i in(('eyebrows','eyebrow012'),('eyelashes','eyelashes01'),('teeth','teeth_base')):
        it=item(kind,i); im=tex(it['material']['diffuse'],512); im=dye(im,HAIRC,.75,90) if kind=='eyebrows' else im; mo=pmorph(M,it['file']); G.part(proxy(P,it['file']),G.mat(kind,map=G.image(im,85),alpha=.35,double=True),name=kind,morphs=mo if kind!='teeth' else {'open':mo['open']})
    h=proxy(P,HAIR['file']); c=h['V'][h['F']].mean(1); a=np.arctan2(c[:,0],c[:,2]-HB[2]); under=c[:,1]<HB[1]+rim(a)+.06
    G.part(h,G.mat('hair',map=G.image(hairdye(tex(HAIR['material']['dye'],1024),HAIRC),84),rough=.6,alpha=.4,double=True),under,name='hair')
    g,mo=whisk(M); G.part(g,G.mat('beard',color='#140c07',rough=1,double=True),name='beard',morphs=mo)
    bones(G,0,f'{out}/owner.glb')
def look(name,out):
    L=LOOKS[name]; G=GLB(); hide=np.zeros(NV,bool); it=item('outfits',L['outfit']); cloth=proxy(P,it['file']); sh=item('shoes',L['shoes'][0]); shoe=proxy(P,sh['file']); lift=-shoe['V'][:,1].min()*.1
    for g in(cloth,shoe):
        if len(g['dele']): hide[np.asarray(g['dele'],int)]=True
    flesh(G,B,skintex(),~hide[B['F']].all(1)&~ISHEAD,'skin',512,lift)
    keep=None
    if L.get('drop'): s=proxy(STD,it['file']); c=comps(s['F']); y=s['V'][s['F']][:,:,1]; k=np.unique(c); ix=np.searchsorted(k,c); n=np.bincount(ix)[ix]; t=np.array([y[c==u].max() for u in k])[ix]; b=np.array([y[c==u].min() for u in k])[ix]; keep=~L['drop'](s['V'][s['F']].mean(1),t,b,n)
    if L.get('coat'): cut=cloth['V'][cloth['F']][:,:,1].max(1)>joint(P,'hips')[1]+.95; s=proxy(STD,it['file']); c=comps(s['F']); low=np.array([s['V'][s['F'][c==u]][:,:,1].min()<-6 if (c==u).any() else False for u in range(c.max()+1)])[c]; keep=keep&(cut|low)       # the coat takes over from the jacket below the waist
    nm=it['material'].get('normal'); G.part(cloth,G.mat('cloth',map=G.image(tailor(L['outfit'],L['dye']),86),normal=G.image(tex(nm,1024 if L['outfit'] in(S1,S5) else 512).convert('RGB'),84) if nm else None,rough=.85,double=True),keep,lift=lift,name='cloth')
    si=tex(sh['material']['diffuse'],512).convert('RGB'); si=dye(si,L['shoes'][1],dark=110) if len(L['shoes'])>1 else si; G.part(shoe,G.mat('shoes',map=G.image(si,82),rough=.4),(shoe['V'][shoe['F']][:,:,1]<shoe['V'][:,1].min()+1.0).all(1),lift=lift,name='shoes')
    add=lambda g,n,rough,**k:G.part(g,G.mat(n,rough=rough,**k),lift=lift,name=n)
    add(beret(proxy(P,HAIR['file'])),'hat',.95,map=G.image(cloth_tile('wool',L['beret']),86),double=True)
    if L.get('roll'): add(rollneck(cloth),'collarcloth',.95,map=G.image(cloth_tile('rib',L['roll']),86),double=True)
    if L.get('coat'):
        g,b=coat(cloth,belt=L.get('belt')); add(g,'coatcloth',.9,map=G.image(cloth_tile('wool',L['coat']),86),double=True)
        if b: add(b,'buckle',.4,color='#5a3a20')
    if L.get('scarf'):
        kind,a,b,o=L['scarf']; g=X.scarf(P,cloth,**o); g=join(g,knot(cloth)) if o is FOULARD else g; add(g,'scarf',.55 if kind in('silk','dots') else .95,map=G.image(cloth_tile(kind,a,b),88),double=True)
    if L.get('glasses'): add(X.glasses(P),'glasses',.25,color=L['glasses'])
    bones(G,lift,f'{out}/owner-{name}.glb')
if __name__=='__main__':
    os.makedirs(sys.argv[1],exist_ok=True)
    for n in sys.argv[2:] or ['head',*LOOKS]: head(sys.argv[1]) if n=='head' else look(n,sys.argv[1])
