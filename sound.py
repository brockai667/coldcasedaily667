"""Every sound is computed here from the event times of the picture. sound.make(ep) -> tmp/epNN.mix.wav"""
import numpy as np, json, os, sys, subprocess
from scipy.signal import butter, sosfilt, fftconvolve
H=os.path.dirname(os.path.abspath(__file__)); SR=48000
def bp(x,lo,hi,o=2):
    if lo<=20: return sosfilt(butter(o,hi/(SR/2),"low",output="sos"),x)
    if hi>=20000: return sosfilt(butter(o,lo/(SR/2),"high",output="sos"),x)
    return sosfilt(butter(o,[lo/(SR/2),hi/(SR/2)],"band",output="sos"),x)
def T(d): return np.arange(int(d*SR))/SR
def ring(f=410,d=2.6,dec=1.6,br=1.,rng=np.random.default_rng(1)):
    t=T(d); o=0
    for p,a,k in((1,1,1),(2.76,.62,.62),(5.4,.34,.36),(8.9,.16,.2),(1.006,.5,.95)): o=o+a*np.sin(2*np.pi*f*p*t+p)*np.exp(-t/(dec*k))*(br if p>2 else 1)
    n=rng.standard_normal(len(t))*np.exp(-t/.006); return o*(1-np.exp(-t/.0008))*.4+bp(n,1500,9000)*.35
