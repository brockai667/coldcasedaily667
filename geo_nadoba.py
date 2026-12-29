"""Old clay jar with a copper tube, an iron rod and bitumen (ep05, Baghdad jar) -> web-nadoba/geo/jar.json + jar.bin
Sizes after Keyser 1993: jar 14 x 8 cm, mouth 3.3 cm, tube 9.8 x 2.6 cm, rod 7.5 cm. One unit = 5.6 cm, floor at y = -1.006.
The front of the jar is ten shards that fit back exactly (same field, opposite sign), so the closed jar shows its old break lines.
python -X utf8 geo_nadoba.py"""
import numpy as np, json, os, math, time
os.environ.setdefault("NUMBA_NUM_THREADS","3")
from numba import njit, prange
from skimage.measure import marching_cubes
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.interpolate import PchipInterpolator
from geo import vn, smax
H=os.path.dirname(os.path.abspath(__file__)); G=H+"/web-nadoba/geo"; FL=-1.006
OUT=[(-1.2,.30),(-1.006,.375),(-.97,.405),(-.85,.455),(-.6,.548),(-.3,.632),(0,.686),(.3,.713),(.55,.715),(.8,.684),(1.0,.622),(1.17,.536),(1.30,.450),(1.40,.386),(1.47,.362),(1.8,.366)]
THK=[(-1.2,.12),(-.85,.13),(-.5,.108),(.3,.098),(1.0,.092),(1.3,.078),(1.47,.066),(1.8,.066)]
ys=np.arange(-1.2,1.8,.005); RO=PchipInterpolator(*zip(*OUT))(ys); RI=RO-PchipInterpolator(*zip(*THK))(ys)
rg=np.random.default_rng(5)
# flaked spots: angle (0 = front), height, size, depth
SP=np.array([(-.75,1.02,.17,.020),(.55,1.30,.10,.022),(-.25,-.93,.16,.030),(.95,-.30,.20,.016),(-1.0,-.45,.13,.018),(.28,.66,.09,.012),(-.52,.12,.07,.012),(.70,.35,.055,.012),(.1,-.35,.06,.010),(-.15,1.12,.07,.012)]
 +[(rg.uniform(1.4,4.9),rg.uniform(-.9,1.2),rg.uniform(.05,.18),rg.uniform(.010,.022)) for _ in range(12)]+[(rg.uniform(-1.3,1.3),rg.uniform(-.9,1.1),rg.uniform(.020,.050),rg.uniform(.006,.011)) for _ in range(20)])
SEED=np.array([(-.44,.84),(.12,.93),(.55,.60),(-.08,.40),(-.62,.22),(.40,.02),(-.27,-.20),(.06,-.60),(-.54,-.52),(.56,-.44)])
@njit(cache=True)
def tab(T,y): q=(y+1.2)/.005; i=min(max(int(q),0),len(T)-2); f=q-i; return T[i]*(1-f)+T[i+1]*f
@njit(cache=True)
def N(x,y,z,f,s): return vn(x*f+s,y*f+s*1.7,z*f-s)-.5
@njit(cache=True)
def shell(x,y,z,RO,RI,SP):
    """whole jar: distance, depth in the wall (0 outside skin, 1 inside skin), radius to the middle of the wall"""
    r=math.sqrt(x*x+z*z)+1e-9; a=math.atan2(x,z); wob=1+.010*math.cos(2*a+.7)+.006*math.cos(3*a-1.); ro=tab(RO,y)*wob; ri=tab(RI,y)*wob
    if r>ro+.12: return r-ro,-.5,r-.5*(ro+ri)
    if r<ri-.14 and y>-.70: return ri-r,1.5,r-.5*(ro+ri)
    n1=N(x,y,z,2.1,3.);n2=N(x,y,z,6.3,5.);n3=N(x,y,z,15.,2.);n4=N(x,y,z,37.,1.); e=n1*.024+n2*.013+n3*.0065+n4*.0030
    for i in range(len(SP)):
        da=a-SP[i,0]; da-=6.2831853*math.floor(da/6.2831853+.5); dy=y-SP[i,1]; du=da*ro
        if abs(du)+abs(dy)>SP[i,2]*3: continue
        g=i*2.4+.6; ca=math.cos(g);sa=math.sin(g); u=(du*ca+dy*sa)/SP[i,2]; v=(-du*sa+dy*ca)/SP[i,2]*(1.15+.45*math.sin(i*1.7))
        q=u*u+v*v+n2*1.3+n3*2.1+n4*1.5+.35*u*v
        if q<1: e+=SP[i,3]*min(1.,(1-q)*2.2)**.7*min(1.15,max(.12,.62+.55*u))
    do=r-ro+e; di=r-ri-.0034*(.35+1.3*max(0.,n1+.5))*math.sin(y*61.+9.*math.sin(y*2.3+1.)+1.6*math.sin(a+y*3.)+n1*9.+n2*2.)-.0030*math.sin(y*23.+a+n1*6.)+n2*.013+n3*.0075+n4*.003
    d=smax(do,-(y-FL)-n2*.010-n3*.006+(.012*max(0.,1.-r/.30)),.045); cav=smax(di,-(y+.850)+n2*.02,.09); d=smax(d,-cav,.012)
    c=math.cos(a);s=math.sin(a); yt=1.452+(vn(c*1.7+4.,s*1.7,1.)-.5)*.085+(vn(c*5.,s*5.,3.)-.5)*.040+(r-.33)*.35+n3*.012; d=smax(d,y-yt,.008)
    return d,(ro-r)/(ro-ri),r-.5*(ro+ri)
