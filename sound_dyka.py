"""Sound of ep06 (iron dagger, picture in web-dyka), computed from the event times of the picture: an event with "snd":"name" in ep06.json plays S_name.
make(ep, events, dur) -> tmp/ep06.mix.wav   (same mixing chain and loudness as sound.py)"""
import numpy as np, json, os, subprocess
from scipy.signal import fftconvolve
from sound import bp, T, ring, thud, whoosh, wood, pluck, rubble, SR
H=os.path.dirname(os.path.abspath(__file__))
def fade(x,a=.004,b=.02): n,m=int(a*SR),int(b*SR); x=x.copy(); x[:n]*=np.linspace(0,1,n); x[-m:]*=np.linspace(1,0,m); return x
def blade(f=1180,d=1.9,seed=3,dec=.75):
    """thin iron rings: close, slightly beating high partials over a short scrape"""
    r=np.random.default_rng(seed); t=T(d); o=0
    for p,a,k in((1,.55,1.),(1.503,.8,.9),(2.27,.62,.7),(2.283,.45,.7),(3.41,.40,.5),(4.92,.26,.34),(6.8,.16,.22)): o=o+a*np.sin(2*np.pi*f*p*t+7*r.random())*np.exp(-t/(dec*k))
    return o*(1-np.exp(-t/.0015))*.26+bp(r.standard_normal(len(t)),3500,13000)*np.exp(-t/.030)*.20
def steel(d=.7,seed=15,up=True,lo=1400,hi=9000):
    """iron slides along a gold sheath: narrow bright noise that glides, with a few small catches"""
    r=np.random.default_rng(seed); n=int(d*SR); t=np.linspace(0,1,n); q=t if up else 1-t; x=r.standard_normal(n); w=np.zeros(n); K=10
    for k in range(K): c=lo*(hi/lo)**((k+.5)/K); w+=bp(x,c*.86,c*1.16)*np.exp(-((q*K*.72+1.4-k-.5)/1.7)**2)
    g=np.interp(t,np.linspace(0,1,int(d*34)+2),.55+.45*r.random(int(d*34)+2)); return fade(w*g*np.sin(np.pi*t)**.55*1.5,.01,.03)
def fire(d=1.2,seed=6,rise=.25,pops=46):
    """roar of a burning stone: turbulent low noise, a hissing top and sharp little cracks"""
    r=np.random.default_rng(seed); n=int(d*SR); t=np.arange(n)/SR; g=np.interp(t,np.linspace(0,d,int(d*26)+2),.55+.45*r.random(int(d*26)+2)); x=r.standard_normal(n); o=(bp(x,38,240)*1.9+bp(x,240,1300)*.60+bp(x,2600,9000)*.16)*g*np.clip(t/rise,0,1)**1.5
    for i in range(int(pops*d)): m=int((.001+.006*r.random()**2)*SR); j=int(r.random()*(n-m-65)); o[j:j+m]+=bp(r.standard_normal(m+64),900,9000)[:m]*np.exp(-np.arange(m)/(m*.28))*(.4+2.2*r.random()**3)*min(1,j/SR/rise)
    return fade(o,.01,.05)
def stone(f=240,size=1.,seed=1):
    r=np.random.default_rng(seed); t=T(.34); o=0
    for k,(p,a) in enumerate(((1,1),(1.71,.7),(2.6,.5),(3.9,.3))): o=o+a*np.sin(2*np.pi*f*p*(1+.02*r.standard_normal())*t+r.random()*6)*np.exp(-t/(.036*size/(1+.35*k)))
    n=r.standard_normal(len(t)); return o*.42+bp(n,700,5000)*np.exp(-t/.010)*.45+bp(n,70,420)*np.exp(-t/.030)*.8*size
def grind(d=.6,lo=180,hi=1500,seed=16,rate=17):
    r=np.random.default_rng(seed); t=T(d); return fade(bp(r.standard_normal(len(t)),lo,hi)*(.4+.6*np.abs(np.sin(np.pi*rate*t+2*np.sin(7*t))))*np.sin(np.pi*t/d)**.7)
