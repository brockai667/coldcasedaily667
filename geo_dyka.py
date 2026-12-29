"""Iron dagger from the tomb of Tutankhamun, its gold sheath, an iron meteorite, a cut slice of it and a clay tablet (ep06) -> web-dyka/geo/dagger.json + dagger.bin
Sizes from Carter's card 256.k (Griffith Institute): total 34.2 cm, haft with knob 13.0, blade 21.2 x 3.1 max, base of the haft 3.0, knob 3.6, sheath 22.3 x 3.5. One unit = 10 cm.
Dagger: y = 0 where the blade leaves the haft, knob up, tip at y = -2.12. Sheath: y = 0 at its mouth, tip at y = -2.23.
python -X utf8 geo_dyka.py"""
import numpy as np, json, os, math, time
os.environ.setdefault("NUMBA_NUM_THREADS","3")
from numba import njit, prange
from skimage.measure import marching_cubes
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.interpolate import PchipInterpolator
from geo import vn, smax
H=os.path.dirname(os.path.abspath(__file__)); G=H+"/web-dyka/geo"
rg=np.random.default_rng(6); st=lambda a,b,x: np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
@njit(cache=True)
def N(x,y,z,f,s): return vn(x*f+s,y*f+s*1.7,z*f-s)-.5
@njit(parallel=True,cache=True)
def NV(P,f,s):
    o=np.empty(len(P))
    for i in prange(len(P)): o[i]=N(P[i,0],P[i,1],P[i,2],f,s)
    return o
def nz(P,f,s): q=P.reshape(-1,3).astype(float); return NV(q,f,s).reshape(P.shape[:-1])
def grid(P,wrap=False,flip=False):
    """surface over a grid of points -> normals and triangles"""
    a=np.gradient(P,axis=0); b=np.gradient(P,axis=1)
    if wrap: b[:,0]=b[:,-1]=(P[:,1]-P[:,-2])/2
    n=np.cross(a,b); n/=np.maximum(1e-12,np.linalg.norm(n,axis=-1,keepdims=True)); n=-n if flip else n
    r,c=P.shape[:2]; i=np.arange(r*c).reshape(r,c); q=np.stack([i[:-1,:-1],i[1:,:-1],i[:-1,1:],i[:-1,1:],i[1:,:-1],i[1:,1:]],-1).reshape(-1,3); return n.reshape(-1,3),q[:,::-1] if flip else q
# --- blade
LB=2.12
def bw(s): t=np.clip((s-.56)/.44,0,1); return .155*(1-.24*s-.06*s*s)*np.maximum(0,1-t**2.3)**.9
def blade():
    nu,ns=151,700; q=np.linspace(0,1,ns); s=1-(1-q)**1.12; u=np.linspace(-1,1,nu); u=np.sign(u)*np.abs(u)**.92; S,Uu=np.meshgrid(s,u,indexing="ij"); A=np.abs(Uu); W=bw(S); Y=.055-(LB+.055)*S
    for y0,sd,am,w in((.31,1,.020,.0045),(.52,-1,.030,.006),(.685,1,.034,.005),(.43,-1,.012,.010),(.83,-1,.05,.005),(.20,-1,.014,.004)): W=W*(1-am*np.exp(-((S-y0)/w)**2)*(Uu*sd>0))       # small nicks in the edges
    W=W*(1-.16*st(-.047,-.018,Y))
    k=.05; f=1-(np.sqrt(A*A+k*k)-k)/(math.sqrt(1+k*k)-k); f9=1-(math.sqrt(.81+k*k)-k)/(math.sqrt(1+k*k)-k)
    pr=np.where(A<.90,.32+.68*(f-f9)/(1-f9),.32*(1-A)/.10); T=.0250*(1-.32*S)*np.minimum(1,W/.060)**.6; X=Uu*W; out=[]
    for sg in(1,-1):
        P=np.stack([X,Y,sg*T*pr],-1); B=np.stack([X*1.,Y*.62,np.full_like(X,sg*.7)],-1)
        P[...,2]+=sg*(nz(B,7.,3.)*.0052+nz(B,17.,5.)*.0021+nz(B,41.,8.)*.0006)*np.minimum(1,(1-A)/.15)*np.minimum(1,W/.05)         # hammered, not machined
        P[...,0]+=nz(np.stack([Y*0+3,Y*1.,X*0+sg*0],-1),3.,1.)*.006*st(0,.2,S)
        n,t=grid(P,flip=sg>0); ao=.28+.72*st(.02,-.16,Y)*1.; cv=np.exp(-((1-A)*W/.0035)**2)*1.-.0*A+.45*np.exp(-(A*W/.006)**2)
        out.append((P.reshape(-1,3),n,np.stack([ao,cv,Uu,S],-1).reshape(-1,4),t))
    v=np.concatenate([o[0] for o in out]);n=np.concatenate([o[1] for o in out]);k=np.concatenate([o[2] for o in out]);t=np.concatenate([out[0][3],out[1][3]+len(out[0][0])]); return v,fix(v,n,t)[0],k,fix(v,n,t)[1]
