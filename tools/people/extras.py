# Things MakeHuman has no model for: scarf, apron, glasses, bag, cap, beard. Built on the finished body.
from human import *
I=ORDER.index
def wt(n,names):
    W=np.zeros((n,NB))
    for k,v in names.items(): W[:,I(k)]=v
    return W
def quads(nu,nv,close=True,off=0):
    F=[]
    for a in range(nu if close else nu-1):
        for b in range(nv-1): F.append([a*nv+b,((a+1)%nu)*nv+b,((a+1)%nu)*nv+b+1,a*nv+b+1])
    return np.array(F)+off
def geo(V,F,uv,W): return dict(V=np.asarray(V,float),F=np.asarray(F,int),U=np.asarray(F,int),uv=np.asarray(uv,float),W=W)
def join(*g):
    o=0;V=[];F=[];uv=[];W=[]
    for x in g: V.append(x['V']);F.append(x['F']+o);uv.append(x['uv']);W.append(x['W']);o+=len(x['V'])
    return geo(np.concatenate(V),np.concatenate(F),np.concatenate(uv),np.concatenate(W))
def tris(gs):
    return np.concatenate([np.concatenate([g['V'][g['F'][:,[0,1,2]]],g['V'][g['F'][:,[0,2,3]]]]) for g in gs])
def cast(o,d,T,far=True):         # furthest (or nearest) hit of a ray, decimetres
    e1=T[:,1]-T[:,0];e2=T[:,2]-T[:,0];h=np.cross(d,e2);a=(e1*h).sum(1);ok=np.abs(a)>1e-9;f=np.where(ok,1/np.where(ok,a,1),0);s=o-T[:,0];u=f*(s*h).sum(1);q=np.cross(s,e1);v=f*(q@d);t=f*(e2*q).sum(1)
    m=ok&(u>=-1e-4)&(v>=-1e-4)&(u+v<=1+1e-4)&(t>0); return (t[m].max() if far else t[m].min()) if m.any() else np.nan
def fill(a):                       # smooth a closed ring with holes
    n=len(a);x=np.arange(n);ok=~np.isnan(a);return np.interp(x,np.concatenate([x[ok]-n,x[ok],x[ok]+n]),np.tile(a[ok],3))
def smooth(a,k,n=1,wrap=True):
    for _ in range(n):
        p=np.pad(a,[(k,k)]+[(0,0)]*(a.ndim-1),mode='wrap' if wrap else 'edge'); a=sum(p[i:i+len(a)] for i in range(2*k+1))/(2*k+1)
    return a
