"""Carved stone slab with a grid of Roman capitals (ep03, Sator square) -> web-sator/geo/slab.json + slab.bin (meshes) + slab.tex.bin (fine relief, 4096 px)
Letters are chisel strokes: every stroke is a V-cut whose depth follows its width, so they catch the light like real carving.
python -X utf8 geo_slab.py [--look]      (--look = only a quick shaded picture into tmp/slab-look.png)"""
import numpy as np, json, os, math, sys, time
os.environ.setdefault("NUMBA_NUM_THREADS","3")
from numba import njit, prange
from skimage.measure import marching_cubes
from scipy.ndimage import gaussian_filter
from geo import vn, smax
H=os.path.dirname(os.path.abspath(__file__)); G=H+"/web-sator/geo"
ROWS=["ROTAS","OPERA","TENET","AREPO","SATOR"]; PITCH=.365; CAP=.274; ZF=.165; TH=.34; SPAN=1.1; DEEP=.040
def check():
    """the square must read the same in all four directions"""
    c=["".join(r[i] for r in ROWS) for i in range(5)]
    assert c==ROWS and [r[::-1] for r in ROWS[::-1]]==ROWS and [x[::-1] for x in c[::-1]]==ROWS, "square is wrong"
check()
# --- letters: strokes in a box of height 1 (x0,y0,half width, x1,y1,half width)
K,N_=.088,.058
def spl(P,n=10):
    P=np.array(P,float); P=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]); o=[]
    for i in range(1,len(P)-2):
        for t in np.linspace(0,1,n,endpoint=False): o.append(.5*(2*P[i]+(P[i+1]-P[i-1])*t+(2*P[i-1]-5*P[i]+4*P[i+1]-P[i+2])*t*t+(3*P[i]-P[i-1]-3*P[i+1]+P[i+2])*t**3))
    return np.array(o+[P[-2]])
def path(P): return [(P[i][0],P[i][1],P[i][2],P[i+1][0],P[i+1][1],P[i+1][2]) for i in range(len(P)-1)]
def ell(cx,cy,rx,ry,a0,a1,n=26,k=K,t=N_): return path([(cx+rx*math.cos(a),cy+ry*math.sin(a),t+(k-t)*abs(math.cos(a))**1.5) for a in np.radians(np.linspace(a0,a1,n))])
def foot(x,y,l=.12,r=.12,d=0.): return [(x-l,y-d,.016,x,y,.040),(x,y,.040,x+r,y+d,.016)]
def tip(x,y,dx,dy): return [(x,y,.050,x+dx,y+dy,.018)]
L={
 "R":[(-.27,-.47,K,-.27,.45,K)]+[(-.27,.445,N_,-.05,.445,N_)]+ell(-.05,.225,.265,.222,90,-90)+[(-.27,.0,N_*.9,-.05,.003,N_*.9)]+path(spl([(-.03,.0,.062),(.13,-.20,.082),(.27,-.40,.086),(.42,-.485,.036)],6))+foot(-.27,-.48)+tip(-.27,.455,-.13,.02),
 "O":ell(0,0,.395,.44,0,360,60,.094,.058),
 "T":[(-.34,.435,.056,.34,.435,.056),(0,.44,K,0,-.47,K)]+tip(-.34,.43,-.035,-.13)+tip(.34,.43,.035,-.13)+tip(-.34,.44,-.03,.05)+tip(.34,.44,.03,.05)+foot(0,-.48),
 "A":[(-.335,-.47,.054,.0,.47,.060),(.0,.47,.075,.335,-.47,K),(-.21,-.13,.046,.20,-.13,.046)]+foot(-.335,-.48,.10,.10)+foot(.335,-.48,.12,.12),
 "S":path(spl([(.245,.315,.036),(.155,.425,.046),(.00,.452,.056),(-.165,.390,.070),(-.215,.245,.080),(-.125,.105,.088),(.06,.005,.090),(.215,-.115,.088),(.245,-.275,.080),(.13,-.420,.066),(-.04,-.450,.054),(-.19,-.390,.044),(-.275,-.27,.036)],7))+tip(.245,.32,.025,.12)+tip(-.275,-.275,-.025,-.13),
 "P":[(-.24,-.47,K,-.24,.45,K)]+[(-.24,.445,N_,-.03,.445,N_)]+ell(-.03,.205,.285,.242,90,-90)+[(-.24,-.037,N_*.9,-.03,-.037,N_*.9)]+foot(-.24,-.48)+tip(-.24,.455,-.13,.02),
 "E":[(-.22,-.45,K,-.22,.45,K),(-.22,.435,.054,.22,.435,.054),(-.22,.01,.050,.15,.01,.050),(-.22,-.435,.054,.25,-.435,.054)]+tip(.22,.43,.03,-.12)+tip(.15,.01,.0,.08)+tip(.15,.01,.0,-.08)+tip(.25,-.43,.045,.13)+tip(-.22,.455,-.13,.02)+tip(-.22,-.455,-.13,-.02),
 "N":[(-.31,-.47,.056,-.31,.45,.056),(-.31,.45,.080,.31,-.45,K),(.31,-.45,.056,.31,.47,.056)]+foot(-.31,-.48,.10,.10)+foot(.31,.48,.10,.10)+tip(-.31,.455,-.12,.02)}
