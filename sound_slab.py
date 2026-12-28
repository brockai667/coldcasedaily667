"""Sounds of a slab-type episode (stone, ash, letters, fire), computed from the event times of the picture. make(ep,events,dur) -> tmp/epNN.mix.wav
Basic instruments and the mixing recipe are the ones of sound.py."""
import numpy as np, json, subprocess
from scipy.signal import fftconvolve
from sound import bp, T, ring, thud, rubble, whoosh, wood, SR, H
PENTA=[0,3,5,7,10,12,15,17,19,22,24]
def stone(f=820,d=.22,seed=1,hard=1.):
    """two stones touch: short noise and a few quickly damped, inharmonic tones"""
    t=T(d); r=np.random.default_rng(seed); o=bp(r.standard_normal(len(t)),700,6500)*np.exp(-t/.0045)*.9*hard
    for m,a,k in((1,1,.020),(1.71,.7,.013),(2.43,.5,.010),(3.9,.3,.006),(.42,.8,.030)): o=o+a*np.sin(2*np.pi*f*m*t+m)*np.exp(-t/k)
    return o*(1-np.exp(-t/.0004))*.5
def ember(f=294,d=1.0,seed=1):
    """a letter lights up: small stone tick, breath of flame, warm soft tone"""
    t=T(d); r=np.random.default_rng(seed); n=r.standard_normal(len(t)); tone=(np.sin(2*np.pi*f*t)+.35*np.sin(2*np.pi*2.003*f*t)*np.exp(-t/.16)+.14*np.sin(2*np.pi*3.99*f*t)*np.exp(-t/.05))*np.exp(-t/.30)*(1-np.exp(-t/.006))
    return tone*.55+bp(n,900,5200)*np.exp(-t/.05)*(1-np.exp(-t/.006))*.22+np.pad(stone(1500,.08,seed,.6)*.45,(0,len(t)-int(.08*SR)))
def grind(d=.8,seed=3):
    """stone bends and scrapes"""
    n=int(d*SR); r=np.random.default_rng(seed); t=np.linspace(0,1,n); a=np.abs(bp(r.standard_normal(n),6,38)); a/=a.max(); x=bp(r.standard_normal(n),70,900)*(.35+a)+bp(r.standard_normal(n),900,3800)*a**2*.5; return x*np.sin(np.pi*t)**.55*1.4
def rumble(d,seed=4,lo=24,hi=120):
    n=int(d*SR); r=np.random.default_rng(seed); w=np.interp(np.arange(n),np.linspace(0,n,int(d*5)+2),.55+.45*r.random(int(d*5)+2)); return (bp(r.standard_normal(n),lo,hi)*4+bp(r.standard_normal(n),hi,hi*4)*.8)*w
def fire(d,seed=6):
    """flames: breathing low roar, hiss, and dry crackles"""
    n=int(d*SR); r=np.random.default_rng(seed); w=np.interp(np.arange(n),np.linspace(0,n,int(d*14)+2),.45+.55*r.random(int(d*14)+2)); x=bp(r.standard_normal(n),45,420)*w*2.2+bp(r.standard_normal(n),500,2600)*w**2*.42
    for i in range(int(d*34)):
        j=r.integers(0,max(1,n-2400)); m=int(r.uniform(90,700)); x[j:j+m]+=bp(r.standard_normal(m),900,9000)*np.exp(-np.arange(m)/(m*.2))*r.random()**2.2*3.2
    return x
def swell(x,a=.3,b=.3):
    n=len(x); e=np.ones(n); i=int(a*SR); j=int(b*SR); e[:i]*=np.linspace(0,1,i)**1.5; e[n-j:]*=np.linspace(1,0,j)**1.5; return x*e