def fix(v,n,t):
    a,b,c=v[t[:,0]],v[t[:,1]],v[t[:,2]]; bad=(np.cross(b-a,c-a)*n[t[:,0]]).sum(1)<0; t=t.copy(); t[bad]=t[bad][:,::-1]; return n,t
# --- haft
HP=np.array([(-.052,.0),(-.052,.118),(-.049,.138),(-.032,.149),(.0,.151),(.06,.141),(.125,.126),(.235,.1075),(.36,.0995),(.52,.0965),(.68,.0985),(.80,.1045),(.89,.113),(.955,.1235),(.978,.136),(.992,.147),(1.006,.150),(1.018,.146),(1.022,.136),(1.022,.0)])
ZS=PchipInterpolator([-.06,.0,.125,.30,.60,.90,1.03],[.40,.43,.58,.76,.84,.89,.94])
BD=[.125,.235,.325,.425,.51,.605,.69,.785,.87,.955]                      # borders between Carter's bands i .. a (from below)
ROPE=[(-.0385+.0156*i,.0079,1 if i%2 else -1) for i in range(10)]+[q for b in BD for q in((b-.0072,.0072,1),(b+.0072,.0072,-1))]+[(1.0065,.0085,1)]
def hr(y): return np.interp(y,HP[1:-1,0],HP[1:-1,1])
def haft():
    d=np.r_[0,np.cumsum(np.hypot(*np.diff(HP,axis=0).T))]; q=np.r_[np.linspace(0,d[1],14)[:-1],np.linspace(d[1],d[-2],700),np.linspace(d[-2],d[-1],14)[1:]]; ip=PchipInterpolator(d[1:-1],HP[1:-1]); L=np.array([[-.052,.118*a/d[1]] if a<d[1] else [1.022,.136*(d[-1]-a)/(d[-1]-d[-2])] if a>d[-2] else ip(a) for a in q])
    th=np.linspace(0,2*np.pi,641); Y,TH=np.meshgrid(L[:,0],th,indexing="ij"); R=np.repeat(L[:,1][:,None],641,1); h=np.zeros_like(R); m=np.zeros_like(R)
    for y0,r,tw in ROPE:
        e=(Y-y0)/r; a=np.sqrt(np.clip(1-e*e,0,None)); k=np.round(2*np.pi*hr(y0)*.92/(r*1.75)); g=a*r*1.15*(.80+.20*np.cos(k*TH+tw*e*1.35))-(1-a)*0; on=(np.abs(e)<1)&(R>.05); h=np.where(on,np.maximum(h,g),h); m=np.where(on,1,m)
    zs=ZS(Y); P=np.stack([R*np.sin(TH),Y,R*zs*np.cos(TH)],-1); n0,_=grid(P,True); n0=n0.reshape(P.shape);
    if (n0[300,:,0]*P[300,:,0]).sum()<0: n0=-n0
    P=P+n0*(h+(nz(P,9.,4.)*.0022+nz(P,23.,2.)*.0010)*(R>.03))[...,None]; n,t=grid(P,True); n=n if (n.reshape(P.shape)[300,:,0]*P[300,:,0]).sum()>0 else -n
    hb=gaussian_filter(h,(4,4),mode=("nearest","wrap")); cv=np.clip((h-hb)/.0022,-1,1); ao=np.clip(1+.5*np.minimum(0,cv),0,1)*(.45+.55*st(-.052,-.03,Y)); k=np.stack([ao,cv,TH/(2*np.pi),m],-1).reshape(-1,4); v=P.reshape(-1,3); return v,n,k,fix(v,n,t)[1]