@njit(cache=True)
def h2(i,j,k):
    n=(i*374761393+j*668265263+k*2147483647)&0xffffffff; n=((n^(n>>13))*1274126177)&0xffffffff; n=((n^(n>>16))*2246822519)&0xffffffff; return ((n^(n>>13))&0xffffff)/16777215.
@njit(cache=True)
def gn(x,y,k):
    i=math.floor(x);j=math.floor(y);a=x-i;b=y-j;i=int(i);j=int(j); u=a*a*a*(a*(a*6-15)+10);v=b*b*b*(b*(b*6-15)+10); r=0.
    for p in range(2):
        for q in range(2): g=6.2831853*h2(i+p,j+q,k); r+=(math.cos(g)*(a-p)+math.sin(g)*(b-q))*(u if p else 1-u)*(v if q else 1-v)
    return r*1.55
@njit(cache=True)
def lines(x,y,z,dr,SEED):
    """break lines: distance to the edge of the opening (negative = opening), nearest shard, distance to its edge (negative inside)"""
    a=math.atan2(x,z); u=a*.665; v=y; u+=dr*.40*gn(u*1.4,v*1.4,3); v+=dr*.35*gn(u*1.4+5,v*1.4,4)              # the break runs askew through the wall
    f=N(x,y,z,26.,7.)*.009+N(x,y,z,61.,9.)*.005
    p=u+.060*gn(u*2.7,v*2.7,11)+.020*gn(u*8.,v*8.,12)+.007*gn(u*23.,v*23.,13)+f; q=v+.060*gn(u*2.7+9,v*2.7,14)+.020*gn(u*8.+9,v*8.,15)+.007*gn(u*23.+9,v*23.,16)+f
    w=(math.sqrt((p/.83)**2+((q-.14)/1.03)**2)-1)*.80+.05*gn(u*2.1+3,v*2.1,17)
    b=9.;k=0
    for i in range(len(SEED)):
        e=(p-SEED[i,0])**2+(q-SEED[i,1])**2
        if e<b: b=e;k=i
    m=-9.
    for i in range(len(SEED)):
        if i!=k: e=(p-SEED[i,0])**2+(q-SEED[i,1])**2; m=max(m,(b-e)/(2*math.sqrt((SEED[i,0]-SEED[k,0])**2+(SEED[i,1]-SEED[k,1])**2)))
    return w,k,m,p,q