def make(ep,ev,dur):
    N=int(dur*SR); fx=np.zeros((N+4*SR,2)); r=np.random.default_rng(11)
    def put(x,t,g=1.,pan=0.):
        i=max(0,int(t*SR)); m=min(len(x),len(fx)-i); fx[i:i+m,0]+=x[:m]*g*np.sqrt(.5*(1-pan)); fx[i:i+m,1]+=x[:m]*g*np.sqrt(.5*(1+pan))
    A={}
    for e in ev: A.setdefault(e["do"],[]).append(e)
    note=lambda k,b=220: b*2**(PENTA[k%11]/12)
    # frame 0: a chisel blow on stone that still rings a little, so the loop has no hole
    put(stone(620,.3,2,1.2),0.,.75); put(thud(70,.5),0.,.45); put(rubble(.7,15,40),.01,.16)
    for q,e in enumerate(A.get("run",[])):
        l=e["line"]; st=e.get("step",.1); soft=.55 if e["t"]>dur-1 else 1.
        if l in("rows","diag","out","in","all"):
            for k in range({"rows":5,"diag":9,"out":3,"in":3,"all":1}[l]):
                x=e["t"]+k*st
                if l=="rows": put(ember(note(k,196),1.2,k),x,.42); put(ember(note(k+3,196),1.,k+9),x+.01,.22,.4); put(thud(64,.35),x,.34)
                else: put(ember(note(k,247),.8,k+3),x,.17*soft,-.5+k*.12); put(stone(900+90*k,.12,k),x,.22*soft,-.5+k*.12)
        else:
            for k in range(5): j=4-k if e.get("rev") else k; pan={"r":(j-2)*.3,"c":(int(l[1])-2)*.3}[l[0]]; put(ember(note(j+(5 if l[0]=="c" else 0),220),1.1,q*7+k),e["t"]+k*st,.36*soft,pan)
    for e in A.get("light",[]):
        if e.get("int",9)<.3: put(thud(48,1.2),e["t"]+.04,1.0); put(whoosh(.5,90,900,pk=.35,seed=21),e["t"],.55)          # the light goes out
    for e in A.get("set",[]):
        if e.get("up")==1: put(grind(.45,8),e["t"],.20); put(swell(sum(a*np.sin(2*np.pi*f*T(1.5)*(1+.0009*np.sin(5*T(1.5)))) for f,a in((330,1),(495,.6),(660,.4),(988,.2))),.6,.5),e["t"],.050)
        if e.get("up")==0: [put(stone(760+60*k,.2,k+40),e["t"]+.16+.035*k,.45,-.6+.3*k) for k in range(5)]
        if e.get("bend")==1: put(grind(e["dur"]+.25,12),e["t"]-.05,.62); put(thud(46,1.),e["t"]+e["dur"]*.86,.95); put(rubble(.9,9,80),e["t"]+e["dur"]*.8,.34)
        if e.get("roar") or e.get("cf",0)>9: d=e.get("roar") or e["dur"]; n=int((d+1.3)*SR); u=np.arange(n)/SR; env=np.where(u<d,(u/d)**2.4,np.exp(-(u-d)/.42)); put((rumble(d+1.3,5,28,170)*.9+bp(r.standard_normal(n),160,2400)*.9)*env,e["t"],.62)
        if e.get("copies")==1: [put(stone(420+37*((k*5)%9),.25,k+60),e["t"]+(.045*k+.45)/1.55*e["dur"],.42,(-.7,.7,-.3,.3)[k%4]) or put(thud(66,.25),e["t"]+(.045*k+.45)/1.55*e["dur"],.24) for k in range(14)]
        if e.get("copies")==0: put(whoosh(.5,160,2400,pk=.75,seed=61),e["t"],.36); put(thud(56,.6),e["t"]+e["dur"]*.9,.7); put(stone(520,.3,77),e["t"]+e["dur"]*.9,.6)
    for e in A.get("flakes",[]): put(swell(rumble(e["t1"]-e["t"],4),.5,.4),e["t"],.34); [put(rubble(.5,70+k,16),e["t"]+.3+.42*k,.16,(-.5,.5)[k%2]) for k in range(3)]
    for e in A.get("cross",[]):
        for k in range(25): put(stone(1000+45*(k*7%12),.12,k+80),e["t"]+.02*(k%5)+.03*(k//5),.15,-.7+.06*k)
        put(whoosh(.62,240,3400,pk=.72,seed=19),e["fm"]-.05,.40); put(ring(392,2.2,1.0,.6),e["fm"]+.44,.16); put(thud(58,.6),e["fm"]+.44,.55)
        for k,x in enumerate(e.get("land",[])): f=640*2**(PENTA[(k*3)%11]/12); put(ring(f,.8,.20,.8),x,.10,-.8+.064*k); put(stone(1300+60*(k%7),.12,k+120),x,.30,-.8+.064*k)
    for e in A.get("arm",[]):
        if e["w"]=="ao": [put(ember(f,1.4,5),e["t"]+.02*i,.20,p) for i,(f,p) in enumerate(((294,-.6),(440,.6)))]; continue
        for k in range(11): put(ember(note(k if e["w"]=="h" else 10-k,262),.9,k+30),e["t"]+.045*k,.20,(-.7+.14*k) if e["w"]=="h" else 0)
        put(ring(262 if e["w"]=="h" else 349,2.0,.9,.5),e["t"]+.42,.12)
    for e in A.get("swap",[]): put(whoosh(e["dur"]*.9,140,2000,pk=.5,seed=33),e["t"]+.05,.50); put(wood(190,.35),e["t"]+e["dur"]*.86,.70); put(thud(60,.4),e["t"]+e["dur"]*.86,.40)
    for e in A.get("burn",[]):
        for k in range(25): m=int(.20*SR); put(bp(r.standard_normal(m),1800,8200)*np.exp(-np.arange(m)/SR/.055),e["t"]+k*e["step"],.20,-.5+.25*(k%5))
        put(swell(fire(1.0,16)*.5,.2,.4),e["t"],.16)
    for e in A.get("fire",[]):
        d=e["t1"]-e["t"]; put(whoosh(.55,70,1100,pk=.55,seed=41),e["t"]-.05,.70); put(swell(fire(d+.25,6),.45,.30),e["t"],.36); n=int(1.5*SR); u=np.arange(n)/SR
        put(bp(r.standard_normal(n),1500,7600)*(np.exp(-u/.38)*(1-np.exp(-u/.05))),e["t1"]-.05,.42); put(whoosh(.45,60,700,pk=.25,seed=43),e["t1"]-.05,.70); put(thud(44,.8),e["t1"],.6)
    for e in A.get("throw",[]): put(whoosh(e["dur"],260,3000,pk=.6,seed=47),e["t"],.55); h=e["t"]+e["dur"]; put(wood(150,.4),h,.85); put(thud(52,.8),h,.95); put(fire(.7,18)*np.exp(-T(.7)/.22)[:int(.7*SR)],h,.70)
    for e in A.get("back",[]): put(thud(50,.7),e["t"]+.15,.55); put(stone(480,.3,91),e["t"]+.15,.45)
    for e in A.get("days",[]):
        s=(e["t1"]-e["t"])/e["n"]
        for k in range(e["n"]): put(whoosh(s*1.1,130,2100,pk=.5,seed=51+k),e["t"]+k*s,.46); [put(wood((880,660)[i%2],.07),e["t"]+k*s+i*s/4,.20) for i in range(4)]
    # room: small hall
    ir=np.stack([r.standard_normal(int(1.6*SR))*np.exp(-T(1.6)/.36) for _ in(0,1)],1); ir=np.stack([bp(ir[:,i],160,4800) for i in(0,1)],1); ir/=np.sqrt((ir**2).sum(0)); wet=np.stack([fftconvolve(fx[:,i],ir[:,i])[:len(fx)] for i in(0,1)],1); fxm=fx+.32*wet
    # low bed, whole number of waves in the film = the loop closes
    t=np.arange(N)/SR; bed=np.zeros((N,2)); lp=2*np.pi*round(dur*65.4)/dur
    for i,(m,a,dt) in enumerate(((.5,.8,0),(1,1,.13),(1,1,-.17),(1.5,.45,.09),(2,.30,.21),(2.4,.12,-.2),(3,.10,.3))):
        ph=(lp*m+2*np.pi*round(dt*dur)/dur)*t; ph=ph if abs((lp*m*dur/(2*np.pi))%1)<1e-6 else 2*np.pi*round(lp*m*dur/(2*np.pi))/dur*t; s=a*(np.sin(ph)+.25*np.sin(2*ph+1)+.12*np.sin(3*ph)); p=.5+.35*np.sin(i*2.1); bed[:,0]+=s*np.sqrt(1-p); bed[:,1]+=s*np.sqrt(p)
    k=round(dur*1.0); bed*=(.75+.25*np.cos(2*np.pi*k*t/dur)**2)[:,None]; bed+=bp(np.random.default_rng(2).standard_normal(N),150,1000)[:,None]*.35
    v=np.load(f"{H}/tmp/{ep}.voice.npy")[:N].astype(float); v=np.pad(v,(0,N-len(v))); v=bp(v,75,20001)
    e=np.sqrt(np.convolve(v*v,np.ones(960)/960,"same"))+1e-6; g=np.minimum(1,(.10/e))**.35; g=np.convolve(g,np.ones(960)/960,"same"); v=v*g; v=v+.18*bp(v,2500,9000); v/=np.sqrt((v[np.abs(v)>.01]**2).mean())
    duck=np.convolve(np.minimum(1,np.abs(v)/1.0),np.ones(4800)/4800,"same"); fxm=fxm[:N]*(1-.42*np.minimum(1,duck*1.6))[:,None]
    m=.125*v[:,None]+.33*fxm+.0085*bed; m=np.tanh(m*1.15)/1.15; m[-240:]*=np.linspace(1,.0,240)[:,None]
    raw=f"{H}/tmp/{ep}.raw.wav"; import scipy.io.wavfile as wf; wf.write(raw,SR,m.astype(np.float32))
    x=subprocess.run(["ffmpeg","-nostdin","-i",raw,"-af","loudnorm=I=-15:TP=-2.2:LRA=11:print_format=json","-f","null","-"],capture_output=True,text=True).stderr; j=json.loads(x[x.rindex("{"):x.rindex("}")+1])
    out=f"{H}/tmp/{ep}.mix.wav"; subprocess.run(["ffmpeg","-v","error","-y","-i",raw,"-af",f"loudnorm=I=-15:TP=-2.2:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true,alimiter=limit=.76:level=false,aresample=48000",out],check=True); return out
