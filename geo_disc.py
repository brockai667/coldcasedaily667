"""Nebra sky disc as our own model (positions measured by hand on a CC0 photo; the photo itself is not used). -> web/geo/disc.bin/json
python -X utf8 geo_disc.py"""
import numpy as np, json, os, math, time
os.environ.setdefault("NUMBA_NUM_THREADS","4")
from numba import njit, prange
from skimage.measure import marching_cubes
from geo import vn, smax, G
C=(450.,440.); R=398.
def u(p): return ((p[0]-C[0])/R,(C[1]-p[1])/R)
DOTS=[(443,99),(538,127),(262,165),(393,169),(199,232),(331,252),(475,239),(536,208),(520,249),(575,256),(481,284),(564,296),(521,315),(686,215),(191,355),(123,447),(546,418),(636,392),(534,525),(187,531),(183,631),(297,618),(421,615),(529,654),(641,659),(727,607),(267,702),(380,719),(458,731),(571,739),(794,300),(782,545)]
def circ(a,b,c):
    (x1,y1),(x2,y2),(x3,y3)=a,b,c; A=np.array([[x2-x1,y2-y1],[x3-x1,y3-y1]])*2.; B=np.array([x2*x2+y2*y2-x1*x1-y1*y1,x3*x3+y3*y3-x1*x1-y1*y1]); o=np.linalg.solve(A,B); return o[0],o[1],math.hypot(x1-o[0],y1-o[1])
tip=[u((658,268)),u((578,581))]; CO=circ(tip[0],u((769,420)),tip[1]); CI=circ(tip[0],u((694,430)),tip[1])
AI=circ(u((712,188)),u((793,430)),u((732,668))); BO=circ(u((285,658)),u((470,824)),u((660,697))); BI=circ(u((312,655)),u((465,790)),u((640,690)))
PR=np.array([*CO,*CI,*AI,*BO,*BI])
@njit(cache=True)
def d2(k,x,y,P,cx,cy):
    # 2D distance fields of the parts
    if k==0: # the disc with an uneven, damaged rim
        a=math.atan2(y,x); r=math.sqrt(x*x+y*y); e=1.0+.010*(vn(a*3+20,1.,2.)-.5)+.012*(vn(a*14+90,4.,2.)-.5)
        q=max(0.,1-abs(a-2.55)/.42); e-=.055*q*(.4+vn(a*22+50,7.,1.)); q=max(0.,1-abs(a-1.455)/.018); e-=.05*q
        return r-e
    if k==1 or k==2: return math.sqrt((x-cx)**2+(y-cy)**2)-(.314 if k==1 else .0335)*(1+.025*(vn(x*9+cx*50,y*9+cy*50,3.)-.5)*2)
    if k==3: return smax(math.sqrt((x-P[0])**2+(y-P[1])**2)-P[2],P[5]-math.sqrt((x-P[3])**2+(y-P[4])**2),.02)
    if k==4: # band on the right edge, spans 82 degrees
        a=math.atan2(y,x)-.02; r=math.sqrt(x*x+y*y); return smax(smax(r-.972,P[8]-math.sqrt((x-P[6])**2+(y-P[7])**2),.02),(abs(a)-math.radians(41))*r,.02)
    r=math.sqrt((x-P[9])**2+(y-P[10])**2); q=math.sqrt((x-P[12])**2+(y-P[13])**2); e=smax(r-P[11],P[14]-q,.015)
    a=math.atan2(x-P[9],-(y-P[10])); return smax(e,(abs(a-.045)-1.02)*r,.015)
@njit(cache=True)
def sdf(k,x,y,z,P,cx,cy):
    if k==0:
        bend=.030*(x*x-.3)+.012*y; z=z-bend*.6
        d=smax(d2(0,x,y,P,0.,0.),abs(z)-.020,.022); X=x*.80+y*.60;Y=y*.80-x*.60;d+=(vn(x*2.4+3,y*2.4,1.3)-.5)*.010+(vn(X*11,Y*11,2.5)-.5)*.0040+(vn(x*27+Y*9,y*27-X*9,1.7)-.5)*.0026; p=vn(X*19+4+.8*vn(x*31,y*31,3.),Y*19+.8*vn(x*31+5,y*31,4.),3.5)*.6+vn(x*41,y*41,6.5)*.4
        return d+(max(0.,p-.66)*.045)
    bend=.030*(x*x-.3)+.012*y; z=z-bend*.6-.0235
    d=smax(d2(k,x,y,P,cx,cy)*.9,abs(z)-.011,.012); d+=(vn(x*13+7+y*5,y*13-x*5,1.)-.5)*.0040+(vn(x*34-y*20,y*34+x*20,1.)-.5)*.0016
    if k==5:   # two engraved lines along the curve
        q=math.sqrt((x-P[12])**2+(y-P[13])**2)-P[14]
        for f in(.022,.050): d+=.006*math.exp(-((q-f)/.005)**2)
    return d