@njit(cache=True)
def cell(i,p,q,SEED):
    m=-9.
    for j in range(len(SEED)):
        if j!=i: m=max(m,((p-SEED[i,0])**2+(q-SEED[i,1])**2-(p-SEED[j,0])**2-(q-SEED[j,1])**2)/(2*math.sqrt((SEED[i,0]-SEED[j,0])**2+(SEED[i,1]-SEED[j,1])**2)))
    return m
GAP=.0022
@njit(parallel=True,cache=True)
def grid(X,Y,Z,RO,RI,SP,SEED,which):
    f=np.empty((len(X),len(Y),len(Z)),np.float32)
    for i in prange(len(X)):
        for j in range(len(Y)):
            for k in range(len(Z)):
                x=X[i];y=Y[j];z=Z[k]; d,t,dr=shell(x,y,z,RO,RI,SP)
                if d>.10: f[i,j,k]=d; continue
                if which==-2: f[i,j,k]=d; continue
                if z<-.05: f[i,j,k]=d if which<0 else max(d,.05-z); continue
                w,_,_,p,q=lines(x,y,z,dr,SEED)
                f[i,j,k]=smax(d,-w+.0022,.007) if which<0 else smax(d,smax(cell(which,p,q,SEED)+.0022,w+.0022,.004),.007)
    return f
@njit(parallel=True,cache=True)
def attr(v,RO,RI,SP,SEED,which):
    o=np.empty((len(v),2),np.float32)
    for i in prange(len(v)):
        x,y,z=v[i]; d,t,dr=shell(x,y,z,RO,RI,SP); b=1.
        if z>-.05: w,k,m,p,q=lines(x,y,z,dr,SEED); b=abs(w) if which<0 else min(abs(w),abs(cell(which,p,q,SEED)))
        o[i,0]=t;o[i,1]=min(1.,b/.08)
    return o
@njit(parallel=True,cache=True)
def occl(v,n,f,o,h,far):
    """open sky seen from a point: 40 directions through the field itself"""
    r=np.empty(len(v),np.float32); a,b,c=f.shape
    for i in prange(len(v)):
        s=0.
        for k in range(40):
            u=(k+.5)/40; t=k*2.399963; z=math.sqrt(1-u);q=math.sqrt(u); x_=q*math.cos(t);y_=q*math.sin(t); nx,ny,nz=n[i]
            sg=1. if nz>=0 else -1.; A=-1/(sg+nz); B=nx*ny*A
            dx=x_*(1+sg*nx*nx*A)+y_*B+z*nx; dy=x_*sg*B+y_*(sg+ny*ny*A)+z*ny; dz=-x_*sg*nx-y_*ny+z*nz; hit=0.
            for m in range(1,18):
                l=.018+far*(m/17.)**1.5; I=int((v[i,0]+dx*l-o[0])/h+.5);J=int((v[i,1]+dy*l-o[1])/h+.5);K=int((v[i,2]+dz*l-o[2])/h+.5)
                if I<0 or J<0 or K<0 or I>=a or J>=b or K>=c: break
                if f[I,J,K]<0: hit=1.; break
            s+=hit
        r[i]=1-s/40
    return r
# --- tube, rod, tar: own coordinates, middle at 0
@njit(cache=True)
def tube(x,y,z):
    """rolled sheet with an overlapping, soldered seam and a crimped bottom"""
    r=math.sqrt(x*x+z*z)+1e-9;a=math.atan2(x,z)-.62; s=a/6.2831853; s-=math.floor(s)
    d=N(x,y,z,3.1,2.)*.022+N(x,y,z,8.,6.)*.009+N(x,y,z,22.,4.)*.0022; R=.2300+.012*(1-s)-.006*math.exp(-((y+.10)/.05)**2)*(.5+.5*math.sin(3*a))+d
    R+=.010*max(0.,(y-.80)/.07)**2*(1+N(x,y,z,9.,3.)*2)                                                    # mouth bent out a little
    t=abs(r-R)-.0095; t=smax(t,y-.872-N(x,y,z,7.,1.)*.022,.004); t=smax(t,-y-.872,.004)
    b=smax(r-R-.013,abs(y+.862)-.013,.008)+N(x,y,z,14.,8.)*.004; t=-smax(-t,-b,.010)
    e=min(s,1-s)*6.2831853*R; q=math.sqrt(e*e+(r-R-.010)**2)-.0085-N(x,y,z,24.,5.)*.010; q=max(q,abs(y)-.85); t=-smax(-t,-q,.007)
    return t,min(1.,e/.05)