def torso(g): return g['F'][(g['W'][:,[I(x) for x in('hips','spine','chest','neck','clavL','clavR','thighL','thighR')]].sum(1)[g['F']]>.5).all(1)]
LOOPS=[(-.30,.03,.20,.62,0),(.0,-.03,.18,.58,1.7),(.24,-.10,.15,.42,3.9)]      # height, slack, thickness, width and turn of each time round the neck
def scarf(P,cloth,seed=1,loops=LOOPS,ends=((.35,.12,3.1,.38,.10),),drop=.42,puff=.16,crease=1,slack=.55):   # ends: place, sway, length, half width and how much it widens; drop: how low it hangs in front; crease: how rumpled
    T=tris([dict(V=cloth['V'],F=torso(cloth)),dict(V=P,F=NECK)]); n=joint(P,'neck'); hd=joint(P,'head'); r=np.random.RandomState(seed); out=[]
    N=72;K=20;th=np.linspace(0,2*np.pi,N,endpoint=False)
    for loop,(up,pad,w,h,ph) in enumerate(loops):
        c=n+[0,.15+up,.0]; tilt=np.array([0,-.55,0])
        dirs=np.stack([np.sin(th),0*th,np.cos(th)],1); y=-drop*np.cos(th)+.14*np.sin(th+ph)
        rad=np.array([np.nanmax([cast(c+[0,yy+dy,0],d,T) for dy in(-.25,0,.25)]+[.55]) for d,yy in zip(dirs,y)]); rad=smooth(np.clip(fill(rad),slack,.98 if drop<.5 else 1.7),4,3)+pad+w*.55
        V=[];uv=[]
        fold=[(r.uniform(0,6.3),k,r.uniform(.05,.12)) for k in(3,5,8,11)]
        for i in range(N):
            for j in range(K+1):
                b=2*np.pi*j/K; s=1+sum(a*np.sin(k*b+p0+th[i]*(1+k%3)) for p0,k,a in fold)+.10*np.sin(th[i]*3+ph)+.07*np.sin(th[i]*7+ph*2+b)
                lean=.45*np.cos(th[i]); s=1+(s-1)*crease; rr=np.cos(b)*w*.55*s+(crease-1)*.012*np.sin(9*b+3*np.sin(th[i]*2+ph)+th[i]*2); yy=np.sin(b)*h*.55*s
                V.append(c+dirs[i]*(rad[i]+rr-yy*.25)+[0,y[i]+yy,0]); uv.append([i/N*16+j/K*2,j/K*4])
        F=quads(N,K+1); V=np.array(V); uv=np.array(uv)
        # close the ring with its own uv column
        out.append(geo(V,F,uv,wt(len(V),{'neck':.3,'chest':.7})))
    # the hanging ends
    for x_,sway,long,half,widen in ends:
        L=34;Wn=9;V=[];uv=[]; sg=np.sign(x_)
        for i in range(L):
            s=i/(L-1); y=n[1]-.35-max(0,drop-.42)*1.0-s*long; x0=x_+sg*sway*np.sin(s*5)
            z=[cast(np.array([x0+dx,y,0]),np.array([0,0,1.]),T) for dx in(-.3,0,.3)]; z=np.nanmax(z+[.6]); 
            for j in range(Wn):
                t=j/(Wn-1)*2-1; hw=half+widen*s; V.append([x0+t*hw,y,z+.10+puff*(1-s)*(1-t*t)+.035*np.sin(t*7+s*4)]); uv.append([t*1.2*half/.38,s*9*long/3.1])
        V=np.array(V); V[:,2]=smooth(V[:,2].reshape(L,Wn),2,2,False).reshape(-1); f=quads(L,Wn,False)
        back=V-[0,0,.07]; out.append(geo(np.concatenate([V,back]),np.concatenate([f,f[:,::-1]+len(V)]),uv+uv,wt(2*len(V),{'chest':.8,'spine':.2})))
    return join(*out)
def near(cloth,V):                 # borrow the bone weights of the closest point of the clothes
    C=cloth['V']; return np.array([cloth['W'][np.argmin(((C-v)**2).sum(1))] for v in V])
def grow(a,k):
    p=np.pad(a,k,mode='edge') if a.ndim==1 else np.pad(a,((k,k),(k,k)),mode='edge'); s=[p[i:i+a.shape[0]] if a.ndim==1 else p[i:i+a.shape[0],j:j+a.shape[1]] for i in range(2*k+1) for j in (range(2*k+1) if a.ndim>1 else [0])]; return np.max(s,0)