@njit(parallel=True,cache=True)
def grid(k,o,h,n,P,cx,cy):
    f=np.empty((n[0],n[1],n[2]),np.float32)
    for i in prange(n[0]):
        for j in range(n[1]):
            for q in range(n[2]): f[i,j,q]=sdf(k,o[0]+i*h,o[1]+j*h,o[2]+q*h*.6,P,cx,cy)
    return f
@njit(parallel=True,cache=True)
def shade(k,V,P,cx,cy,e):
    m=len(V); nr=np.empty((m,3),np.float32); ao=np.empty((m,2),np.float32)
    for i in prange(m):
        x,y,z=V[i]; a=sdf(k,x+e,y,z,P,cx,cy)-sdf(k,x-e,y,z,P,cx,cy);b=sdf(k,x,y+e,z,P,cx,cy)-sdf(k,x,y-e,z,P,cx,cy);c=sdf(k,x,y,z+e,P,cx,cy)-sdf(k,x,y,z-e,P,cx,cy)
        l=max(1e-9,math.sqrt(a*a+b*b+c*c)); nr[i,0]=a/l;nr[i,1]=b/l;nr[i,2]=c/l; r=.018
        q=(sdf(k,x+r,y,z,P,cx,cy)+sdf(k,x-r,y,z,P,cx,cy)+sdf(k,x,y+r,z,P,cx,cy)+sdf(k,x,y-r,z,P,cx,cy)+sdf(k,x,y,z+r,P,cx,cy)+sdf(k,x,y,z-r,P,cx,cy))/6/.004; ao[i,1]=max(-1.,min(1.,q)); ao[i,0]=1.
    return nr,ao
def main():
    blob=[];meta={};off=0;T=time.time()
    def add(name,k,box,h,cx=0.,cy=0.):
        nonlocal off
        lo=np.array(box[0]);n=np.array([int((box[1][0]-lo[0])/h)+2,int((box[1][1]-lo[1])/h)+2,int((box[1][2]-lo[2])/h/.6)+2]); f=grid(k,lo,h,n,PR,cx,cy); v,t,_,_=marching_cubes(f,0.); v=v*np.array([h,h,h*.6])+lo
        nr,ao=shade(k,v.astype(float),PR,cx,cy,.0025); a,b,c=v[t[:,0]],v[t[:,1]],v[t[:,2]]
        if (np.cross(b-a,c-a)*nr[t[:,0]]).sum()<0: t=t[:,::-1]
        o=[cx,cy,0]; a=np.concatenate([v-np.array(o),nr,ao],1).astype(np.float32); meta[name]=dict(v=off,nv=len(a),i=off+a.nbytes,ni=t.size,o=o); blob.append(a.tobytes());blob.append(t.astype(np.uint32).tobytes());off+=a.nbytes+t.size*4; print(name,len(a),f"{time.time()-T:.0f}s",flush=True)
    add("disc",0,((-1.05,-1.05,-.08),(1.05,1.05,.09)),.0058); add("discS",0,((-1.05,-1.05,-.08),(1.05,1.05,.09)),.016)
    s=u((343,446)); add("sun",1,((s[0]-.35,s[1]-.35,-.04),(s[0]+.35,s[1]+.35,.09)),.0055,*s)
    add("crescent",3,((.25,-.42,-.04),(.85,.5,.09)),.0055); add("arcR",4,((.5,-.75,-.04),(1.02,.75,.10)),.0055); add("boat",5,((-.5,-1.0,-.04),(.6,-.5,.09)),.0050)
    for i,p in enumerate(DOTS): p=u(p); add(f"dot{i}",2,((p[0]-.05,p[1]-.05,-.04),(p[0]+.05,p[1]+.05,.10)),.0045,*p)
    meta["dots"]=len(DOTS); open(G+"/disc.bin","wb").write(b"".join(blob)); json.dump(meta,open(G+"/disc.json","w")); print(off/1e6,"MB")
if __name__=="__main__": main()