def granules():
    """gold grains soldered on the bands h, f, d, b: zigzag lines, triangles, diamonds"""
    o=[]; sp=.0060
    for b,(y0,y1) in enumerate(((.235,.325),(.425,.51),(.605,.69),(.785,.87))):
        y0+=.0175;y1-=.0175; nr=int((y1-y0)/(sp*.9))+1; ym=(y0+y1)/2; a=hr(ym); c=2*np.pi*math.sqrt((a*a+(a*ZS(ym))**2)/2); nc=int(c/sp); per=nc/round(nc/12)
        for r in range(nr):
            y=y0+(y1-y0)*r/(nr-1); a=hr(y); zs=float(ZS(y))
            for i in range(nc):
                f=(i+.5*(r%2))/per; f-=math.floor(f); tr=1-abs(2*f-1); q=r/(nr-1)
                if b in(0,2): on=abs(q-tr)<.17 or q<.03 or q>.97 or (q<tr-.42) or (q>tr+.42)
                elif b==1: on=abs(abs(f-.5)*2+abs(q-.5)*2-.92)<.20 or abs(f-.5)*2+abs(q-.5)*2<.34
                else: on=q<tr*1.02
                if not on: continue
                t=2*np.pi*(i+.5*(r%2))/nc; o.append((a*math.sin(t)*1.012,y+rg.normal()*.0002,a*zs*math.cos(t)*1.012,.0031*(1+.10*rg.normal())))
    return np.array(o,np.float32)
# --- sheath
LS=2.23
def sw(s): t=np.clip((s-.58)/.42,0,1); return .1755*(1-.20*s-.05*s*s)*np.maximum(0,1-t**2.7)**.60
@njit(cache=True)
def feather(x,Y,w,dx,dy):
    """rows of feathers, tips to the point of the sheath; the upper row lies on the lower one. -> height, across, along"""
    L=1.95*dy; r0=int(math.floor((Y-L)/dy))
    for r in range(r0,r0+4):
        y0=r*dy; b=(Y-y0)/L
        if b<0 or b>1: continue
        off=.5 if r%2 else 0.; c=math.floor(x/dx+off+.5)-off; a=(x-c*dx)/(.5*dx*1.12)
        if abs(a)>=1: continue
        e=1-.36*abs(a)**2.4                                                    # rounded tip
        if b<e:
            q=min(1.,(e-b)*L/.010); z=.0032+.0105*b**1.3; z*=1-.30*a*a; z*=(1-(1-q)**2)*.75+.25; z+=.0030*math.exp(-(a/.085)**2)*min(1.,q); return z,a,b
    return 0.,0.,0.
@njit(cache=True)
def gau(x,y,cx,cy,a,b): return math.exp(-((x-cx)/a)**2-((y-cy)/b)**2)
@njit(cache=True)
def jackal(x,q):
    """head seen from above, nose to the point: x in units of the half width there, q = 0 ears .. 1 nose"""
    ax=abs(x); h=.010*max(0.,1-(ax/1.02)**4)
    sn=max(0.,1-(ax/(.62-.30*q))**2); h+=.030*sn**.8*min(1.,max(0.,(q-.30)/.18))*(1-.35*q)                       # muzzle
    h+=.024*max(0.,1-(x/.80)**2-((q-.34)/.22)**2)**.7                                                      # forehead
    ex=.50+.10*q; er=max(0.,1-(abs(ax-ex)/(.34*max(.02,(q+.30)/.52)))) if -.30<q<.22 else 0.; h+=.026*min(1.,er*1.8)-.016*min(1.,max(0.,er*1.8-.75)*2.2)   # ears, hollow
    h+=.010*gau(ax,q,.42,.40,.16,.030)-.012*gau(ax,q,.42,.445,.20,.022)                                    # brow, eye slit
    h+=.013*gau(ax,q,0.,.93,.30,.05)-.008*gau(ax,q,.16,.95,.07,.022); h-=.007*math.exp(-((ax-(.30-.16*q))/.05)**2)*min(1.,max(0.,(q-.60)/.1))*max(0.,1-(q-.86)/.1 if q>.86 else 1.); return h