NAMES="ROTASPEN"; MX=max(len(v) for v in L.values()); SEG=np.zeros((len(NAMES),MX,6)); CNT=np.array([len(L[c]) for c in NAMES])
for i,c in enumerate(NAMES): SEG[i,:CNT[i]]=np.array(L[c])
GRID=np.array([[NAMES.index(c) for c in r] for r in ROWS]); rg=np.random.default_rng(42); JIT=np.stack([rg.normal(0,.0045,(5,5)),rg.normal(0,.0045,(5,5)),rg.normal(0,.016,(5,5)),1+rg.normal(0,.018,(5,5))],-1)
SCR=np.array([[a,b,a+l*math.cos(q),b+l*math.sin(q),w,d] for a,b,q,l,w,d in zip(rg.uniform(-1,.9,26),rg.uniform(-1,1,26),rg.uniform(-.9,.9,26)+math.pi*rg.integers(0,2,26)*.5,rg.uniform(.08,.55,26),rg.uniform(.0016,.0034,26),rg.uniform(.0012,.0042,26))])
CRK=np.array(spl([(-.995,.385,1),(-.80,.352,1),(-.62,.372,1),(-.45,.350,.8),(-.31,.362,.5),(-.20,.356,.0)],12))
@njit(cache=True)
def h2(i,j,k):
    n=(i*374761393+j*668265263+k*2147483647)&0xffffffff; n=((n^(n>>13))*1274126177)&0xffffffff; n=((n^(n>>16))*2246822519)&0xffffffff; return ((n^(n>>13))&0xffffff)/16777215.
@njit(cache=True)
def gn(x,y,k):
    """gradient noise, about -1..1, no grid pattern"""
    i=math.floor(x);j=math.floor(y);a=x-i;b=y-j;i=int(i);j=int(j); u=a*a*a*(a*(a*6-15)+10);v=b*b*b*(b*(b*6-15)+10); r=0.
    for p in range(2):
        for q in range(2): g=6.2831853*h2(i+p,j+q,k); r+=(math.cos(g)*(a-p)+math.sin(g)*(b-q))*(u if p else 1-u)*(v if q else 1-v)
    return r*1.55
@njit(cache=True)
def rot(x,y,a): c=math.cos(a);s=math.sin(a); return x*c-y*s,x*s+y*c
@njit(cache=True)
def pits(x,y,f,k,dens,sq):
    """round, uneven holes of many sizes: returns depth 0..1"""
    x,y=rot(x,y,k*1.7); x+=gn(x*f*1.6,y*f*1.6,k)*.22/f; y+=gn(x*f*1.6+7,y*f*1.6,k+1)*.22/f; X=x*f;Y=y*f;i0=int(math.floor(X));j0=int(math.floor(Y)); o=0.
    for i in range(i0-1,i0+2):
        for j in range(j0-1,j0+2):
            if h2(i,j,k)>dens: continue
            r=.12+.40*h2(i,j,k+3)**sq; dx=X-i-.2-.6*h2(i,j,k+1);dy=Y-j-.2-.6*h2(i,j,k+2); e=1-(dx*dx+dy*dy)/(r*r)
            if e>0: o=max(o,r*2.*min(1.,e*1.5)**.7)
    return o
@njit(cache=True)
def seg(px,py,s):
    ax,ay,w0,bx,by,w1=s; dx=bx-ax;dy=by-ay; t=((px-ax)*dx+(py-ay)*dy)/max(1e-9,dx*dx+dy*dy); t=min(1.,max(0.,t)); return math.sqrt((px-ax-t*dx)**2+(py-ay-t*dy)**2)-(w0+t*(w1-w0))
@njit(cache=True)
def letter(k,x,y,SEG,CNT):
    d=9.
    for i in range(CNT[k]): d=min(d,seg(x,y,SEG[k,i]))
    return d
