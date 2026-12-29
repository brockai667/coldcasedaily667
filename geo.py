"""Builds the object meshes from distance fields (one time, about a minute) -> web/geo/dod.bin + dod.json
The bronze is one solid body: rounded edges, necks that flow into the knobs, engraved rings, casting unevenness.
python -X utf8 geo.py"""
import numpy as np, json, os, math, sys, time
os.environ.setdefault("NUMBA_NUM_THREADS","4")
from numba import njit, prange
from skimage.measure import marching_cubes
H=os.path.dirname(os.path.abspath(__file__)); G=H+"/web/geo"
# --- frame of the dodecahedron, one face flat on the floor
la=math.atan(.5); N=[(0,1,0),(0,-1,0)]
for k in range(5):
    a=math.radians(72*k); N.append((math.cos(la)*math.cos(a),math.sin(la),math.cos(la)*math.sin(a)))
for k in range(5):
    a=math.radians(72*k+36); N.append((math.cos(la)*math.cos(a),-math.sin(la),math.cos(la)*math.sin(a)))
N=np.array(N); V=[]
for i in range(12):
    for j in range(i+1,12):
        for k in range(j+1,12):
            M=N[[i,j,k]]
            if abs(np.linalg.det(M))<1e-6: continue
            v=np.linalg.solve(M,np.ones(3)*.7946545)
            if abs(np.linalg.norm(v)-1)<1e-3 and not any(np.linalg.norm(v-w)<1e-3 for w in V): V.append(v)
V=np.array(V); assert len(V)==20
VARIANTS=[[.30,.21,.27,.15,.24,.19,.325,.13,.25,.17,.29,.22],[.16,.25,.30,.21,.12,.27,.18,.22,.15,.31,.2,.26],[.34,.18,.14,.29,.20,.23,.31,.16,.27,.12,.24,.19],[.22,.30,.19,.26,.33,.15,.21,.28,.13,.24,.17,.31]]
@njit(cache=True)
def h3(x,y,z):
    n=(x*73856093)^(y*19349663)^(z*83492791); n=(n^(n>>13))*1274126177; n=n^(n>>16); return (n&0xffff)/65535.
@njit(cache=True)
def vn(x,y,z):
    i=math.floor(x);j=math.floor(y);k=math.floor(z);a=x-i;b=y-j;c=z-k
    a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c);i=int(i);j=int(j);k=int(k)
    r=0.
    for u in range(2):
        for v in range(2):
            for w in range(2):
                r+=h3(i+u,j+v,k+w)*(a if u else 1-a)*(b if v else 1-b)*(c if w else 1-c)
    return r
@njit(cache=True)
def smax(a,b,k):
    h=max(k-abs(a-b),0.)/k; return max(a,b)+h*h*k*.25
@njit(cache=True)
def smin(a,b,k):
    h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25
@njit(cache=True)
def sd(x,y,z,N,V,hol,det):
    # plates
    do=-9.; dm=-9.; best=-9.; bi=0
    for i in range(12):
        q=N[i,0]*x+N[i,1]*y+N[i,2]*z
        if q>best: best=q; bi=i
        e=q-.7947; do=smax(do,e,.035) if i else e; dm=max(dm,e)
    s=smax(do,-(dm+.085),.02)
    # hole and engraving of the nearest face
    n=N[bi]; px=x-n[0]*best;py=y-n[1]*best;pz=z-n[2]*best; r=math.sqrt(px*px+py*py+pz*pz); hr=hol[bi]
    s=smax(s,hr-r,.028)
    if det:
        if best>.72:
            f=math.exp(-((r-hr-.050)/.0095)**2)+math.exp(-((r-hr-.088)/.0095)**2)
            s+=.013*f
            if hr<.285:
                for j in range(20):
                    if V[j,0]*n[0]+V[j,1]*n[1]+V[j,2]*n[2]>.78:
                        ax=V[j,0]-n[0]*.7947;ay=V[j,1]-n[1]*.7947;az=V[j,2]-n[2]*.7947; t=.70
                        rr=math.sqrt((px-ax*t)**2+(py-ay*t)**2+(pz-az*t)**2)
                        s+=.010*math.exp(-((rr-.040)/.008)**2)+.010*math.exp(-(rr/.010)**2)
    # knobs
    for j in range(20):
        a=V[j]; t=x*a[0]+y*a[1]+z*a[2]
        if t<.8: continue
        w=1+.05*math.sin(j*7.3); dx=x-a[0]*1.125;dy=y-a[1]*1.125;dz=z-a[2]*1.125
        # slightly squashed, uneven spheres
        dd=math.sqrt(dx*dx+dy*dy+dz*dz)-.112*w-.004*math.sin(dx*21+j)*math.cos(dy*17+j*2)
        rx=x-a[0]*t;ry=y-a[1]*t;rz=z-a[2]*t; c=max(math.sqrt(rx*rx+ry*ry+rz*rz)-.056,abs(t-1.03)-.09)
        s=smin(s,smin(dd,c,.03),.045)
    s+=(vn(x*3.1+5,y*3.1,z*3.1)-.5)*.016
    if det:
        s+=(vn(x*11,y*11+3,z*11)-.5)*.007+(vn(x*29,y*29,z*29+9)-.5)*.0035
        p=vn(x*17+40,y*17,z*17); 
        if p>.80: s+=(p-.80)*.05    # casting pits
    return s