@njit(parallel=True,cache=True)
def relief(X,Y,W):
    h=np.zeros((X.shape[0],X.shape[1],4))
    for i in prange(X.shape[0]):
        for j in range(X.shape[1]):
            x=X[i,j];y=Y[i,j];w=W[i,j]+1e-6; e=w-abs(x); a=0.;b=0.;k=0.;z=0.
            if y<.205:                                                          # mouth: two ropes with a row of petals between them
                z=.002; k=1.
                for y0,tw in((.012,1),(.027,-1),(.186,1),(.201,-1)):
                    q=(y-y0)/.0078
                    if abs(q)<1: z=.0085*math.sqrt(1-q*q)*(.78+.22*math.cos(x*430+tw*q*1.4)); k=3.
                if .040<y<.174:
                    q=(y-.040)/.134; f=x/.0585+.5; c=math.floor(f); a=(f-c-.5)*2; up=q; lim=1-abs(a)**2.2*.9
                    if up<lim*.98 and abs(a)<.90:
                        g=min(1.,min((lim*.98-up)*.134,(.90-abs(a))*.029)/.007); z=.0025+.0085*(1-(1-g)**2)-.004*math.exp(-(a/.16)**2)*min(1.,g)*(1. if up<.75 else 0.); b=up
                    else: z=.0015
            elif y>1.945: z=jackal(x/w,(y-1.945-.075)/(LS-1.945-.075)); k=2.; z+=.0
            else: z,a,b=feather(x,y-.205,w,.0700,.0720)
            if y>1.88 and y<1.985: m=min(1.,max(0.,(y-1.89)/.09)); z2=jackal(x/w,(y-2.02)/(LS-2.02)); z0,a0,b0=feather(x,y-.205,w,.0700,.0720); z=max(z0*(1-m*.9),z2*m)
            if e<.0135 and y>.03: z=.0070*math.sqrt(max(0.,1-((e-.0068)/.0068)**2))+.001; k=3. if k<2 or k==3 else k; b=0.
            h[i,j,0]=z;h[i,j,1]=k;h[i,j,2]=a;h[i,j,3]=b
    return h
def sheath():
    ns=1150; Yy=np.r_[np.linspace(0,.21,170)[:-1],np.linspace(.21,1.90,700)[:-1],LS-(LS-1.90)*(1-np.linspace(0,1,ns-868)**1.0)]; Yy[-1]=LS-.0006; ph=np.linspace(0,np.pi,300); xf=-np.cos(ph); xi=np.sign(xf)*np.abs(xf)**.92; back=np.linspace(1,-1,60)[1:]
    out=[]; W=sw(Yy/LS)[:,None]; T=np.interp(Yy,[0,.4,1.6,2.0,LS],[.050,.046,.040,.036,.016])[:,None]
    for sg,x in((1,xi),(-1,back)):
        X=W*x[None]; Y=np.repeat(Yy[:,None],len(x),1); Z=sg*T*np.maximum(0,1-np.abs(x[None])**2.5)**.5; P=np.stack([X,-Y,Z],-1); r=relief(X,Y,np.repeat(W,len(x),1)); n0,_=grid(P); n0=n0.reshape(P.shape); n0=n0*np.sign((n0[...,2:3]*sg).mean())
        n0=np.nan_to_num(n0); fade=np.minimum(1,np.minimum(1,(LS-Y)/.02)); h=r[...,0]*fade+(nz(P,8.,2.)*.0045+nz(P,21.,6.)*.0016); P=P+n0*h[...,None]*(np.minimum(1,(1-np.abs(x))/.012)[None,:,None]); n,t=grid(P); n=n if (n.reshape(P.shape)[...,2]*sg).mean()>0 else -n
        hb=gaussian_filter(r[...,0],(5,4)); cv=np.clip((r[...,0]-hb)/.0030,-1,1); ao=np.clip(1+.62*np.minimum(0,cv),0,1); kk=np.stack([ao,cv,r[...,2],r[...,1]*2+np.clip(r[...,3],0,.999)],-1).reshape(-1,4); v=P.reshape(-1,3); out.append((v,n,kk,fix(v,n,t)[1]))
    # inside of the mouth: the same outline, a little smaller, going down
    a=np.linspace(0,2*np.pi,161); q=np.linspace(0,1,24); A,Qq=np.meshgrid(a,q,indexing="xy"); w0=sw(0)*.985; c=np.cos(A); s_=np.sin(A); depth=np.where(Qq<.12,-.004*np.sin(Qq/.12*np.pi),(Qq-.12)*.62); sc=np.where(Qq<.12,1-.045*Qq/.12,.955); P=np.stack([w0*sc*np.sign(c)*np.abs(c)**.80,-depth,.050*sc*np.sign(s_)*np.abs(s_)**.95],-1)
    n,t=grid(P,True); rad=(n.reshape(P.shape)*np.stack([c,0*c,s_],-1)).sum(-1); n=-n if rad[-4:].mean()>0 else n; k=np.stack([np.clip(1-Qq*2.4,.04,1),0*Qq,0*Qq,6+0*Qq],-1).reshape(-1,4); v=P.reshape(-1,3); out.append((v,n,k,fix(v,n,t)[1]))
    v=np.concatenate([o[0] for o in out]);n=np.concatenate([o[1] for o in out]);k=np.concatenate([o[2] for o in out]); b=np.cumsum([0]+[len(o[0]) for o in out]); t=np.concatenate([o[3]+b[i] for i,o in enumerate(out)]); return v,n,k,t