@njit(cache=True)
def ldist(x,y,SEG,CNT,GRID,JIT):
    """signed distance to the letter of this cell (negative inside), in slab units"""
    c=int(math.floor(x/.365+2.5)); r=int(math.floor(2.5-y/.365))
    if c<0 or c>4 or r<0 or r>4: return .2
    j=JIT[r,c]; u=x-(c-2)*.365-j[0]; v=y-(2-r)*.365-j[1]; a=math.cos(j[2]);b=math.sin(j[2]); s=.274*j[3]
    # hand-cut: the outline is never quite straight
    wx=gn(x*17.,y*17.,3)*.0026+gn(x*55.,y*55.,8)*.0012; wy=gn(x*17.+9.,y*17.,5)*.0026+gn(x*55.+4.,y*55.,2)*.0012
    u+=wx;v+=wy
    return letter(GRID[r,c],(u*a+v*b)/s,(-u*b+v*a)/s,SEG,CNT)*s
@njit(cache=True)
def relief(x,y,SEG,CNT,GRID,JIT,SCR,CRK,fine):
    """height of the front face over its mean plane, and the letter distance"""
    d=ldist(x,y,SEG,CNT,GRID,JIT)
    h=gn(x*.9+4.,y*.9,2)*.013+gn(x*2.7,y*2.7+3.,6)*.0055                                                      # the face was dressed by hand
    q=.90*x+.43*y+.020*gn(x*3.,y*3.,1); f=q*15.-math.floor(q*15.); m=gn(x*1.9+2.,y*1.9,9)*.5+.5; h+=(f*(1-f)*4-.6)*.0021*max(0.,m-.22)      # flat chisel, broad parallel strokes
    u,v=rot(x,y,.6); h+=gn(u*9.,v*9.,4)*.0021; u,v=rot(x,y,1.3); h+=gn(u*23.,v*23.,5)*.0013; u,v=rot(x,y,2.2); h+=gn(u*55.,v*55.,7)*.00085
    big=.5+.5*gn(x*1.4+8.,y*1.4,12); pw=min(1.,max(.12,(d+.004)/.012)); h-=pw*(.0125*pits(x,y,7.,21,.20+.30*big,2.6)+.0060*pits(x,y,17.,31,.22+.25*big,1.8))+.0028*pits(x,y,43.,41,.30,1.2)*max(pw,.5)
    if fine: u,v=rot(x,y,.9); h+=gn(u*120.,v*120.,2)*.00055; u,v=rot(x,y,1.9); h+=gn(u*260.,v*260.,3)*.00034+gn(v*560.,u*560.,4)*.00016
    for i in range(len(SCR)):
        s=SCR[i]; dx=s[2]-s[0];dy=s[3]-s[1]; t=((x-s[0])*dx+(y-s[1])*dy)/(dx*dx+dy*dy)
        if 0<t<1:
            e=abs((x-s[0])*dy-(y-s[1])*dx)/math.sqrt(dx*dx+dy*dy)
            if e<s[4]*2.5: h-=s[5]*math.exp(-(e/s[4])**2)*math.sin(math.pi*t)**.5
    e=9.;g=0.
    for i in range(len(CRK)-1):       # one old crack from the left edge, it runs between the letters
        ax,ay,k0=CRK[i];bx,by,k1=CRK[i+1]; dx=bx-ax;dy=by-ay; t=min(1.,max(0.,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy))); z=math.sqrt((x-ax-t*dx)**2+(y-ay-t*dy)**2)
        if z<e: e=z;g=k0+t*(k1-k0)
    if e<.05: e+=gn(x*38.,y*38.,1)*.0036+gn(x*110.,y*110.,1)*.0014; h-=.019*g*math.exp(-(max(0.,e)/.0042)**2)+.004*g*math.exp(-(max(0.,e)/.016)**2)
    # small spalls along the letter edges
    ch=gn(x*10.+7.,y*10.,2)*.6+gn(x*27.,y*27.+1.,2)*.5; dd=d-max(0.,ch-.16)*.017
    # V-cut with a slightly rounded lip and a worn bottom
    s=-dd; k=.0035; s=k*math.log(1.+math.exp(min(30.,(s+.0005)/k))); cut=1.75*s; cut=cut-.0
    cut=.040*(1.-math.exp(-cut/.040))*1.18 if cut<.2 else .046
    h-=min(cut,.043)*(1.-.09*gn(x*6.,y*6.,8))
    h-=.0035*math.exp(-(max(0.,d)/.010)**2)                                                                                        # lip worn down
    return h,d
