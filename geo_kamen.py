"""Meshes of ep07 (Viking sunstone) -> web-kamen/geo/kamen.json + kamen.bin
Crystal: a calcite cleavage rhomb with its real angles (every face corner 101.9 or 78.1 degrees, optic axis 44.6 degrees from each face normal).
It is meshed in its own skew axes, so the faces stay perfectly flat and every cleavage step or chip runs parallel to an edge, as in the real mineral.
Origin of the crystal = middle, board = middle of its underside. One unit is the crystal's long edge. python -X utf8 geo_kamen.py"""
import numpy as np, json, os, math, time
os.environ.setdefault("NUMBA_NUM_THREADS","3")
from numba import njit, prange
from skimage.measure import marching_cubes
from scipy.ndimage import gaussian_filter, map_coordinates
from geo import vn, smax, smin
H=os.path.dirname(os.path.abspath(__file__)); G=H+"/web-kamen/geo"
# --- crystal axes: a and b lie flat and open towards +z, c leans back over -z
CA=math.cos(math.radians(101.92)); ha=math.radians(101.92/2); a=np.array([-math.sin(ha),0,math.cos(ha)]); b=np.array([math.sin(ha),0,math.cos(ha)])
q=CA/(1+CA); c=q*(a+b); c[1]=math.sqrt(1-c@c); E=np.stack([a,b,c],1); L=np.array([1.0,.86,1.15]); M=E*(L/2)                  # local = M * uvw, uvw in -1..1
FN=np.linalg.inv(E).T; FN/=np.linalg.norm(FN,axis=0); HT=np.array([FN[:,i]@M[:,i] for i in range(3)])                        # face normals, half thickness
AX=(a+b+c)/np.linalg.norm(a+b+c); print("angle between optic axis and face normals",*np.round(np.degrees(np.arccos(AX@FN)),2),"thickness",np.round(2*HT,3))
R=np.random.default_rng(7)
# solid = union of ADD minus union of CUT, all boxes in uvw: u0 u1 v0 v1 w0 w1
ADD=np.array([(-.978,.972,-.980,.975,-1,.966),(-1,.44,-.60,1,-.97,1.0),(-.45,.70,-.98,.52,-.9,.984),(-.9,1,-.30,.62,-1,.30),(-.5,1.006,.05,.55,-.4,.92),(-1,.2,-1,-.2,-.55,.60),(-.62,.88,.3,1.004,-1,-.12),(-1.004,-.2,-.7,.9,.1,.8),(-.2,.86,-1.004,.1,-.98,.1)])
CUT=[(.80,2,.72,2,.86,2),(.90,2,.60,2,.93,2),(-2,-.86,.80,2,.90,2),(.70,2,-2,-.90,.88,2),(-2,-.90,-2,-.78,-2,-.80),(.84,2,.80,2,-2,-.90),(-2,-.93,.10,.36,.92,2),(.30,.52,-2,-.955,.94,2)]
for _ in range(150):                                                              # small chips along the twelve edges
    k=R.integers(3); o=[i for i in range(3) if i!=k]; s=R.choice([-1,1],2); p=R.uniform(-1,1); w=.012+.085*R.random()**2.2; bx=[0]*6; bx[2*k],bx[2*k+1]=p-w,p+w*R.uniform(.5,1.5)
    for i,sg in zip(o,s): d=1-(.018+.060*R.random()**2.4); bx[2*i],bx[2*i+1]=(d,2) if sg>0 else (-2,-d)
    CUT.append(tuple(bx))
CUT=np.array(CUT,float)
@njit(cache=True)
def box(u,v,w,B,h):
    m=-9.; n=-9.; ax=0
    for i in range(3):
        x=(u,v,w)[i]; e=max(B[2*i]-x,x-B[2*i+1])*h[i]
        if e>m: n=m; m=e; ax=i
        elif e>n: n=e
    k=.010; t=max(k-(m-n),0.)/k; return m+t*t*k*.25
@njit(cache=True)
def rh(u,v,w,ADD,CUT,h):
    f=9.
    for i in range(len(ADD)): f=min(f,box(u,v,w,ADD[i],h))
    g=9.
    for i in range(len(CUT)): g=min(g,box(u,v,w,CUT[i],h))
    k=.006; t=max(k-abs(f+g),0.)/k; return max(f,-g)+t*t*k*.25,g