# --- iron meteorite: thumb prints all over (they melt out of the surface on the way down), and a slice of the same stone
AX=np.array([.50,.66,.44])
def dents():
    n=118; o=[]
    for i in range(n):
        y=1-2*(i+.5)/n; r=math.sqrt(1-y*y); a=i*2.399963+rg.normal()*.25; d=np.array([r*math.cos(a),y+rg.normal()*.05,r*math.sin(a)]); d/=np.linalg.norm(d); ro=rg.uniform(.075,.150); o.append([*(d*AX*(1.0+ro*1.05)+rg.normal(size=3)*.010),ro*rg.uniform(1.02,1.22)])
    return np.array(o)
@njit(cache=True)
def rock(x,y,z,AX,D):
    q=math.sqrt((x/AX[0])**2+(y/AX[1])**2+(z/AX[2])**2); d=(q-1)*.50+N(x,y,z,1.7,4.)*.15+N(x,y,z,3.7,9.)*.05
    if d>.22: return d
    d=smax(d,.80*x+.45*y+.40*z-.50,.05); d=smax(d,-.75*x-.62*y+.20*z-.52,.05)                      # two broken faces
    for i in range(len(D)):
        e=math.sqrt((x-D[i,0])**2+(y-D[i,1])**2+(z-D[i,2])**2)-D[i,3]
        if e<.10: d=smax(d,-e,.030)
    return d+N(x,y,z,13.,2.)*.012+N(x,y,z,31.,7.)*.0062+N(x,y,z,70.,5.)*.0028
@njit(parallel=True,cache=True)
def rockG(X,Y,Z,AX,D,sl):
    f=np.empty((len(X),len(Y),len(Z)),np.float32)
    for i in prange(len(X)):
        for j in range(len(Y)):
            for k in range(len(Z)):
                d=rock(X[i],Y[j],Z[k] if sl==0 else Z[k]*.25,AX,D); f[i,j,k]=d if sl==0 else smax(d,abs(Z[k])-.040,.006)
    return f
# --- clay tablet
SG={"AN":(.95,[(.05,.5,0,.85,1),(.42,.02,90,.95,1),(.10,.12,45,.55,.8),(.10,.88,-45,.55,.8)]),"BAR":(.72,[(.02,.5,0,.65,1),(.34,.02,90,.95,1)]),"GIR":(.80,[(.02,.18,0,.55,.8),(.02,.5,0,.55,.8),(.02,.82,0,.55,.8),(.62,.02,90,.95,1)]),
 "KA":(1.0,[(.02,.15,0,.6,.9),(.02,.5,0,.6,.9),(.02,.85,0,.6,.9),(.60,.02,90,.95,1),(.84,.02,90,.95,1)]),"A":(.55,[(.08,.03,90,.95,1),(.36,.02,90,.45,.9),(.36,.5,90,.48,.9)]),"NA":(.62,[(.02,.38,0,.5,.9),(.42,.02,90,.95,1)]),
 "MA":(.90,[(.02,.2,0,.7,.9),(.02,.5,0,.7,.9),(.02,.8,0,.7,.9),(.70,.02,90,.95,1)]),"TI":(.86,[(.03,.5,0,.4,1),(.28,.08,45,.40,.9),(.28,.90,-45,.40,.9),(.64,.05,90,.9,1)]),"SA":(.86,[(.05,.28,0,.55,.9),(.26,.05,90,.55,.8),(.56,.05,90,.55,.8),(.03,.80,0,.75,1)]),
 "U":(.36,[(.06,.30,45,.30,1.6)]),"ES":(.92,[(.04,.34,45,.26,1.5),(.32,.34,45,.26,1.5),(.60,.34,45,.26,1.5)]),"MU":(.86,[(.02,.45,0,.5,1),(.28,.12,45,.32,.8),(.28,.80,-45,.32,.8),(.56,.28,45,.22,1.3),(.56,.60,45,.22,1.3)]),
 "RA":(.92,[(.02,.2,0,.65,.9),(.02,.8,0,.65,.9),(.18,.25,90,.5,.8),(.42,.25,90,.5,.8),(.72,.02,90,.95,1)]),"SU":(.84,[(.02,.12,0,.6,.8),(.02,.36,0,.6,.8),(.02,.6,0,.6,.8),(.02,.84,0,.6,.8),(.62,.02,90,.95,1)]),"DIS":(.34,[(.12,.02,90,.95,1.15)])}