@njit(cache=True)
def rod(x,y,z):
    """iron eaten by rust: lumps, blisters, flakes; the lower end is thin"""
    x+=.010*math.sin(y*2.6+.4);z+=.007*math.sin(y*3.7); r=math.sqrt(x*x+z*z)+1e-9; f=vn(x*11.+2.,y*7.,z*11.)
    q=min(1.,max(0.,(-.05-y)/.62)); R=.0600*(1-.52*q**1.3)+.006*min(1.,max(0.,(y-.45)/.1)); R+=N(x,y,z,8.,3.)*.026+N(x,y,z,21.,5.)*.014+N(x,y,z,52.,1.)*.0065+.0085*min(1.,max(0.,(f-.56)/.03))-.006*min(1.,max(0.,(.40-f)/.03))
    return smax(r-R,abs(y)-.665-N(x,y,z,17.,2.)*.03,.018)
@njit(cache=True)
def tar(x,y,z,RI):
    """plug in the neck (world height): poured, sagged, pressed around the rod, some of it over the edge"""
    r=math.sqrt(x*x+z*z)+1e-9;a=math.atan2(x,z); n1=N(x,y,z,4.,3.);n2=N(x,y,z,10.,6.);n3=N(x,y,z,27.,2.)
    top=1.475+.030*(1-(r/.3)**2)+.040*math.exp(-((r-.085)/.045)**2)+n1*.060+n2*.028+n3*.007; ov=max(0.,math.cos(a+.9)-.25)
    R=tab(RI,y)+.006+n2*.012;
    if y>1.43: R+=min(1.,(y-1.43)/.035)*(.075*ov+.012)
    d=smax(r-R,y-top,.030); d=smax(d,1.235+n1*.05+n2*.02-y,.03); g=smax(abs(r-.236)-.016,y-1.425,.004); d=smax(d,-g,.006); return smax(d,.052+n3*.006-r,.008)
@njit(cache=True)
def tar2(x,y,z): r=math.sqrt(x*x+z*z); return smax(r-.214,abs(y+.820)-.032-N(x,y,z,9.,3.)*.035,.02)
@njit(parallel=True,cache=True)
def small(k,X,Y,Z,RI):
    f=np.empty((len(X),len(Y),len(Z)),np.float32)
    for i in prange(len(X)):
        for j in range(len(Y)):
            for q in range(len(Z)):
                x=X[i];y=Y[j];z=Z[q]; f[i,j,q]=tube(x,y,z)[0] if k==0 else rod(x,y,z) if k==1 else tar(x,y+1.4,z,RI) if k==2 else tar2(x,y,z)
    return f
@njit(parallel=True,cache=True)
def seam(v):
    o=np.empty(len(v),np.float32)
    for i in prange(len(v)): o[i]=tube(v[i,0],v[i,1],v[i,2])[1]
    return o
def tomesh(f,o,h,crv=.004):
    p,t,_,_=marching_cubes(f,0.); g=np.stack(np.gradient(f,h),-1); n=np.stack([map_coordinates(g[...,q],p.T,order=1) for q in range(3)],1); n/=np.maximum(1e-9,np.linalg.norm(n,axis=1,keepdims=True))
    cv=map_coordinates(gaussian_filter(f,2.2)-f,p.T,order=1); cv=np.clip(cv/crv,-1,1) if crv else cv; v=p*h+np.array(o); a,b,c=v[t[:,0]],v[t[:,1]],v[t[:,2]]
    if (np.cross(b-a,c-a)*n[t[:,0]]).sum()<0: t=t[:,::-1]
    return v.astype(np.float32),n.astype(np.float32),cv.astype(np.float32),t.astype(np.uint32)