@njit(parallel=True,cache=True)
def grid(o,h,n,N,V,hol,det):
    out=np.empty((n[0],n[1],n[2]),np.float32)
    for i in prange(n[0]):
        for j in range(n[1]):
            for k in range(n[2]): out[i,j,k]=sd(o[0]+i*h,o[1]+j*h,o[2]+k*h,N,V,hol,det)
    return out
@njit(parallel=True,cache=True)
def shade(P,N,V,hol,det,e):
    m=len(P); nr=np.empty((m,3),np.float32); ao=np.empty((m,2),np.float32)
    for i in prange(m):
        x,y,z=P[i,0],P[i,1],P[i,2]; g=np.empty(3)
        g[0]=sd(x+e,y,z,N,V,hol,det)-sd(x-e,y,z,N,V,hol,det); g[1]=sd(x,y+e,z,N,V,hol,det)-sd(x,y-e,z,N,V,hol,det); g[2]=sd(x,y,z+e,N,V,hol,det)-sd(x,y,z-e,N,V,hol,det)
        g/=max(1e-9,math.sqrt(g[0]**2+g[1]**2+g[2]**2)); nr[i,0]=g[0];nr[i,1]=g[1];nr[i,2]=g[2]
        o=0.;w=1.;W=0.
        for t in (.03,.07,.14,.26,.42):
            q=sd(x+g[0]*t,y+g[1]*t,z+g[2]*t,N,V,hol,False); o+=w*min(1.,max(0.,q/t)); W+=w; w*=.8
        ao[i,0]=o/W
        # curvature: convex > 0 , groove < 0
        r=.022; q=0.
        for a in range(3):
            for sg in (-1.,1.):
                u=np.zeros(3); u[a]=sg*r; q+=sd(x+u[0],y+u[1],z+u[2],N,V,hol,det)
        ao[i,1]=max(-1.,min(1.,q/6/.006))
    return nr,ao
def mesh(hol,res,det=True):
    b=1.27; h=2*b/res; n=np.array([res+1]*3); hol=np.array(hol,float)
    f=grid(np.array([-b]*3),h,n,N,V,hol,det)
    v,t,_,_=marching_cubes(f,0.); v=v*h-b; t=t[:,::-1] if False else t
    nr,ao=shade(v.astype(float),N,V,hol,det,max(.003,h*.6))
    # winding: face normal along gradient
    a,b_,c=v[t[:,0]],v[t[:,1]],v[t[:,2]]; fn=np.cross(b_-a,c-a)
    if (fn*nr[t[:,0]]).sum()<0: t=t[:,::-1]
    return v.astype(np.float32),nr,ao,t.astype(np.uint32)
# --- soil: a clod around the lower half, broken in crooked pieces
@njit(cache=True)
def soil(x,y,z,N):
    r=math.sqrt(x*x+y*y+z*z); lump=(vn(x*2.1+9,y*2.1,z*2.1)-.5)*.30+(vn(x*6,y*6+2,z*6)-.5)*.10+(vn(x*17,y*17,z*17+5)-.5)*.035+(vn(x*41,y*41,z*41+5)-.5)*.014
    wide=.42*math.exp(-((y+1.05)/.30)**2)          # heap at the foot
    d=r-(1.30+wide)+lump
    top=y*.86-.42*x+.20*z-(.10)+ (vn(x*1.7+3,y*1.7,z*1.7+8)-.5)*.75+lump*.6   # tilted broken edge
    d=smax(d,top,.10); d=max(d,-1.02-y)
    q=-9.
    for i in range(12): q=max(q,N[i,0]*x+N[i,1]*y+N[i,2]*z)
    return max(d,-(q-.80))