TA,TB,TC=.66,.87,.15; PIT=.108; HS=.0024
def wedges():
    W=[]; names=list(SG); line=["GIR","SA","KA","SU","AN","BAR"]; rows=int(1.60/PIT); hl=6; info={}
    for c,(x0,x1) in enumerate(((-.605,-.020),(.030,.610))):
        for r in range(rows):
            y=.80-r*PIT; x=x0+rg.uniform(0,.014); k=0; end=x1-(rg.uniform(0,.16) if r%4==3 else rg.uniform(0,.02)); L=line if (r==hl and c==0) else None
            while x<end-.03:
                nm=L[k] if L and k<len(L) else names[int(rg.integers(len(names)))]; w,ws=SG[nm]; sz=.079*rg.uniform(.94,1.04)
                if x+w*sz>end+.012: break
                for(a,b,an,l,h) in ws: W.append((x+a*sz,y-b*sz,math.radians(-an+rg.normal()*3),l*sz,h*rg.uniform(.9,1.1)))
                x+=w*sz+.012*rg.uniform(.6,1.3); k+=1
            if r==hl and c==0: info=dict(y=round(y-.0395,4),x0=x0,x1=round(x,4))
    return np.array(W),rows,info
def tabmap():
    W,rows,info=wedges(); gx=np.arange(-TA-.05,TA+.05,HS); gy=np.arange(-TB-.05,TB+.05,HS); Dm=np.zeros((len(gx),len(gy)))
    for x,y,a,L,s in W:
        r=L+.03; i0,i1=np.searchsorted(gx,[x-r,x+r]); j0,j1=np.searchsorted(gy,[y-r,y+r]); X,Y=np.meshgrid(gx[i0:i1],gy[j0:j1],indexing="ij"); c,q=math.cos(a),math.sin(a); t=(X-x)*c+(Y-y)*q; n=-(X-x)*q+(Y-y)*c; hw=.0135*s; dp=.0165*min(1.15,s)
        g=np.clip(1-t/L,0,1); d=np.where(t>=0,dp*(.30*np.minimum(1,g*6)+.70*g**1.1)*np.clip(1-np.abs(n)/(hw*(.20+.80*g**1.3)),0,1),dp*np.clip(1+t/(.0040+.0*n),0,1)*np.clip(1-np.abs(n)/hw,0,1)); d[g<=0]=0; Dm[i0:i1,j0:j1]=np.maximum(Dm[i0:i1,j0:j1],d)
    wd=gaussian_filter(Dm,.55); X,Y=np.meshgrid(gx,gy,indexing="ij"); wob=.004*np.sin(X*9+1)+.003*np.sin(X*23)
    for r in range(rows):
        if r%2==1 or r in(6,7): wd=np.maximum(wd,.0042*np.exp(-((Y-(.80-r*PIT+.0145)-wob)/.0030)**2)*(np.abs(X)<.63))                      # ruled lines
    for x0 in(-.004,.008): wd=np.maximum(wd,.0060*np.exp(-((X-x0-.003*np.sin(Y*7))/.0034)**2)*(np.abs(Y)<.83))
    return wd,gx[0],gy[0],info
