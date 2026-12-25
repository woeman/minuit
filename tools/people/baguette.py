# The baguette Théo is never without, in its paper from the Boulangerie Martin: art/people/baguette.glb.  See README.md in this folder.
# It stands along y, the paper end at the bottom, with its middle at 0. Sizes are in metres, times ten while modelling (like everything here).
from build import *
from extras import geo,quads,join
r=np.random.RandomState(4); LEN=6.6; NA,NL=37,131
def noise(w,h,k):
    o=np.zeros((h,w))
    for s,a in k: o+=a*np.asarray(Image.fromarray(r.rand(max(2,h//s),max(2,w//s)).astype(np.float32)).resize((w,h),Image.BICUBIC))
    return o
# height and colour over the crust: x runs round it, y along it. Five slanted cuts on the top, each with a lifted, darker lip.
def crust(w,h):
    x=(np.arange(w)+.5)/w*2-1; y=(np.arange(h)+.5)/h; X_,Y=np.meshgrid(x,y); bump=noise(w,h,[(96,.5),(40,.3),(14,.2)]); H=.05*(bump-.5); open_=np.zeros((h,w)); lip=np.zeros((h,w))
    for i in range(6):
        c=.105+i*.158; a=X_/.36; s=(Y-c)-X_*.105; e=np.clip(1-a**2,0,1)**.6; d=s/(.030*e+1e-4); inside=np.clip(1.15-np.abs(d),0,1)*(np.abs(a)<1); open_=np.maximum(open_,np.clip(inside*3,0,1)); lip=np.maximum(lip,np.exp(-((d-1.25)/.32)**2)*e)
    H+=-.05*open_+.085*lip; tone=np.clip(.52+.55*(bump-.5)+.40*lip-.38*np.abs(X_)**2+.10*np.sin(Y*np.pi),0,1); tone=np.maximum(tone,1.0-np.minimum(Y,1-Y)*20); H*=np.clip(np.minimum(Y,1-Y)*25,0,1)
    A_,B_,C_=rgb('#e3b267'),rgb('#bd7a34'),rgb('#6f3a16'); t=np.clip(tone,0,1)[...,None]; col=np.where(t<.5,A_*(1-2*t)+B_*2*t,B_*(2-2*t)+C_*(2*t-1)); pale=rgb('#efcf94')*(.86+.22*noise(w,h,[(12,.6),(5,.4)]))[...,None]; col=col*(1-open_[...,None]*.85)+pale*open_[...,None]*.85
    fl=noise(w,h,[(60,.5),(9,.3),(3,.2)]); fl=np.clip((fl-.53)*5,0,1)*(1-open_)*.42*np.clip(np.minimum(Y,1-Y)*18-.6,0,1); col=col*(1-fl[...,None])+rgb('#f7ecd6')*fl[...,None]; col*=(.93+.14*r.rand(h,w))[...,None]; return H,np.clip(col,0,255)
def bread(H):
    h,w=H.shape; V=[];uv=[]
    for i in range(NL):
        s=i/(NL-1); y=(s-.5)*LEN; e=min(s,1-s)*LEN; R=.335*(1-np.clip(1-e/.62,0,1)**2.4)**.5+.004; bend=.07*np.sin(s*np.pi*1.1+.2)
        for j in range(NA): a=(j/(NA-1)*2-1)*np.pi; q=H[min(h-1,int((1-s)*h)),min(w-1,int(j/(NA-1)*w))]*min(1,R/.25)*(.25 if s<.55 else 1); k=R+q; V.append([np.sin(a)*k*1.04,y,np.cos(a)*k*(.90 if abs(a)<np.pi/2 else .74)+bend]); uv.append([j/(NA-1),s])
    return geo(V,np.concatenate([[[i*NA+j,i*NA+j+1,(i+1)*NA+j+1,(i+1)*NA+j]] for i in range(NL-1) for j in range(NA-1)]),uv,np.ones((len(V),1)))
def bump(H,k):
    gy,gx=np.gradient(H); n=np.stack([-gx*k,gy*k,np.ones_like(H)],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True); return Image.fromarray(((n*.5+.5)*255).astype(np.uint8))
def paper():
    n=(49,30); V=[];uv=[]; f=r.uniform(0,6.3,9)
    for i in range(n[1]):
        s=i/(n[1]-1); y=-LEN/2-.12+s*3.9
        for j in range(n[0]):
            a=(j/(n[0]-1)*2-1)*np.pi; c=.030*np.sin(a*3+f[0]+s*3)+.022*np.sin(a*7+f[1]-s*8)+.018*np.sin(a*2+s*19+f[2])+.014*np.sin(a*11+s*27); flat=np.clip(1-s*7,0,1); R=.41+c+.05*s*np.sin(a*5+f[3])**2; top=(.16*np.sin(a*9+f[4])+.10*np.sin(a*4+f[5]))*np.clip(s*6-5,0,1)
            V.append([np.sin(a)*R*(1+.25*flat),y+top,np.cos(a)*R*(1-.86*flat)+.07*np.sin((s*.58)*np.pi*1.1+.2)]); uv.append([j/(n[0]-1),s])
    F=np.array([[i*n[0]+j,i*n[0]+j+1,(i+1)*n[0]+j+1,(i+1)*n[0]+j] for i in range(n[1]-1) for j in range(n[0]-1)]); return geo(V,F,uv,np.ones((len(V),1)))
def print_():
    from PIL import ImageFont
    w,h=512,800; a=np.ones((h,w,1))*rgb('#f3ead7')*(.93+.10*noise(w,h,[(70,.6),(6,.4)]))[...,None]; im=Image.fromarray(np.clip(a,0,255).astype(np.uint8)); d=ImageDraw.Draw(im)
    try: F_=lambda s:ImageFont.truetype('DejaVuSerif-Bold.ttf',s)
    except Exception: F_=ImageFont.load_default
    try: F_(20)
    except Exception: F_=ImageFont.load_default
    for cx in(128,384):
        t=Image.new('L',(620,150),0); q=ImageDraw.Draw(t); q.text((310,45),'Boulangerie Martin',fill=230,font=F_(44),anchor='mm'); q.text((310,105),'PARIS  ·  DEPUIS 1921',fill=230,font=F_(24),anchor='mm'); q.line((60,75,560,75),fill=230,width=3); t=t.rotate(90,expand=True); im.paste(Image.new('RGB',t.size,'#7a2323'),(cx-75,90),t)
    for x in range(0,w,64): d.line((x,0,x,h),fill='#c9a08a',width=3)
    return im
G=GLB(); w,h=512,1024; H,col=crust(w,h); b=bread(np.asarray(Image.fromarray(H.astype(np.float32)).resize((NA*2,NL*2),Image.BICUBIC))); G.part(b,G.mat('crust',map=G.image(Image.fromarray(col.astype(np.uint8)),88),normal=G.image(bump(H,70),84),rough=.72),name='crust')
G.part(paper(),G.mat('paper',map=G.image(print_(),86),rough=.9,double=True),name='paper')
for m in G.j['meshes']: [m['primitives'][0]['attributes'].pop(k) for k in('JOINTS_0','WEIGHTS_0')]
G.j['nodes']=[dict(name=m['name'],mesh=i) for i,m in enumerate(G.j['meshes'])]; G.j['scenes'][0]['nodes']=[0,1]; G.write(sys.argv[1]+'/baguette.glb'); print('baguette',os.path.getsize(sys.argv[1]+'/baguette.glb')//1000,'kB')