@njit(parallel=True,cache=True)
def cell(o,h,n,N,S,c):
    out=np.empty((n[0],n[1],n[2]),np.float32); m=len(S)
    for i in prange(n[0]):
        for j in range(n[1]):
            for k in range(n[2]):
                x=o[0]+i*h;y=o[1]+j*h;z=o[2]+k*h
                wx=x+(vn(x*4,y*4,z*4)-.5)*.22;wy=y+(vn(x*4+7,y*4,z*4)-.5)*.22;wz=z+(vn(x*4,y*4+7,z*4)-.5)*.22
                me=math.sqrt((wx-S[c,0])**2+(wy-S[c,1])**2+(wz-S[c,2])**2); d2=9.
                for q in range(m):
                    if q!=c: d2=min(d2,math.sqrt((wx-S[q,0])**2+(wy-S[q,1])**2+(wz-S[q,2])**2))
                crack=.010+.022*vn(x*3+1,y*3,z*3)
                out[i,j,k]=smax(soil(x,y,z,N),(me-d2)*.5+crack,.03)
    return out
@njit(parallel=True,cache=True)
def cellpt(P,N,S,c,e):
    m=len(P); nr=np.empty((m,3),np.float32)
    return nr
def main():
    os.makedirs(G,exist_ok=True); blob=[]; meta={}; off=0
    def put(name,v,nr,ao,t,extra=None):
        nonlocal off
        a=np.concatenate([v,nr,ao],1).astype(np.float32); meta[name]=dict(v=off,nv=len(a),i=off+a.nbytes,ni=t.size,**(extra or {})); blob.append(a.tobytes()); blob.append(t.astype(np.uint32).tobytes()); off+=a.nbytes+t.size*4
    T=time.time()
    for name,var,res,det in [("hero",0,360,True),("shadow",0,120,False),("m1",1,200,True),("m2",2,200,True)]+[(f"n{i}",i,112,True) for i in range(4)]+[(f"f{i}",i,52,False) for i in range(4)]:
        m=mesh(VARIANTS[var],res,det); put(name,*m); print(name,len(m[0]),len(m[3]),f"{time.time()-T:.0f}s",flush=True)
    rng=np.random.default_rng(4); M=46; S=[]
    k=0
    while len(S)<M:   # seeds spread over the clod
        u=rng.normal(size=3);u/=np.linalg.norm(u); p=u*rng.uniform(1.0,1.45); p[1]=max(p[1],-1.0)
        if soil(*p,N)<.12 and all(np.linalg.norm(p-s)>.36-.0002*k for s in S): S.append(p)
        k+=1
    S=np.array(S); h=.021; pieces=0
    for c in range(M):
        lo=S[c]-.95; lo[1]=max(lo[1],-1.06); n=np.ceil((S[c]+.95-lo)/h).astype(int)+1
        f=cell(lo,h,n,N,S,c)
        f[[0,-1]]=1;f[:,[0,-1]]=1;f[:,:,[0,-1]]=1
        if f.min()>-.01: continue
        v,t,nn,_=marching_cubes(f,0.); v=v*h+lo
        g=np.stack(np.gradient(f),-1); from scipy.ndimage import map_coordinates
        cc=((v-lo)/h).T; nr=np.stack([map_coordinates(g[...,q],cc,order=1) for q in range(3)],1); nr/=np.maximum(1e-9,np.linalg.norm(nr,axis=1,keepdims=True))
        a,b_,c_=v[t[:,0]],v[t[:,1]],v[t[:,2]]
        if (np.cross(b_-a,c_-a)*nr[t[:,0]]).sum()<0: t=t[:,::-1]
        o=v.mean(0); ao=np.zeros((len(v),2),np.float32); ao[:,0]=1
        put(f"s{pieces}",(v-o).astype(np.float32),nr,ao,t,dict(o=o.tolist())); pieces+=1
    print("soil pieces",pieces,f"{time.time()-T:.0f}s"); meta["soil"]=pieces; meta["V"]=V.tolist(); meta["N"]=N.tolist(); meta["holes"]=VARIANTS[0]
    open(G+"/dod.bin","wb").write(b"".join(blob)); json.dump(meta,open(G+"/dod.json","w")); print(off/1e6,"MB")
if __name__=="__main__": main()