@njit(cache=True)
def bil(M,x,y,x0,y0,h):
    a=(x-x0)/h;b=(y-y0)/h; i=int(a);j=int(b)
    if i<0 or j<0 or i>=M.shape[0]-1 or j>=M.shape[1]-1: return 0.
    a-=i;b-=j; return (M[i,j]*(1-a)+M[i+1,j]*a)*(1-b)+(M[i,j+1]*(1-a)+M[i+1,j+1]*a)*b
CH=np.array([(-.66,.86,.10,.17),(.67,-.80,.06,.20),(.70,.42,.10,.11),(-.68,-.36,.08,.10),(-.40,-.90,.10,.12),(.30,.90,.05,.10),(.62,.88,.05,.09)])
@njit(cache=True)
def hair(x,y):
    """second, thin crack: a groove, 0 to 1"""
    c=x-.36+.22*y-N(x,y,0.,3.4,3.)*.18-N(x,y,0.,13.,7.)*.05; return max(0.,1-abs(c)/(.0066+.0030*N(x,y,0.,9.,4.)))*min(1.,max(0.,(.24+.3*x-y)/.12))
@njit(cache=True)
def tablet(x,y,z,M,x0,y0,h,CH):
    bx=TA*(1-.045*(y/TB)**2);by=TB*(1-.035*(x/TA)**2); c=TC*(1-.22*(x/TA)**2-.20*(y/TB)**2); r=.085
    qx=abs(x)-bx+r;qy=abs(y)-by+r;qz=abs(z)-c+r; d=math.sqrt(max(qx,0.)**2+max(qy,0.)**2+max(qz,0.)**2)+min(max(qx,max(qy,qz)),0.)-r; e=N(x,y,z,2.6,3.)*.018+N(x,y,z,8.,6.)*.0060; d+=e
    if d>.05: return d,0.
    w=0.
    if z>0: w=bil(M,x,y,x0,y0,h)*min(1.,max(0.,(z-.02)/.05)); d+=w*min(1.,max(0.,1-(d+.01)/.03))
    for i in range(len(CH)):                                                     # broken corners
        g=math.sqrt((x-CH[i,0])**2+(y-CH[i,1])**2+(z-CH[i,2])**2)-CH[i,3]+N(x,y,z,9.,5.+i)*.09+N(x,y,z,27.,2.)*.025
        if g<.08: d=smax(d,-g,.010)
    cr=y-.30-.30*x-N(x,y,0.,3.,8.)*.20-N(x,y,0.,11.,4.)*.05-N(x,y,0.,33.,1.)*.018; cw=.0052+.005*max(0.,N(x,y,z,6.,2.)+.1); d=smax(d,-(max(abs(cr)-cw,-(z+.03))),.004) if abs(cr)<.05 and z>-.06 else d
    if z>0: d+=.0130*hair(x,y)*min(1.,max(0.,1-(d+.01)/.03))
    return d+N(x,y,z,24.,4.)*.0030+N(x,y,z,60.,9.)*.0012,w
@njit(parallel=True,cache=True)
def tabG(X,Y,Z,M,x0,y0,h,CH):
    f=np.empty((len(X),len(Y),len(Z)),np.float32)
    for i in prange(len(X)):
        for j in range(len(Y)):
            for k in range(len(Z)): f[i,j,k]=tablet(X[i],Y[j],Z[k],M,x0,y0,h,CH)[0]
    return f
@njit(parallel=True,cache=True)
def tabA(v,M,x0,y0,h,CH):
    o=np.empty((len(v),2),np.float32)
    for i in prange(len(v)):
        x,y,z=v[i]; o[i,0]=min(1.,max(bil(M,x,y,x0,y0,h)/.012,1.5*hair(x,y)))*(1. if z>.03 else 0.); g=9.
        for q in range(len(CH)): g=min(g,math.sqrt((x-CH[q,0])**2+(y-CH[q,1])**2+(z-CH[q,2])**2)-CH[q,3]+N(x,y,z,9.,5.+q)*.09)
        o[i,1]=min(1.,max(0.,1-(g-.004)/.018))
    return o