@njit(parallel=True,cache=True)
def rgrid(U,V,W,ADD,CUT,h):
    f=np.empty((len(U),len(V),len(W)),np.float32)
    for i in prange(len(U)):
        for j in range(len(V)):
            for k in range(len(W)): f[i,j,k]=rh(U[i],V[j],W[k],ADD,CUT,h)[0]
    return f
@njit(parallel=True,cache=True)
def rattr(p,ADD,CUT,h):
    """gradient in uvw, chip flag, distance to the nearest outer edge"""
    n=np.empty((len(p),3));k=np.empty((len(p),4),np.float32); e=.002
    for i in prange(len(p)):
        u,v,w=p[i]; f,g=rh(u,v,w,ADD,CUT,h)
        n[i,0]=(rh(u+e,v,w,ADD,CUT,h)[0]-rh(u-e,v,w,ADD,CUT,h)[0]); n[i,1]=(rh(u,v+e,w,ADD,CUT,h)[0]-rh(u,v-e,w,ADD,CUT,h)[0]); n[i,2]=(rh(u,v,w+e,ADD,CUT,h)[0]-rh(u,v,w-e,ADD,CUT,h)[0])
        s=sorted([(1-abs(u))*h[0],(1-abs(v))*h[1],(1-abs(w))*h[2]]); k[i,1]=min(1.,max(0.,s[1])/.10); k[i,2]=1. if g<.004 else 0.; k[i,3]=0.
    return n,k
# --- wood, iron, brass
@njit(cache=True)
def N(x,y,z,f,s): return vn(x*f+s,y*f+s*1.7,z*f-s)-.5
@njit(cache=True)
def board(x,y,z):
    """hewn plank, 2.15 x .15 x 1.74, underside at y=0; worn edges, one broken corner, a drying crack"""
    e=N(x,y,z,1.3,3.)*.030+N(x*.35,y,z,7.,5.)*.012+N(x*.25,y,z,23.,2.)*.0045
    yy=y-.075-.010*math.cos(z*1.9)-.006*x*z; d=smax(abs(yy)-.072-N(x*.5,y,z,2.2,8.)*.010-N(x*.2,y,z,11.,1.)*.0022,smax(abs(z)-.855-.6*e-.010*math.sin(x*2.3),abs(x)-1.062-1.6*e-N(x,y*6,z*5,9.,4.)*.030,.030),.034)
    k=(x-.955)*.72+(z-.700)*.69+N(x,y,z,6.,2.)*.10+N(x,y,z*3,19.,3.)*.05; d=smax(d,k,.02)
    cx=-1.09+.0; w=.013*max(0.,1-(x-cx)/.52); d=smax(d,w-abs(z-.335-.025*math.sin(x*7.)-N(x,0.,0.,14.,6.)*.02),.010); return d
@njit(cache=True)
def seg(px,pz,ax,az,bx,bz):
    dx=bx-ax;dz=bz-az; t=min(1.,max(0.,((px-ax)*dx+(pz-az)*dz)/(dx*dx+dz*dz+1e-12))); return math.hypot(px-ax-t*dx,pz-az-t*dz),t
PRF=np.array([(-2.35,.0),(-2.30,.13),(-2.18,.155),(-2.06,.11),(-2.0,.13),(-1.97,.40),(-1.86,.475),(-1.80,.44),(-1.0,.415),(-.97,.455),(-.90,.455),(-.87,.40),(.12,.355),(.15,.392),(.22,.392),(.25,.340),(1.62,.265),(1.66,.300),(1.71,.300),(1.74,.268),(1.92,.330),(2.02,.345),(2.10,.325),(2.13,.27),(2.4,.27)])
@njit(cache=True)
def prof(z,P):
    if z<=P[0,0]: return 0.
    for i in range(1,len(P)):
        if z<P[i,0]: t=(z-P[i-1,0])/(P[i,0]-P[i-1,0]); return P[i-1,1]*(1-t)+P[i,1]*t
    return P[-1,1]
@njit(cache=True)
def cannon(x,y,z,P):
    """cast iron gun, muzzle towards +z, eaten and crusted by the sea"""
    r=math.sqrt(x*x+y*y)+1e-9; d=smax((r-prof(z,P))*.85,max(z-2.10,-2.34-z),.03); d=smax(d,-max(r-.150,1.35-z),.02)
    t=math.sqrt(y*y+(z+.16)**2)-.125; d=smin(d,max(t,abs(x)-.60),.03)
    cr=max(0.,vn(x*2.3+3,y*2.3,z*1.4)-.50); return d+N(x,y,z,3.,2.)*.030+N(x,y,z,9.,5.)*.022+N(x,y,z,24.,4.)*.011-.13*cr*vn(x*8.,y*8.+3,z*8.)