def glass(f=2350,d=.9,seed=5):
    t=T(d); return sum(a*np.sin(2*np.pi*f*p*t+p)*np.exp(-t/(.20/p**.6)) for p,a in((1,1),(1.52,.6),(2.33,.45),(3.6,.25)))*(1-np.exp(-t/.0006))*.4
def gild(f=392,d=2.2): return ring(f,d,1.1,.55)*.8+ring(f*1.4983,d,.9,.45)*.45+ring(f*2.01,d,.6,.3)*.25
# --- one function for each cue: put(sound, time, level, side)
def S_heat(put,e): d=1.05; t=T(d); q=t/d; r=np.random.default_rng(21); n=r.standard_normal(len(t)); put(fade((bp(n,60,420)*1.1+bp(n,900,5200)*.34*q)*q**1.7,.01,.02),e["t"],.70); put(fade(np.sin(2*np.pi*np.cumsum(150+330*q*q)/SR)*q**2*.5),e["t"],.16)
def S_ignite(put,e): put(thud(46,1.2),e["t"]+.04,1.05); put(whoosh(.55,110,2600,pk=.45,seed=31),e["t"]-.10,.75); put(fire(1.20,6),e["t"]+.02,.62)
def S_burst(put,e):
    t=e["t"]; put(thud(56,1.1),t,1.05); put(stone(210,2.2,2),t,.95); put(stone(390,1.6,3),t+.014,.60,-.35); put(stone(560,1.3,4),t+.030,.48,.4); put(rubble(1.0,14,120),t+.01,.50); put(whoosh(.6,220,3600,pk=.22),t,.34); put(blade(1050,2.2,5,.9),t+.10,.62,.1)
def S_show(put,e): put(whoosh(.70,130,1700,pk=.55,seed=41),e["t"],.40)
def S_handle(put,e): put(whoosh(.75,170,2100,pk=.6,seed=42),e["t"],.40); put(gild(392),e["t"]+.62,.24,.15); put(glass(2093,1.0),e["t"]+.74,.10,.4)
def S_count(put,e):
    d=max(.4,e.get("toT",e["t"]+1)-e["t"])
    for i in range(17): x=i/16; put(wood(980+34*i,.06),e["t"]+.05+d*(1-(1-x)**.62)*.96,.10+.05*x,-.3+.6*x)
    put(gild(523,1.6),e["t"]+d,.15)
def S_glide(put,e): put(whoosh(.80,160,2300,pk=.5,seed=43),e["t"],.38,-.2)
def S_turn(put,e): put(whoosh(.60,150,2000,pk=.6,seed=44),e["t"],.36,.2); put(thud(60,.5),e["t"]+.50,.36)
def S_scan(put,e):
    d=e["dur"]; t=T(d); q=t/d; r=np.random.default_rng(24); hum=sum(np.sin(2*np.pi*120*k*t+k*k)/k**.7 for k in range(1,12)); swp=np.sin(2*np.pi*np.cumsum(700+1500*q)/SR+1.2*np.sin(2*np.pi*31*t)); put(fade((bp(hum,90,2400)*.10+swp*.10+bp(r.standard_normal(len(t)),4200,12000)*.10*(.5+.5*np.sin(2*np.pi*23*t)))*np.sin(np.pi*q)**.45,.02,.06),e["t"],.95)
    for i in range(12): put(glass(1760*2**(r.choice([0,3,5,7,10,12])/12),.5,i),e["t"]+.10+d*.86*i/12,.040,-.6+1.2*i/12)
def S_crystal(put,e):
    r=np.random.default_rng(25)
    for i in range(16): put(glass(1318*2**(r.choice([0,2,4,7,9,12,14])/12),.9,i),e["t"]+.045*i,.095*(1-i/26),r.uniform(-.8,.8))