def thud(f=55,d=.9): t=T(d); return np.sin(2*np.pi*np.cumsum(f+70*np.exp(-t/.028))/SR)*np.exp(-t/.20)*(1-np.exp(-t/.002))+bp(np.random.default_rng(3).standard_normal(len(t)),60,420)*np.exp(-t/.05)*.5
def rubble(d=1.3,seed=5,n=150,rev=False):
    r=np.random.default_rng(seed); o=np.zeros(int(d*SR)+SR//2)
    for i in range(n):
        x=d*r.random()**1.9; m=int((.012+.05*r.random()**2)*SR); s=r.standard_normal(m)*np.exp(-np.arange(m)/(m*.22)); s=bp(s,180+300*r.random(),900+3800*r.random()); j=int(x*SR); o[j:j+m]+=s*(.25+.9*r.random()**2)*np.exp(-x*1.1)
    b=r.standard_normal(len(o)); t=np.arange(len(o))/SR; o+=bp(b,50,700)*np.exp(-t/.16)*1.0+bp(b,700,5200)*np.exp(-t/.30)*.13
    return o[::-1] if rev else o
def whoosh(d=.42,lo=250,hi=2600,seed=7,pk=.6):
    r=np.random.default_rng(seed); n=int(d*SR); x=r.standard_normal(n); t=np.linspace(0,1,n); e=np.where(t<pk,(t/pk)**2.2,((1-t)/(1-pk))**1.6); a=bp(x,lo,hi*.45); b=bp(x,lo*2.5,hi); return (a*(1-e)+b*e)*e
def wood(f=310,d=.3): t=T(d); return (np.sin(2*np.pi*f*t)*np.exp(-t/.030)+.6*np.sin(2*np.pi*f*2.43*t)*np.exp(-t/.016)+.35*np.sin(2*np.pi*f*.52*t)*np.exp(-t/.05))
def pluck(f=196,d=1.1):
    n=int(SR/f); r=np.random.default_rng(8); b=bp(r.standard_normal(n),200,6000); o=np.empty(int(d*SR)); y=b.copy()
    for i in range(len(o)): o[i]=y[i%n]; y[i%n]=.4965*(y[i%n]+y[(i+1)%n])
    return o/np.abs(o).max()
def make(ep,ev,dur):
    N=int(dur*SR); fx=np.zeros((N+4*SR,2)); dry=np.zeros((N+4*SR,2))
    def put(x,t,g=1.,pan=0.,b=None):
        b=fx if b is None else b; i=max(0,int(t*SR)); b[i:i+len(x),0]+=x[:len(b)-i]*g*np.sqrt(.5*(1-pan)); b[i:i+len(x),1]+=x[:len(b)-i]*g*np.sqrt(.5*(1+pan))
    A={}
    for e in ev: A.setdefault(e["do"],[]).append(e)
    r=np.random.default_rng(11)
    # frame 0: the metal already rings, so the loop has no hole
    put(ring(410,2.6,1.5),0.,.20)
    for e in A.get("burst",[]): put(rubble(),e["t"],.62); put(thud(62),e["t"],.75); put(ring(523,2.2,1.1),e["t"]+.02,.14,.2); put(whoosh(.5,200,3200,pk=.25),e["t"],.25)
    for e in A.get("multiply",[]):
        put(whoosh(.34,120,1500,pk=.92),e["t"]-.32,.30); put(thud(55,1.2),e["t"],1.05); put(ring(205,3.2,1.7),e["t"],.22)
        for k in range(24): put(ring(520*2**(r.integers(0,13)/12)*(1+k*.018),.9,.32,.6),e["t"]+.07+k*.028,.075*(1-k/40),r.uniform(-.8,.8))
        for k in range(16): put(ring(900*2**(r.integers(0,8)/12),.6,.2,.4),e["wv"]+k*.05,.035,-.8+k*.1)
        put(whoosh(.5,150,1400,pk=.3,seed=9),e["t1"],.24); put(thud(48,.6),e["t1"]+.05,.4)
    for e in A.get("gauge",[]):
        put(whoosh(.5,700,5000,pk=.8,seed=23),e["t"]+.02,.14); put(ring(1240,.9,.28,.5),e["t"]+.54,.07); put(wood(700),e["t"]+.54,.25)
        for k in range(11): put(wood(1500,.05),e["t"]+.12+k*.036,.05)
    for e in A.get("sizes",[]):
        for x,f,p in((0,820,-.6),(.10,410,0),(.42,215,.6)): put(ring(f,2.2,1.0),e["t"]+x,.20,p); put(thud(60,.4),e["t"]+x+.05,.25,p)
    for e in A.get("handle",[]):
        put(wood(260),e["t"]+.12,.55,-.3); put(whoosh(.4,300,3000,pk=.75),e["sw"]-.02,.42); hit=e["sw"]+.57; put(thud(50),hit,.95,.2); put(ring(330,2.4,1.1),hit,.34,.2)
        d=e["dp"]; put(whoosh(.35,400,2200,pk=.4,seed=4),d,.14)
        for x,g in((.44,.55),(.64,.30),(.74,.18),(.80,.10)): put(wood(330+80*g),d+x,g*1.1,-.35); put(wood(222),d+x+.018,g*.7,-.2)
        put(ring(410,1.6,.8),d+1.35,.10)
    for e in A.get("thread",[]):
        t=T(e["dur"]+.5); fr=bp(r.standard_normal(len(t)),900,4200)*(.45+.55*np.sin(2*np.pi*11*t)**8)*np.sin(np.pi*np.clip(t/t[-1],0,1))**.6; put(fr,e["t"],.11,.3)
        for k in range(10): put(ring(1500+40*k,.25,.05,.3),e["t"]+.25+k*.26,.03,.3)
        put(pluck(196),e["ti"],.34,.1); put(pluck(294,.7),e["ti"]+.02,.16,.1); put(whoosh(.55,500,5200,pk=.35,seed=13),e["t1"],.26,.4); put(pluck(147,.5),e["t1"],.2)
    for e in A.get("multiply",[]):   # the lamps go out row by row
        if "of" in e:
            for k in range(9): x=e["of"]+(e["ot"]-e["of"])*k/8; put(wood(170-7*k,.2),x,.30,.5*(-1)**k); put(thud(70-3*k,.25),x,.16)
    for e in A.get("recap",[]):       # ruler, handle, yarn once more
        x=e["t"]; s0=e["step"]; put(whoosh(.2,600,4500,pk=.7,seed=51),x-.08,.16); put(ring(1240,.6,.2,.5),x+.08,.08); put(wood(700),x+.08,.28); put(whoosh(.2,300,3000,pk=.7,seed=52),x+s0-.08,.16); put(wood(260),x+s0+.08,.55); put(pluck(196,.7),x+2*s0+.05,.26); put(whoosh(.2,900,5200,pk=.6,seed=53),x+2*s0-.05,.14)
    for e in A.get("ringrun",[]): put(ring(1568,1.6,.7,.4),e["t"],.06,-.2); put(ring(2350,1.2,.5,.3),e["t"]+e["dur"]*.7,.04,.3)
    for e in A.get("shimmer",[]):
        t=T(3.4); s=sum(a*np.sin(2*np.pi*f*t*(1+.0006*np.sin(5*t)))*(.6+.4*np.sin(2*np.pi*(.7+.23*i)*t+i)) for i,(f,a) in enumerate(((1130,1),(1696,.6),(2262,.45),(3390,.25)))); put(s*np.sin(np.pi*t/t[-1])**1.5,e["t"],.018)
        put(whoosh(.5,90,900,pk=.8,seed=21),e["t"]-.1,.5); put(thud(44,1.1),e["t"]+.33,.7)
    for e in A.get("close",[]):
        put(rubble(1.0,6,130,True),e["t"]-.42,.42); put(whoosh(e["dur"],140,1800,pk=.95,seed=17),e["t"],.34); put(thud(50,.35),e["t"]+e["dur"]-.36,.55)
    # --- sky disc: parts that land, the sunset gliding along the bands, the rocking ship, the punched holes
    R2=np.random.default_rng(31)
    for e in A.get("parts",[]):
        if "hide" in e: put(whoosh(.45,300,4200,pk=.3,seed=31),e["t"],.30); put(ring(250,1.4,.7,.5),e["t"]+.05,.10); continue
        for k,name in enumerate(e["show"]):
            x=e["t"]+e.get("stagger",0)*k
            if name=="dots":
                for i in range(30): put(ring(700*2**(R2.choice([0,2,4,7,9,12])/12),.8,.28,.4),x+i*e.get("stagger",0)+.08,.055,R2.uniform(-.7,.7))
            else:
                f,p={"crescent":(392,.4),"sun":(262,-.4),"arcL":(330,-.7),"arcR":(349,.7),"boat":(294,0)}[name]; put(whoosh(.24,300,2400,pk=.85,seed=33+k),x-.10,.18,p); put(ring(f,2.0,.9,.8),x+.15,.24,p); put(thud(58,.4),x+.15,.45,p)
    for e in A.get("trace",[]):
        t=T(e["dur"]); q=t/t[-1]; s=np.sin(2*np.pi*np.cumsum(520+420*np.sin(np.pi*q))/SR)+.4*np.sin(2*np.pi*np.cumsum(1040+840*np.sin(np.pi*q))/SR); put(s*np.sin(np.pi*q)**1.2,e["t"],.030); put(whoosh(e["dur"],200,1800,pk=.5,seed=41),e["t"],.16)
    for e in A.get("rock",[]):
        for k in range(3): put(wood(150+12*k,.35),e["t"]+.15+.6*k,.30,(-.3,.3)[k%2]); put(whoosh(.6,90,700,pk=.5,seed=43+k),e["t"]+.6*k,.30)
    for e in A.get("turnpart",[]): put(whoosh(.5,300,3200,pk=.6,seed=47),e["t"],.34); put(ring(440,1.8,.8,.7),e["t"]+.5,.18)
    for e in A.get("holes",[]):
        for k in range(20): x=e["t"]+k*e["dur"]/20; put(wood(520+60*R2.random(),.12),x,.22,-.6+1.2*k/20); put(ring(1300+200*R2.random(),.3,.07,.3),x,.05,-.6+1.2*k/20)
        put(thud(60,.4),e["t"],.4)
    # room: small hall
    ir=np.stack([r.standard_normal(int(1.5*SR))*np.exp(-T(1.5)/.33) for _ in(0,1)],1); ir=np.stack([bp(ir[:,i],180,5200) for i in(0,1)],1); ir/=np.sqrt((ir**2).sum(0))
    wet=np.stack([fftconvolve(fx[:,i],ir[:,i])[:len(fx)] for i in(0,1)],1); fxm=fx+.30*wet
    # low bed: slow, tense, never melodic; breathes with a soft pulse
    t=np.arange(N)/SR; bed=np.zeros((N,2)); lp=2*np.pi*round(dur*73.4)/dur
    for i,(m,a,dt) in enumerate(((.5,.8,0),(1,1,.13),(1,1,-.17),(1.5,.45,.09),(2,.30,.21),(2.4,.10,-.2),(3,.10,.3))):
        ph=(lp*m+2*np.pi*round(dt*dur)/dur)*t; s=a*(np.sin(ph)+.25*np.sin(2*ph+1)+.12*np.sin(3*ph)); p=.5+.35*np.sin(i*2.1); bed[:,0]+=s*np.sqrt(1-p); bed[:,1]+=s*np.sqrt(p)
    k=round(dur*1.1); bed*=(.75+.25*np.cos(2*np.pi*k*t/dur)**2)[:,None]; air=bp(np.random.default_rng(2).standard_normal(N),150,1100); bed+=air[:,None]*.35
    env=np.ones(N)
    for e in A.get("shimmer",[]): env*=1-.85*np.exp(-((t-(e["t"]-.18))/.22)**2)
    v=np.load(f"{H}/tmp/{ep}.voice.npy")[:N].astype(float); v=np.pad(v,(0,N-len(v))); v=bp(v,75,20001); 
    e=np.sqrt(np.convolve(v*v,np.ones(960)/960,"same"))+1e-6; g=np.minimum(1,(.10/e))**.35; g=np.convolve(g,np.ones(960)/960,"same"); v=v*g; v=v+.18*bp(v,2500,9000); v/=np.sqrt((v[np.abs(v)>.01]**2).mean())
    duck=np.convolve(np.minimum(1,np.abs(v)/1.0),np.ones(4800)/4800,"same"); 
    fxm=fxm[:N]*(1-.38*np.minimum(1,duck*1.6))[:,None]
    tail=fx[:0]; m=.125*v[:,None]+.36*fxm+.0085*bed*env[:,None]
    m=np.tanh(m*1.15)/1.15; m[-240:]*=np.linspace(1,.0,240)[:,None]
    raw=f"{H}/tmp/{ep}.raw.wav"; import scipy.io.wavfile as wf; wf.write(raw,SR,m.astype(np.float32))
    # two-pass loudness
    x=subprocess.run(["ffmpeg","-nostdin","-i",raw,"-af","loudnorm=I=-15:TP=-1.8:LRA=11:print_format=json","-f","null","-"],capture_output=True,text=True).stderr; j=json.loads(x[x.rindex("{"):x.rindex("}")+1])
    out=f"{H}/tmp/{ep}.mix.wav"; subprocess.run(["ffmpeg","-v","error","-y","-i",raw,"-af",f"loudnorm=I=-15:TP=-1.8:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true,alimiter=limit=.80:level=false,aresample=48000",out],check=True); return out