@njit(cache=True)
def divid(x,y,z):
    """brass dividers lying flat (y up): hinge at z=-.62, points at z=+.86"""
    d=9.
    for s in(-1.,1.):
        q,t=seg(x,z,s*.045,-.60,s*.40,.86); w=.062*(1-t)+.012; e=smax(q-w,abs(y-.0)-.040*(1-.65*t),.012); d=min(d,e)
        q2,_=seg(x,z,s*.12,-.28,s*.146,-.17); d=min(d,smax(q2-.074,abs(y)-.046,.012))                                  # a collar on every leg
    r=math.hypot(x,z+.64); d=smin(d,smax(r-.125,abs(y)-.060,.016),.012); d=smax(d,-(max(r-.034,.040-abs(y))),.006); d=smin(d,smax(r-.040,abs(y)-.078,.012),.004)
    k,_=seg(x,z,0.,-.78,0.,-.92); d=smin(d,smax(k-.040,abs(y)-.034,.02),.02); return d+N(x,y,z,8.,2.)*.006+N(x,y,z,25.,2.)*.0032
@njit(parallel=True,cache=True)
def vol(k,X,Y,Z,P):
    f=np.empty((len(X),len(Y),len(Z)),np.float32)
    for i in prange(len(X)):
        for j in range(len(Y)):
            for q in range(len(Z)): x=X[i];y=Y[j];z=Z[q]; f[i,j,q]=board(x,y,z) if k==0 else cannon(x,y,z,P) if k==1 else divid(x,y,z)
    return f
@njit(parallel=True,cache=True)
def occl(v,n,f,o,h,far):
    r=np.empty(len(v),np.float32); a,b,c=f.shape
    for i in prange(len(v)):
        s=0.
        for k in range(32):
            u=(k+.5)/32; t=k*2.399963; z=math.sqrt(1-u);q=math.sqrt(u); x_=q*math.cos(t);y_=q*math.sin(t); nx,ny,nz=n[i]
            sg=1. if nz>=0 else -1.; A=-1/(sg+nz); B=nx*ny*A
            dx=x_*(1+sg*nx*nx*A)+y_*B+z*nx; dy=x_*sg*B+y_*(sg+ny*ny*A)+z*ny; dz=-x_*sg*nx-y_*ny+z*nz; hit=0.
            for m in range(1,14):
                l=.02+far*(m/13.)**1.5; I=int((v[i,0]+dx*l-o[0])/h+.5);J=int((v[i,1]+dy*l-o[1])/h+.5);K=int((v[i,2]+dz*l-o[2])/h+.5)
                if I<0 or J<0 or K<0 or I>=a or J>=b or K>=c: break
                if f[I,J,K]<0: hit=1.; break
            s+=hit
        r[i]=1-s/32
    return r
def tomesh(f,o,h,crv):
    p,t,_,_=marching_cubes(f,0.); g=np.stack(np.gradient(f,h),-1); n=np.stack([map_coordinates(g[...,q],p.T,order=1) for q in range(3)],1); n/=np.maximum(1e-9,np.linalg.norm(n,axis=1,keepdims=True))
    cv=map_coordinates(gaussian_filter(f,2.2)-f,p.T,order=1); cv=np.clip(cv/crv,-1,1); v=p*h+np.array(o); A,B_,C=v[t[:,0]],v[t[:,1]],v[t[:,2]]
    if (np.cross(B_-A,C-A)*n[t[:,0]]).sum()<0: t=t[:,::-1]
    return v.astype(np.float32),n.astype(np.float32),cv.astype(np.float32),t.astype(np.uint32)
@njit(parallel=True,cache=True)
def sand(X,Z,o):
    for i in prange(len(X)):
        for j in range(len(Z)):
            x=X[i];z=Z[j]; q=x*.80+z*.60+.55*N(x,0.,z,.55,3.)+.20*N(x,0.,z,1.6,5.); a=.6+.8*vn(x*.4+7.,1.,z*.4)
            s=.5+.5*math.sin(q*9.5); y=.034*a*(s**1.6-.35)+.16*N(x,0.,z,.42,9.)+.028*N(x,0.,z,2.4,1.)+.010*N(x,0.,z,8.,1.)
            r=math.hypot((x+1.15)*.75,z+2.9); y+=.30*math.exp(-(r/1.5)**2)                                                 # heaped against the gun
            f=math.exp(-(math.hypot(x,z)/.55)**2); y=y*(1-.75*f)+.020*math.exp(-((math.hypot(x,z)-.78)/.16)**2)                 # hollow round the crystal
            o[i,j]=y
    return o