@njit(parallel=True,cache=True)
def occl(v,n,f,o,h,far):
    """open sky seen from a point: 40 directions through the field itself"""
    r=np.empty(len(v),np.float32); a,b,c=f.shape
    for i in prange(len(v)):
        s=0.
        for k in range(40):
            u=(k+.5)/40; t=k*2.399963; z=math.sqrt(1-u);q=math.sqrt(u); x_=q*math.cos(t);y_=q*math.sin(t); nx,ny,nz_=n[i]; sg=1. if nz_>=0 else -1.; A=-1/(sg+nz_); B=nx*ny*A
            dx=x_*(1+sg*nx*nx*A)+y_*B+z*nx; dy=x_*sg*B+y_*(sg+ny*ny*A)+z*ny; dz=-x_*sg*nx-y_*ny+z*nz_; hit=0.
            for m in range(1,18):
                l=2*h+far*(m/17.)**1.5; I=int((v[i,0]+dx*l-o[0])/h+.5);J=int((v[i,1]+dy*l-o[1])/h+.5);K=int((v[i,2]+dz*l-o[2])/h+.5)
                if I<0 or J<0 or K<0 or I>=a or J>=b or K>=c: break
                if f[I,J,K]<0: hit=1.; break
            s+=hit
        r[i]=1-s/40
    return r
def tomesh(f,o,h,crv=.004,sg=2.2):
    p,t,_,_=marching_cubes(f,0.); g=np.stack(np.gradient(f,h),-1); n=np.stack([map_coordinates(g[...,q],p.T,order=1) for q in range(3)],1); n/=np.maximum(1e-9,np.linalg.norm(n,axis=1,keepdims=True))
    cv=np.clip(map_coordinates(gaussian_filter(f,sg)-f,p.T,order=1)/crv,-1,1); v=p*h+np.array(o); a,b,c=v[t[:,0]],v[t[:,1]],v[t[:,2]]                             # one direction for the whole mesh: single flipped triangles would be holes
    if ((np.cross(b-a,c-a)*n[t[:,0]]).sum(1)<0).mean()>.5: t=t[:,::-1]
    return v.astype(np.float32),n.astype(np.float32),cv.astype(np.float32),t
def main():
    os.makedirs(G,exist_ok=True); blob=[];meta={};off=0;T=time.time()
    def put(name,v,n,k,t,**ex):
        nonlocal off
        a=np.concatenate([v,n,k],1).astype(np.float32); assert np.isfinite(a).all(),name; meta[name]=dict(v=off,nv=len(a),i=off+a.nbytes,ni=int(t.size),**ex); blob.append(a.tobytes()); blob.append(t.astype(np.uint32).tobytes()); off+=a.nbytes+t.size*4; print(name,len(v),t.size//3,"size",*np.round(np.ptp(v,0),2),f"{time.time()-T:.0f}s",flush=True)
    put("blade",*blade()); put("haft",*haft()); g=granules(); meta["gran"]=dict(f=off,n=len(g)); blob.append(g.tobytes()); off+=g.nbytes; print("granules",len(g))
    put("sheath",*sheath())
    D=dents(); h=.0100; X=np.arange(-.66,.66,h);Y=np.arange(-.84,.84,h);Z=np.arange(-.62,.62,h); f=rockG(X,Y,Z,AX,D,0); v,n,cv,t=tomesh(f,(X[0],Y[0],Z[0]),h,.0075,2.6); ao=occl(v,n,f,np.array([X[0],Y[0],Z[0]]),h,.42); put("rock",v,n,np.stack([ao,cv,0*ao,0*ao],1),t)
    h=.0062; X=np.arange(-.66,.66,h);Y=np.arange(-.84,.84,h);Z=np.arange(-.060,.0601,h); f=rockG(X,Y,Z,AX,D,1); v,n,cv,t=tomesh(f,(X[0],Y[0],Z[0]),h,.003); put("slice",v,n,np.stack([1+0*cv,cv,0*cv,0*cv],1),t)
    M,x0,y0,info=tabmap(); h=.0050; X=np.arange(-.72,.72,h);Y=np.arange(-.93,.93,h);Z=np.arange(-.195,.195,h); f=tabG(X,Y,Z,M,x0,y0,HS,CH); v,n,cv,t=tomesh(f,(X[0],Y[0],Z[0]),h,.0030); ao=occl(v,n,f,np.array([X[0],Y[0],Z[0]]),h,.09); put("tablet",v,n,np.concatenate([ao[:,None],cv[:,None],tabA(v.astype(float),M,x0,y0,HS,CH)],1),t,line=info)
    open(G+"/dagger.bin","wb").write(b"".join(blob)); json.dump(meta,open(G+"/dagger.json","w")); print(off/1e6,"MB",f"{time.time()-T:.0f}s",info)
if __name__=="__main__": main()