def apron(cloth,P):
    T=tris([dict(V=cloth['V'],F=torso(cloth))]); hip=joint(P,'hips'); ch=joint(P,'chest'); top=ch[1]+1.75; waist=hip[1]+1.45; bot=hip[1]-3.0; c=np.array([0,0,hip[2]]); out=[]
    def panel(y0,y1,ang,nx,ny,pad,flare=0):
        ys=np.linspace(y0,y1,ny); R=np.zeros((ny,nx)); A=np.zeros((ny,nx))
        for i,y in enumerate(ys):
            A[i]=np.linspace(-ang(i/(ny-1)),ang(i/(ny-1)),nx); R[i]=[cast(c+[0,y,0],np.array([np.sin(t),0,np.cos(t)]),T) for t in A[i]]
        for i in range(ny): R[i]=np.where(np.isnan(R[i]),R[i-1] if i else 1.4,R[i])
        R=grow(R,2); 
        for _ in range(3): R=smooth(smooth(R,1,1,False).T,1,1,False).T
        R+=pad+flare*np.linspace(0,1,ny)[:,None]*(1+.6*np.sin(A*9)); V=np.stack([np.sin(A)*R,np.repeat(ys[:,None],nx,1),c[2]+np.cos(A)*R],-1).reshape(-1,3); f=quads(ny,nx,False); g0=f[len(f)//2+nx//2]; W=near(cloth,V).reshape(ny,nx,-1)
        for _ in range(10):
            W=np.pad(W,((1,1),(1,1),(0,0)),mode='edge'); W=(W[1:-1,1:-1]*2+W[:-2,1:-1]+W[2:,1:-1]+W[1:-1,:-2]+W[1:-1,2:])/6
        W=W.reshape(ny*nx,-1); uv=np.stack([V[:,0]*1.6,V[:,1]*1.6],1)
        out.append(geo(V,f[:,::-1] if np.dot(np.cross(V[g0[2]]-V[g0[0]],V[g0[3]]-V[g0[1]]),V[g0[0]]-c)<0 else f,uv,W)); return V.reshape(ny,nx,3)
    bib=panel(top,waist-.05,lambda s:.62+.1*s,15,18,.09); panel(waist,bot,lambda s:1.35-.12*s*s,33,26,.10,.10)
    n=48;a=np.linspace(0,2*np.pi,n,endpoint=False);R=fill(np.array([cast(c+[0,waist,0],np.array([np.sin(t),0,np.cos(t)]),T) for t in a])); R=smooth(np.maximum(np.maximum(R,np.roll(R,1)),np.roll(R,-1)),2,2)+.15
    ring=np.stack([np.sin(a)*R,0*a+waist,c[2]+np.cos(a)*R],1); out.append(tube(ring,.035,8,True,near(cloth,ring),flat=.7,up=np.array([0,1.,0])))
    nk=joint(P,'neck')                                              # strap round the neck
    for s in(0,-1):
        q=bib[0,s]; sg=np.sign(q[0]); e=np.array([sg*.62,nk[1]-.18,0]); x=np.linspace(q[0]*.93,e[0],26); y=np.linspace(q[1]-.05,e[1],26)
        z=np.array([np.nanmax([cast(np.array([a+o,b,c[2]]),np.array([0,0,1.]),T) for o in(-.09,0,.09)]+[0]) for a,b in zip(x,y)]); z[z<.05]=np.nan; z=np.interp(np.arange(26),np.where(~np.isnan(z))[0],z[~np.isnan(z)])
        z=smooth(grow(z,2),2,2,False)+c[2]+.07; p=np.stack([x,y,z],1)
        out.append(tube(p,.022,8,False,near(cloth,np.array(p)),flat=3.5,up=np.array([0,0,1.])))
    return join(*out)
def tube(path,rad,k=8,closed=False,W=None,flat=1,up=None):
    path=np.asarray(path,float);n=len(path);t=np.roll(path,-1,0)-np.roll(path,1,0)
    if not closed:t[0]=path[1]-path[0];t[-1]=path[-1]-path[-2]
    t/=np.linalg.norm(t,axis=1,keepdims=True); u=np.tile(np.array([0,0,1.]) if up is None else up,(n,1)) if np.ndim(up)<2 else up
    a=np.cross(t,u);a/=np.maximum(np.linalg.norm(a,axis=1,keepdims=True),1e-6);b=np.cross(a,t);V=[];uv=[];rad=np.broadcast_to(rad,(n,))
    for i in range(n):
        for j in range(k+1): g=2*np.pi*j/k;V.append(path[i]+rad[i]*(np.cos(g)*a[i]*flat+np.sin(g)*b[i]));uv.append([i/n*12,j/k])
    return geo(V,quads(n,k+1,closed)[:,::-1],uv,np.repeat(W,k+1,0) if len(W)==n else np.tile(W,(n*(k+1),1)))
def glasses(P):
    e=[joint(P,'eyeL'),joint(P,'eyeR')]; H=wt(1,{'head':1})[0]; out=[]; T=P[BA['faceVerts'].reshape(-1,4)][:,[0,1,2]]; cz=max(e[0][2],e[1][2])+.30
    for s,c in zip((1,-1),e):
        th=np.linspace(0,2*np.pi,28,endpoint=False); sg=lambda x:np.sign(x)*np.abs(x)**.8
        p=np.stack([c[0]+s*.02+.235*sg(np.cos(th)),c[1]-.03+.185*sg(np.sin(th)),cz-.10*((np.cos(th)*s>0)*np.abs(np.cos(th)))],1); out.append(tube(p,.018,6,True,H[None]))
        hx=c[0]+s*.255; ear=np.array([s*.80,c[1]+.02,c[2]-.95]); hinge=np.array([hx,c[1]+.05,cz-.11]); mid=np.array([s*.76,c[1]+.06,c[2]-.2])
        out.append(tube([hinge,hinge*.6+mid*.4+[s*.05,0,0],mid,ear,ear+[-s*.03,-.18,-.12]],.014,5,False,H[None],up=np.array([0,1.,0])))
    a,b=e; out.append(tube([[a[0]-.215,a[1],cz],[0,a[1]+.045,cz+.05],[b[0]+.215,b[1],cz]],.015,6,False,H[None],up=np.array([0,1.,0])))
    return join(*out)
def bag(P,cloth,side=1,size=(1.5,1.15,.42),drop=0):
    T=tris([dict(V=cloth['V'],F=torso(cloth))]); hip=joint(P,'hips'); ch=joint(P,'chest'); sh=joint(P,'arm'+('R' if side>0 else 'L')); c=(hip+ch)/2; c[0]=0; c[2]=cloth['V'][torso(cloth)][:,2].mean()
    A=np.array([-side*.85,sh[1]+.3,c[2]]); B=np.array([side*1.75,hip[1]-.35-drop,c[2]]); d=(B-A)/np.linalg.norm(B-A); fw=np.array([0,0,1.]); N=60; m=(A+B)/2; m[2]=c[2]
    pr=np.cross(d,fw)*.17; out=[]; U=np.linspace(.02,.98,30); base=A[None]+(B-A)[None]*U[:,None]
    def side_(sg):                    # lay the strap on the front or the back of the clothes
        z=np.array([np.nanmax([cast(p+o,fw*sg,T) for o in(-pr,0*pr,pr)]+[-9]) for p in base]); z[z<0]=np.nan; ok=np.where(~np.isnan(z))[0]
        z=smooth(grow(z[ok[0]:ok[-1]+1],1),2,2,False); q=base[ok[0]:ok[-1]+1].copy(); q[:,2]+=sg*(z+.07); return q
    f,k=side_(1),side_(-1); e0=(f[0]+k[0])/2; up1=cast(np.array([e0[0],sh[1]-1.2,e0[2]]),np.array([0,1.,0]),T); top=np.array([e0[0],sh[1]-1.2+(up1 if up1==up1 else 1.5)+.07,e0[2]])
    hipx=cast(np.array([0,hip[1]-.2,c[2]]),np.array([side*1.,0,0]),T); end=np.array([side*(hipx+.09),min(f[-1][1],k[-1][1])-.15,c[2]])
    pts=np.concatenate([[top],f,[end],k[::-1]]); L=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(np.vstack([pts,pts[:1]]),axis=0),axis=1))]); t=np.linspace(0,L[-1],N,endpoint=False); pts=np.stack([np.interp(t,L,np.append(pts[:,j],pts[0,j])) for j in range(3)],1); pts=smooth(pts,1,1)
    ce=pts.mean(0); y=pts[:,1]; W=np.zeros((N,NB)); w_=np.clip((y-hip[1])/(ch[1]-hip[1]),0,1); W[:,I('chest')]=w_; W[:,I('hips')]=1-w_
    tn=np.roll(pts,-1,0)-np.roll(pts,1,0); tn/=np.linalg.norm(tn,axis=1,keepdims=True); pl=np.cross(d,fw); up=np.cross(tn,pl); up*=np.sign((up*(pts-ce)).sum(1))[:,None]
    out.append(tube(pts,.035,8,True,W,flat=5,up=up))
    # soft satchel at the hip
    w,h,t=size; x0=side*(np.nanmax([cast(np.array([0,hip[1]+yy,c[2]]),np.array([side*1.,0,0]),T) for yy in(-1,-.5,0,.4)]))+side*(t*.5+.06); cc=np.array([x0,hip[1]-.75-drop,c[2]+.1]); V=[];uv=[];n1,n2=40,17
    for i in range(n1):
        a=2*np.pi*i/n1; p=6
        for j in range(n2):
            v=j/(n2-1)*2-1; e=(1-abs(v)**7)**(1/7) if abs(v)<1 else 0; cs,sn=np.cos(a),np.sin(a); q=(abs(cs)**p+abs(sn)**p)**(-1/p)
            bulge=1+.25*(1-v)*.5; V.append(cc+[sn*q*t*.5*e*bulge*(1 if sn*side>0 else .8),v*h*.5,cs*q*w*.5*(.25+.75*e)]); uv.append([i/n1*8,j/n2*3])
    out.append(geo(V,quads(n1,n2),uv,wt(len(V),{'hips':.8,'thigh'+('L' if side>0 else 'R'):.2})))
    # flap
    V=[];uv=[]
    for i in range(17):
        for j in range(9):
            u=i/16*2-1; v=j/8; V.append(cc+[side*(t*.5*1.12+.035)*(1 if v>.12 else v/.12),h*.5+.03-(v-.12)*h*.72*(1-.10*abs(u)**4) if v>.12 else h*.5+.03,u*w*.5]); uv.append([u*2,v*2])
    f=quads(17,9,False); out.append(geo(V+V,np.concatenate([f,f[:,::-1]+len(V)]),uv+uv,wt(2*len(V),{'hips':.8,'thigh'+('L' if side>0 else 'R'):.2})))
    return join(*out)