def main():
    os.makedirs(G,exist_ok=True); blob=[];meta={};off=0;T=time.time()
    def put(name,v,n,k,t,**ex):
        nonlocal off
        A=np.concatenate([v,n,k],1).astype(np.float32); meta[name]=dict(v=off,nv=len(A),i=off+A.nbytes,ni=int(t.size),**ex); blob.append(A.tobytes()); blob.append(t.astype(np.uint32).tobytes()); off+=A.nbytes+t.size*4; print(name,len(v),t.size//3,f"{time.time()-T:.0f}s",flush=True)
    s=.0085; ax=[np.arange(-1.05,1.05+1e-9,s/HT[i]) for i in range(3)]; f=rgrid(*ax,ADD,CUT,HT); p,t,_,_=marching_cubes(f,0.); p=np.stack([ax[i][0]+p[:,i]*(ax[i][1]-ax[i][0]) for i in range(3)],1)
    n,k=rattr(p,ADD,CUT,HT); qn=np.abs(n/HT); k[:,0]=1-np.clip((qn.max(1)/np.linalg.norm(qn,axis=1)-.90)/.0995,0,1); v=p@M.T; n=n@np.linalg.inv(M); n/=np.linalg.norm(n,axis=1,keepdims=True)
    if (np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]])*n[t[:,0]]).sum()<0: t=t[:,::-1]
    put("crystal",v,n,k,t); print("  low point",v[:,1].min().round(4),"high",v[:,1].max().round(4),"width",np.ptp(v,0).round(3))
    for kk,name,h,lo,hi,far,crv in((0,"board",.0095,(-1.20,-.04,-1.0),(1.20,.24,1.0),.14,.006),(1,"cannon",.022,(-.75,-.66,-2.5),(.75,.66,2.3),.5,.014),(2,"divid",.0085,(-.60,-.12,-1.02),(.60,.12,.95),.12,.004)):
        X,Y,Z=[np.arange(lo[i],hi[i],h) for i in range(3)]; f=vol(kk,X,Y,Z,PRF); v,n,cv,t=tomesh(f,(X[0],Y[0],Z[0]),h,crv); ao=occl(v,n,f,np.array([X[0],Y[0],Z[0]]),h,far)
        put(name,v,n,np.stack([ao,cv,np.ones(len(v)),np.ones(len(v))],1),t)
    X=np.concatenate([np.linspace(-14,-4,90,endpoint=False),np.linspace(-4,4,300,endpoint=False),np.linspace(4,14,90)]);Z=np.concatenate([np.linspace(-26,-6,110,endpoint=False),np.linspace(-6,4.5,380)]); y=sand(X,Z,np.zeros((len(X),len(Z))))
    gx=np.gradient(y,X,axis=0);gz=np.gradient(y,Z,axis=1); n=np.stack([-gx,np.ones_like(y),-gz],-1).reshape(-1,3); n/=np.linalg.norm(n,axis=1,keepdims=True); XX,ZZ=np.meshgrid(X,Z,indexing="ij"); v=np.stack([XX,y,ZZ],-1).reshape(-1,3)
    cv=np.clip((gaussian_filter(y,3)-y)/.02,-1,1).reshape(-1); k=np.stack([np.clip(1-.5*np.maximum(cv,0),0,1),-cv,np.ones(len(v)),np.ones(len(v))],1); m=len(Z); I,J=np.meshgrid(np.arange(len(X)-1),np.arange(m-1),indexing="ij"); q=(I*m+J).reshape(-1); t=np.concatenate([np.stack([q,q+1,q+m],1),np.stack([q+1,q+m+1,q+m],1)]); put("sand",v,n,k,t)
    meta.update(M=M.tolist(),Mi=np.linalg.inv(M).tolist(),FN=FN.T.tolist(),AX=AX.tolist(),HT=HT.tolist()); open(G+"/kamen.bin","wb").write(b"".join(blob)); json.dump(meta,open(G+"/kamen.json","w")); print(off/1e6,"MB",f"{time.time()-T:.0f}s")
if __name__=="__main__": main()