def S_slice(put,e): put(whoosh(.52,140,1900,pk=.7,seed=45),e["t"]-.02,.44,.3); put(ring(196,2.2,.9,.9),e["t"]+.42,.30,.3); put(blade(830,1.6,12,.5),e["t"]+.43,.26,.35); put(thud(52,.7),e["t"]+.42,.62,.2)
def S_away(put,e): put(whoosh(.62,170,2400,pk=.38,seed=46),e["t"],.42,.2)
def S_iron(put,e): put(blade(1175,2.0,14,.85),e["t"],.34); put(thud(58,.6),e["t"],.36)
def S_gold(put,e): put(whoosh(.60,150,1700,pk=.7,seed=47),e["t"],.34,-.3); put(gild(294,2.4),e["t"]+.44,.34,-.2)
def S_slide(put,e): d=e["dur"]; put(whoosh(.46,180,2200,pk=.7,seed=57),e["t"]-.45,.34,-.2); put(steel(d*.95,15,False),e["t"]+.02,.60); put(gild(330,1.8),e["t"]+d-.04,.24); put(wood(420,.2),e["t"]+d-.03,.55); put(thud(66,.5),e["t"]+d-.03,.62)
def S_clay(put,e): put(grind(.62,120,1300,17,13),e["t"],.52,.2); put(whoosh(.6,110,1300,pk=.6,seed=48),e["t"],.34,.2); put(stone(170,2.4,31),e["t"]+.60,.52,.2); put(thud(54,.7),e["t"]+.60,.55,.1)
def S_near(put,e): put(whoosh(.95,130,1500,pk=.55,seed=49),e["t"],.30)
def S_line(put,e):
    r=np.random.default_rng(26); d=e["dur"]
    for i in range(7): x=e["t"]+d*i/7; put(stone(900+260*r.random(),.45,40+i),x,.24,-.5+.12*i); put(glass(1047*2**([0,2,4,7,9,12,14][i]/12),.9,i),x+.01,.15,-.5+.12*i)
def S_haft(put,e): put(whoosh(.60,180,2100,pk=.65,seed=50),e["t"],.36,.3); put(gild(440,2.0),e["t"]+.52,.28,.2)
def S_back(put,e): put(whoosh(.85,120,1500,pk=.5,seed=51),e["t"],.34); put(pluck(147,1.0),e["t"]+.35,.26)
def S_this(put,e): put(whoosh(.55,150,2300,pk=.7,seed=52),e["t"],.40); put(blade(990,1.6,16,.6),e["t"]+.46,.20); put(thud(50,.8),e["t"]+.48,.60)
def S_off(put,e): t=T(.6); f=360*np.exp(-t/.17)+44; put(fade(np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/.24)),e["t"],.46); put(grind(.85,110,1100,18,11),e["t"]+.06,.40,.2); put(stone(150,2.2,51),e["t"]+.86,.30,.2)
def S_unsheath(put,e): d=e["dur"]; put(steel(d,19,True,1700,11000),e["t"]+.04,.70); put(blade(1245,2.6,18,1.1),e["t"]+d*.86,.62,.1); put(whoosh(.45,260,3400,pk=.75,seed=53),e["t"]+d*.4,.26)
def S_search(put,e): t=T(1.5); q=t/1.5; put(fade(np.sin(2*np.pi*np.cumsum(196*(1+.05*np.sin(2*np.pi*.9*t)))/SR)*np.sin(np.pi*q)**1.4+.5*np.sin(2*np.pi*np.cumsum(294*(1+.04*np.sin(2*np.pi*.7*t+1)))/SR)*np.sin(np.pi*q)**1.4),e["t"],.12); put(whoosh(1.3,240,2600,pk=.5,seed=54),e["t"],.22,-.3)
def S_where(put,e): put(pluck(131,1.1),e["t"],.34,-.2); put(glass(1175,1.1,31),e["t"]+.02,.09,.4)
def S_reheat(put,e):
    d=1.35; t=T(d); q=t/d; r=np.random.default_rng(27); n=r.standard_normal(len(t)); put(fade((bp(n,50,380)*1.1+bp(n,900,5200)*.26*q)*q**1.9,.01,.012),e["t"],.62); put(whoosh(1.0,140,1700,pk=.6,seed=56),e["t"],.30)