def main(h=.0075):
    os.makedirs(G,exist_ok=True); blob=[];meta={};off=0;T=time.time()
    def put(name,v,n,k,t,o=(0,0,0),**ex):
        nonlocal off
        a=np.concatenate([v-np.array(o,np.float32),n,k],1).astype(np.float32); meta[name]=dict(v=off,nv=len(a),i=off+a.nbytes,ni=int(t.size),o=[round(float(q),5) for q in o],**ex); blob.append(a.tobytes()); blob.append(t.astype(np.uint32).tobytes()); off+=a.nbytes+t.size*4; print(name,len(v),t.size//3,f"{time.time()-T:.0f}s",flush=True)
    X=np.arange(-.765,.765,h);Y=np.arange(-1.045,1.545,h)
    f=grid(X,Y,X,RO,RI,SP,SEED,-1); v,n,cv,t=tomesh(f,(X[0],Y[0],X[0]),h); ao=occl(v,n,f,np.array([X[0],Y[0],X[0]]),h,1.1); put("back",v,n,np.concatenate([ao[:,None],cv[:,None],attr(v,RO,RI,SP,SEED,-1)],1),t)
    c=.016; C=np.arange(-.765,.78,c);D=np.arange(-1.045,1.56,c); f=grid(C,D,C,RO,RI,SP,SEED,-1); v,n,cv,t=tomesh(f,(C[0],D[0],C[0]),c); put("backS",v,n,np.ones((len(v),4),np.float32),t)
    Z=np.arange(-.06,.765,h); s=0
    for i in range(len(SEED)):
        a0,y0=SEED[i]; yy=Y[(Y>y0-.62)&(Y<y0+.62)]; f=grid(X,yy,Z,RO,RI,SP,SEED,i); f=np.pad(f,1,constant_values=.05); v,n,cv,t=tomesh(f,(X[0]-h,yy[0]-h,Z[0]-h),h)
        if len(v)<400: continue
        o=v.mean(0); a=math.atan2(o[0],o[2]); print("  shard",i,"size",*np.round(np.ptp(v,0),2),"middle",*np.round(o,2)); put(f"s{s}",v,n,np.concatenate([np.ones((len(v),1),np.float32),cv[:,None],attr(v,RO,RI,SP,SEED,i)],1),t,o,a=round(a,4)); s+=1
    for k,name,hh,R,y0,y1 in((0,"tube",.0056,.285,-.92,.93),(1,"rod",.0030,.115,-.72,.72),(2,"tar",.0055,.44,-.24,.24),(3,"tar2",.0070,.25,-.89,-.76)):
        A=np.arange(-R,R,hh);B=np.arange(y0,y1,hh); f=small(k,A,B,A,RI); v,n,cv,t=tomesh(f,(A[0],B[0],A[0]),hh,(0,.0025,.004,.004)[k]); e=np.ones((len(v),4),np.float32)
        if k==0:                                                                  # thin wall: compare each skin with itself
            ins=(n[:,0]*v[:,0]+n[:,2]*v[:,2])<0
            for m in(ins,~ins): cv[m]=np.clip((cv[m]-np.median(cv[m]))/(2.2*np.percentile(np.abs(cv[m]-np.median(cv[m])),68)+1e-9),-1,1)
        e[:,1]=cv
        if k==0: e[:,0]=np.where((n[:,0]*v[:,0]+n[:,2]*v[:,2])<-.0,.55,1.); e[:,3]=seam(v)
        if k in(1,2): e[:,0]=occl(v,n,f,np.array([A[0],B[0],A[0]]),hh,.10)
        put(name,v,n,e,t)
    q=np.arange(-.845,1.46,.02); meta.update(shards=s,ri=[[round(float(y),3),round(float(np.interp(y,ys,RI)),4)] for y in q],ro=[[round(float(y),3),round(float(np.interp(y,ys,RO)),4)] for y in np.arange(-1.0,1.46,.04)])
    open(G+"/jar.bin","wb").write(b"".join(blob)); json.dump(meta,open(G+"/jar.json","w")); print(off/1e6,"MB",f"{time.time()-T:.0f}s")
if __name__=="__main__": main()