@njit(parallel=True,cache=True)
def field(X,Y,SEG,CNT,GRID,JIT,SCR,CRK,fine):
    a=np.empty((len(Y),len(X)),np.float32); b=np.empty((len(Y),len(X)),np.float32)
    for j in prange(len(Y)):
        for i in range(len(X)): a[j,i],b[j,i]=relief(X[i],Y[j],SEG,CNT,GRID,JIT,SCR,CRK,fine)
    return a,b
@njit(cache=True)
def body(x,y,z,hf):
    """slab around its front face: rough sides, split corner, chips"""
    n1=vn(x*2.3+3.,y*2.3,z*2.3)-.5;n2=vn(x*8.,y*8.,z*8.+2.)-.5;n3=vn(x*23.,y*23.+5.,z*23.)-.5; e=n1*.050+n2*.026+n3*.010
    b=-9.
    for q in (x-1.0,-x-1.0,y-1.0,-y-1.0): b=smax(b,q+e,.045)
    c=(x+y)*.7071-1.268+(vn(x*5.,y*5.+1.,z*5.)-.5)*.10+n2*.05-z*.34; b=smax(b,c,.020)            # broken corner, top right
    c=(-x-y)*.7071-1.325+(vn(x*6.+8.,y*6.,z*6.)-.5)*.10+n2*.05+z*.22; b=smax(b,c,.020)
    c=(-x+y)*.7071-1.372+(vn(x*7.+2.,y*7.,z*7.)-.5)*.09+n2*.04-z*.25; b=smax(b,c,.018)
    ed=vn(x*4.7+1.,y*4.7,z*3.)*.6+vn(x*12.,y*12.,z*12.)*.4                                        # chips along the front edge
    m=max(max(abs(x),abs(y))-.985,-.2)+(z-.13)*.62; b=smax(b,m-.012+max(0.,ed-.50)*.34-.034,.018)
    b=smax(b,-z-.17+n1*.05+n2*.03,.04)
    return smax(b,z-hf,.012)
@njit(parallel=True,cache=True)
def grid3(X,Y,Z,HF):
    f=np.empty((len(X),len(Y),len(Z)),np.float32)
    for i in prange(len(X)):
        for j in range(len(Y)):
            for k in range(len(Z)): f[i,j,k]=body(X[i],Y[j],Z[k],.165+HF[j,i])
    return f
@njit(cache=True)
def column(x,y,z):
    """broken column that the slab wraps: recess in front, jagged top"""
    r=math.sqrt(x*x+z*z);a=math.atan2(x,z); n=(vn(x*3.,y*3.,z*3.)-.5)*.03+(vn(x*11.,y*11.,z*11.)-.5)*.014+(vn(x*31.,y*31.,z*31.)-.5)*.006
    top=1.17+.17*math.sin(a*1.0+.6)+(vn(x*2.6,3.,z*2.6)-.5)*.34+(vn(x*8.,y*4.,z*8.)-.5)*.15
    d=r-.990+n; d=smax(d,y-top+n*2.,.02); X=a*.83
    q=max(max(abs(X),abs(y))-.945,max((X+y)*.7071-1.20,max((-X-y)*.7071-1.265,(-X+y)*.7071-1.31)))      # room for the slab, a little smaller than the slab
    d=max(d,-max(q,.845-r)); return smax(d,-y-1.006,.02)
@njit(parallel=True,cache=True)
def gridc(X,Y,Z):
    f=np.empty((len(X),len(Y),len(Z)),np.float32)
    for i in prange(len(X)):
        for j in range(len(Y)):
            for k in range(len(Z)): f[i,j,k]=column(X[i],Y[j],Z[k])
    return f
@njit(parallel=True,cache=True)
def gridl(k,X,Y,Z,SEG,CNT):
    """one loose letter: outline as cut, pillow front"""
    f=np.empty((len(X),len(Y),len(Z)),np.float32)
    for i in prange(len(X)):
        for j in range(len(Y)):
            d=letter(k,X[i]/.274,Y[j]/.274,SEG,CNT)*.274-.0035
            for q in range(len(Z)): f[i,j,q]=smax(d+max(0.,Z[q]-.004)*.55,abs(Z[q])-.030,.014)+(vn(X[i]*30.+k*7,Y[j]*30.,Z[q]*30.)-.5)*.0026
    return f