# balance against the voice (measured with the draft)
GAIN=dict(heat=.55,ignite=.55,burst=.58,show=1.0,handle=1.5,count=1.55,glide=2.0,turn=1.35,scan=1.1,crystal=2.6,slice=.95,iron=1.0,away=1.1,gold=1.7,slide=.82,clay=.9,near=2.5,line=2.3,haft=2.1,back=2.1,this=.85,off=.82,unsheath=.95,search=1.6,where=1.5,reheat=1.8)
def make(ep,ev,dur):
    N=int(dur*SR); fx=np.zeros((N+4*SR,2))
    def put(x,t,g=1.,pan=0.):
        i=int(t*SR)
        if i<0: x=x[-i:]; i=0
        m=min(len(x),len(fx)-i)
        if m>0: fx[i:i+m,0]+=x[:m]*g*np.sqrt(.5*(1-pan)); fx[i:i+m,1]+=x[:m]*g*np.sqrt(.5*(1+pan))
    put(blade(1050,1.6,2,.6),0.,.16)                       # frame 0 is not silent: the iron already rings, so the loop has no hole
    for e in ev:
        if e.get("snd"): k=GAIN.get(e["snd"],1.); globals()["S_"+e["snd"]](lambda x,t,g=1.,pan=0.:put(x,t,g*k,pan),e)
    r=np.random.default_rng(11); ir=np.stack([r.standard_normal(int(1.5*SR))*np.exp(-T(1.5)/.33) for _ in(0,1)],1); ir=np.stack([bp(ir[:,i],180,5200) for i in(0,1)],1); ir/=np.sqrt((ir**2).sum(0))
    t=np.arange(N)/SR; wet=np.stack([fftconvolve(fx[:,i],ir[:,i])[:len(fx)] for i in(0,1)],1); fxm=(fx+.30*wet)[:N]
    # low bed: slow, open fifths, no melody
    bed=np.zeros((N,2)); lp=2*np.pi*round(dur*69.3)/dur
    for i,(m,a,dt) in enumerate(((.5,.8,0),(1,1,.13),(1,1,-.17),(1.5,.50,.09),(2,.30,.21),(2.25,.09,-.2),(3,.12,.3))):
        ph=(lp*m+2*np.pi*round(dt*dur)/dur)*t; s=a*(np.sin(ph)+.25*np.sin(2*ph+1)+.12*np.sin(3*ph)); p=.5+.35*np.sin(i*2.1); bed[:,0]+=s*np.sqrt(1-p); bed[:,1]+=s*np.sqrt(p)
    k=round(dur*1.05); bed*=(.75+.25*np.cos(2*np.pi*k*t/dur)**2)[:,None]; bed+=bp(np.random.default_rng(2).standard_normal(N),150,1100)[:,None]*.35
    v=np.load(f"{H}/tmp/{ep}.voice.npy")[:N].astype(float); v=np.pad(v,(0,N-len(v))); v=bp(v,75,20001)
    e=np.sqrt(np.convolve(v*v,np.ones(960)/960,"same"))+1e-6; g=np.minimum(1,(.10/e))**.35; g=np.convolve(g,np.ones(960)/960,"same"); v=v*g; v=v+.18*bp(v,2500,9000); v/=np.sqrt((v[np.abs(v)>.01]**2).mean())
    duck=np.convolve(np.minimum(1,np.abs(v)/1.0),np.ones(4800)/4800,"same"); fxm=fxm*(1-.42*np.minimum(1,duck*1.6))[:,None]
    m=.125*v[:,None]+.34*fxm+.0085*bed; m=np.tanh(m*1.15)/1.15; m[-240:]*=np.linspace(1,.0,240)[:,None]
    import scipy.io.wavfile as wf; raw=f"{H}/tmp/{ep}.raw.wav"; wf.write(raw,SR,m.astype(np.float32)); wf.write(f"{H}/tmp/{ep}.fx.wav",SR,(.34*fxm).astype(np.float32))
    x=subprocess.run(["ffmpeg","-nostdin","-i",raw,"-af","loudnorm=I=-15:TP=-1.8:LRA=11:print_format=json","-f","null","-"],capture_output=True,text=True).stderr; j=json.loads(x[x.rindex("{"):x.rindex("}")+1])
    out=f"{H}/tmp/{ep}.mix.wav"; subprocess.run(["ffmpeg","-v","error","-y","-i",raw,"-af",f"loudnorm=I=-15:TP=-1.8:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true,alimiter=limit=.80:level=false,aresample=48000",out],check=True); return out