def cap(P,hair,brim=.75):
    F=BA['faceVerts'].reshape(-1,4); hm=(VW[:,I('head')]>.5)[F].all(1); T=tris([dict(V=P,F=F[hm])]+([hair] if hair else [])); e=(joint(P,'eyeL')+joint(P,'eyeR'))/2; b=np.array([0,e[1]+.42,joint(P,'head')[2]*.5+(e[2]-.95)*.5]); N=48;K=14;V=[];uv=[];R=np.zeros((K,N))
    for j in range(K):
        el=np.pi/2*j/(K-1)
        R[j]=fill(np.array([cast(b,np.array([np.sin(a)*np.cos(el),np.sin(el),np.cos(a)*np.cos(el)]),T) for a in np.linspace(0,2*np.pi,N,endpoint=False)]))
    R=np.minimum(R,1.6); R=np.max([np.roll(R,i,1) for i in(-2,-1,0,1,2)],0); R=np.maximum(R,np.roll(np.vstack([R[1:],R[-1:]]),0,0)*.99); R=smooth(R.T,2,2).T; R=smooth(R,1,1,False); R[-1]=R[-1].mean(); R=(R+.05)*np.linspace(1,.93,K)[:,None]
    for i in range(N):
        a=2*np.pi*i/N
        for j in range(K): el=np.pi/2*j/(K-1); r=R[j,i]; V.append(b+[np.sin(a)*np.cos(el)*r,np.sin(el)*r*(1.04)-(.0),np.cos(a)*np.cos(el)*r]); uv.append([i/N*8,j/K*3])
    H={'head':1}; out=[geo(V,quads(N,K),uv,wt(len(V),H))]; ring=np.array(V).reshape(N,K,3)[:,0]
    out.append(tube(ring,.05,6,True,wt(1,H),flat=.5,up=np.array([0,1.,0])))
    V=[];uv=[];n=25
    for lay in(0,1):
        for i in range(n):
            a=(i/(n-1)*2-1)*.95; q=np.array([np.interp(a,np.linspace(-np.pi,np.pi,N,endpoint=False),np.roll(ring[:,k],N//2)) for k in range(3)]); L=brim*np.cos(a/.95*np.pi/2)**.6
            for j in range(7): s=j/6; V.append(q+np.array([np.sin(a)*.35,-.18*s-.10*s*s-.25*(a/.95)**2*s,1])*[L*s,1,L*s]+[0,-.03*lay,0]); uv.append([i/8,s])
    f=quads(n,7,False); out.append(geo(V,np.concatenate([f,f[:,::-1]+n*7]),uv,wt(len(V),H)))
    return join(*out)
F0=BA['faceVerts'].reshape(-1,4).astype(int); NECK=F0[(VW[:,I('neck')]>.5)[F0].all(1)]
def facial(P,kind='beard',n=3000,length=.10,seed=3):
    # each hair is one thin sliver of a triangle; it lies along the cheek and points down
    r=np.random.RandomState(seed); m=mouthpos(P); e=(joint(P,'eyeL')+joint(P,'eyeR'))/2; h=(VW[:,[I('head'),I('jaw')]].sum(1)>.6)[F0].all(1); F=F0[h]; C=P[F].mean(1); N=normals(P,F0); nf=N[F].mean(1); nf/=np.linalg.norm(nf,axis=1,keepdims=True)
    y=C[:,1]-m[1]; ax=np.abs(C[:,0]); z=C[:,2]; d=e[1]-m[1]
    face=(z>e[2]-1.15)&(nf[:,2]>-.45)
    side=np.clip((ax-.25)/.45,0,1); top=-.02+side*.42*d*1.2; lips=(ax<.30)&(np.abs(y+.02)<.115); must=(ax<.36)&(y>.09)&(y<.24)&(z>m[2]-.35)
    w=(face&(y<top)&(y>-.85)&~lips)*1.0
    w*=np.clip((top-y)/.12,.1,1)
    if kind=='moustache': w=0*w
    w=np.maximum(w,must*1.2*(np.abs(y-.16)<.075)); q=P[F]; ar=np.linalg.norm(np.cross(q[:,2]-q[:,0],q[:,3]-q[:,1]),axis=1); inner=nf[:,2]*0+1; p=w*ar; p[(ax<.33)&(z<m[2]-.22)]=0; p/=p.sum()
    k=r.choice(len(F),n,p=p); u,v=r.rand(n,1),r.rand(n,1); Q=q[k]; O=(Q[:,0]*(1-u)+Q[:,1]*u)*(1-v)+(Q[:,3]*(1-u)+Q[:,2]*u)*v; nn=nf[k]
    dn=np.array([0,-1,.12])+r.randn(n,3)*.28; dn[:,0]+=np.sign(O[:,0])*.15*(y[k]>.05); dn-=nn*(dn*nn).sum(1,keepdims=True)*.75; dn/=np.linalg.norm(dn,axis=1,keepdims=True); L=length*r.uniform(.6,1.25,(n,1)); sd=np.cross(dn,nn); sd/=np.maximum(np.linalg.norm(sd,axis=1,keepdims=True),1e-6)
    V=np.stack([O-sd*.0045,O+sd*.0045,O+dn*L+nn*L*.38],1).reshape(-1,3); T=np.arange(3*n).reshape(-1,3); FF=np.concatenate([T,T[:,2:]],1); W=np.repeat(VW[F[k]].mean(1),3,0); W/=W.sum(1,keepdims=True)
    return dict(V=V,F=FF,U=FF,uv=np.tile([[0,0],[1,0],[.5,1.]],(n,1)),W=W,N=np.repeat(nn,3,0)), (F,w)
def mouthpos(P):
    b=MB['oris05']; a=P[BM['joints'][b['head']]].mean(0); c=P[BM['joints'][MB['oris01']['head']]].mean(0); t=MB['oris05'].get('tail'); 
    p=[P[BM['joints'][MB[x]['tail']]].mean(0) for x in('oris01','oris05')] if t else [a,c]; return np.mean(p,0)*[0,1,1]