def tomesh(f,o,h):
    v,t,_,_=marching_cubes(f,0.); g=np.stack(np.gradient(f,*h),-1); from scipy.ndimage import map_coordinates
    nr=np.stack([map_coordinates(g[...,q],v.T,order=1) for q in range(3)],1); nr/=np.maximum(1e-9,np.linalg.norm(nr,axis=1,keepdims=True))
    s=gaussian_filter(f,2.2); cv=np.clip(map_coordinates(s-f,v.T,order=1)/.004,-1,1)      # convex > 0
    v=v*np.array(h)+np.array(o); a,b,c=v[t[:,0]],v[t[:,1]],v[t[:,2]]
    if (np.cross(b-a,c-a)*nr[t[:,0]]).sum()<0: t=t[:,::-1]
    return v.astype(np.float32),nr.astype(np.float32),np.stack([np.ones(len(v)),cv],1).astype(np.float32),t.astype(np.uint32)
def look(px=1500,f="tmp/slab-look.png"):
    from PIL import Image
    X=np.linspace(-SPAN,SPAN,px); h,d=field(X,X,SEG,CNT,GRID,JIT,SCR,CRK,True); gy,gx=np.gradient(h,X[1]-X[0]); n=np.stack([-gx,-gy,np.ones_like(h)],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True)
    l=np.array([-.72,.45,.42]); l/=np.linalg.norm(l); s=np.clip((n*l).sum(-1),0,1)*.95+.10; a=np.stack([s*255*c for c in(.95,.62,.45)],-1); Image.fromarray(np.clip(a[::-1],0,255).astype(np.uint8)).save(f"{H}/{f}"); Image.fromarray(((d[::-1]<0)*255).astype(np.uint8)).resize((700,700)).save(f"{H}/tmp/slab-mask.png")
def main():
    os.makedirs(G,exist_ok=True); blob=[];meta={};off=0;T=time.time()
    def put(name,v,nr,ao,t,extra=None):
        nonlocal off
        a=np.concatenate([v,nr,ao],1).astype(np.float32); meta[name]=dict(v=off,nv=len(a),i=off+a.nbytes,ni=t.size,**(extra or {})); blob.append(a.tobytes()); blob.append(t.astype(np.uint32).tobytes()); off+=a.nbytes+t.size*4; print(name,len(v),t.size//3,f"{time.time()-T:.0f}s",flush=True)
    for name,hx in(("slab",.0052),("slabS",.0090)):
        X=np.arange(-1.09,1.09,hx); Z=np.arange(-.235,.235,.0060 if name=="slab" else .009); hf,_=field(X,X,SEG,CNT,GRID,JIT,SCR,CRK,False); f=grid3(X,X,Z,hf); put(name,*tomesh(f,(X[0],X[0],Z[0]),(hx,hx,Z[1]-Z[0]))); del f
    hx=.0125; X=np.arange(-1.06,1.06,hx);Y=np.arange(-1.05,1.62,hx); put("column",*tomesh(gridc(X,Y,X),(X[0],Y[0],X[0]),(hx,hx,hx)))
    for k,c in enumerate(NAMES): X=np.arange(-.17,.17,.0036);Z=np.arange(-.045,.045,.0036); put("L"+c,*tomesh(gridl(k,X,X,Z,SEG,CNT),(X[0],X[0],Z[0]),(.0036,)*3))
    meta.update(rows=ROWS,pitch=PITCH,cap=CAP,zf=ZF,span=SPAN); open(G+"/slab.bin","wb").write(b"".join(blob)); json.dump(meta,open(G+"/slab.json","w")); print(off/1e6,"MB")
    # fine relief: normal xy, height, occlusion (4096) | letter distance, dirt (2048)
    M=4096; X=(np.arange(M)+.5)/M*2*SPAN-SPAN; h,d=field(X,X,SEG,CNT,GRID,JIT,SCR,CRK,True); st=X[1]-X[0]; gy,gx=np.gradient(h,st); q=1/np.sqrt(gx*gx+gy*gy+1)
    oc=np.zeros_like(h)
    for r,w in((6,.35),(16,.35),(44,.30)): oc+=w*np.clip((gaussian_filter(h,r)-h)/(st*r*.85),0,1)
    ch=lambda a:np.clip(np.round(a*255),0,255).astype(np.uint8)
    a=np.stack([ch(-gx*q*.5+.5),ch(-gy*q*.5+.5),ch((h+.075)/.11),ch(1-oc)],-1); a.tofile(G+"/slab.n.bin")
    b=np.stack([ch((d[::2,::2]+.03)/.15),ch(np.clip((gaussian_filter(h,9)-h)[::2,::2]/.012,0,1))],-1); b.tofile(G+"/slab.d.bin"); print("relief",f"{time.time()-T:.0f}s")
if __name__=="__main__": look() if "--look" in sys.argv else main()
