"""Sound of ep05 (Baghdad jar), computed from the event times of the picture: an event with "snd":"name" in ep05.json plays S_name.
make(ep, events, dur) -> tmp/ep05.mix.wav   (same mixing chain and loudness as sound.py)"""
import numpy as np, json, os, subprocess
from scipy.signal import fftconvolve
from sound import bp, T, ring, thud, whoosh, wood, pluck, SR
H=os.path.dirname(os.path.abspath(__file__))
def fade(x,a=.004,b=.02): n,m=int(a*SR),int(b*SR); x=x.copy(); x[:n]*=np.linspace(0,1,n); x[-m:]*=np.linspace(1,0,m); return x
def clay(f=900,size=1.,seed=1):
    """a piece of fired clay hits something: short, dry, a few uneven high modes and the knock of its weight"""
    r=np.random.default_rng(seed); t=T(.26); o=0
    for k,(p,a) in enumerate(((1,1),(1.62,.8),(2.31,.62),(3.17,.5),(4.6,.34),(6.3,.2))): o=o+a*np.sin(2*np.pi*f*p*(1+.02*r.standard_normal())*t+r.random()*6)*np.exp(-t/(.030*size/(1+.35*k)))
    n=r.standard_normal(len(t)); return o*.40+bp(n,1400,8000)*np.exp(-t/.007)*.55+bp(n,120,520)*np.exp(-t/.022)*.7*size
def crumbs(d=1.0,n=130,seed=4,p=1.7):
    r=np.random.default_rng(seed); o=np.zeros(int((d+.3)*SR))
    for i in range(n): c=clay(1500+3800*r.random(),.35,int(r.integers(1e6))); j=int(d*r.random()**p*SR); m=min(len(c),len(o)-j); o[j:j+m]+=c[:m]*(.05+.33*r.random()**3)
    return o
def rustle(d=.8,seed=3,den=95,lo=1500,hi=9500):
    """dry papyrus: hiss of the fibres and many small cracks"""
    r=np.random.default_rng(seed); n=int(d*SR); t=np.linspace(0,1,n); g=np.interp(t,np.linspace(0,1,int(d*42)+2),r.random(int(d*42)+2)**1.7); x=bp(r.standard_normal(n),lo,hi)*(.16+.84*g)*np.sin(np.pi*t)**.7
    for i in range(int(den*d)): m=int((.0015+.005*r.random())*SR); j=int(r.random()*(n-m)); x[j:j+m]+=bp(r.standard_normal(m+64),1800,11000)[:m]*np.exp(-np.arange(m)/(m*.25))*(.5+2.4*r.random()**3)*np.sin(np.pi*j/n)**.5
    x/=np.percentile(np.abs(x),99)*1.6; return fade(np.tanh(x*1.3)*.62)
def pour(d=1.3,seed=6,f0=330,f1=1050):
    """a jar that fills: every drop is a small ringing bubble, the air in the jar sings higher and higher"""
    r=np.random.default_rng(seed); n=int((d+.3)*SR); o=np.zeros(n); t=np.arange(n)/SR; q=np.clip(t/d,0,1)
    for i in range(int(620*d)):
        x=d*r.random(); f=(520+2300*r.random()**1.8)*(1+.5*x/d); m=int((.006+.028*r.random())*SR); u=np.arange(m)/SR; j=int(x*SR); m=min(m,n-j); u=u[:m]; o[j:j+m]+=np.sin(2*np.pi*f*u*(1+3.2*u/max(1e-3,u[-1] if m>1 else 1)*.10))*np.exp(-u/(.0045+.006*r.random()))*(.08+.36*r.random()**3)
    b=r.standard_normal(n); w=np.zeros(n); K=14
    for k in range(K): f=f0*(f1/f0)**((k+.5)/K); e=np.exp(-((q*K-k-.5)/.9)**2); w+=bp(b,f*.88,f*1.13)*e
    o+=w*2.0+bp(b,900,5200)*.10; return fade(o*np.minimum(1,t/.05)*np.clip((d+.12-t)/.16,0,1))
def bubbles(d=1.2,seed=8,n=26):
    r=np.random.default_rng(seed); o=np.zeros(int((d+.2)*SR))
    for i in range(n): f=380+900*r.random(); u=T(.05); j=int(r.random()*d*SR); o[j:j+len(u)]+=np.sin(2*np.pi*(f*u+f*5*u*u))*np.exp(-u/.011)*(.2+.8*r.random()**2)*(1-np.exp(-u/.0015))
    return o
def crackle(d=.95,seed=12):
    """a very small discharge: ticks in bursts and a thin buzz"""
    r=np.random.default_rng(seed); n=int(d*SR); t=np.arange(n)/SR; o=np.zeros(n); x=0.
    while x<d-.03:
        m=int((.0008+.004*r.random()**2)*SR); j=int(x*SR); o[j:j+m]+=bp(r.standard_normal(m+64),2500,14000)[:m]*np.exp(-np.arange(m)/(m*.3))*(.3+1.5*r.random()**2); x+=.004+.05*r.random()**2.4
    g=np.repeat(.35+.65*r.random(int(d*22)+1),SR//22+1)[:n]; bz=sum(np.sin(2*np.pi*100*k*t+k*k)/k**.55 for k in range(3,34)); return fade(o+bp(bz,500,6500)*g*.055,.004,.03)
def glass(f=2350,d=.9,seed=5):
    r=np.random.default_rng(seed); t=T(d); o=sum(a*np.sin(2*np.pi*f*p*t+p)*np.exp(-t/(.20/p**.6)) for p,a in((1,1),(1.52,.6),(2.33,.45),(3.6,.25)))
    return o*(1-np.exp(-t/.0006))*.4
def shatter(seed=9):
    r=np.random.default_rng(seed); o=np.zeros(int(.9*SR)); n=r.standard_normal(len(o)); t=np.arange(len(o))/SR; o+=bp(n,1800,12000)*np.exp(-t/.018)*.9+bp(n,90,260)*np.exp(-t/.03)*1.1
    for i in range(34): g=glass(2600+5200*r.random(),.25,i); j=int((.012+.5*r.random()**1.6)*SR); m=min(len(g),len(o)-j); o[j:j+m]+=g[:m]*(.1+.5*r.random()**2)
    return o
def sheet(d=.6,f=430,up=True):
    """thin copper bends: gliding, slightly rough partials"""
    t=T(d); q=t/d; q=q if up else 1-q; r=np.random.default_rng(14); ph=2*np.pi*np.cumsum(f*(1+.55*q)*(1+.012*bp(r.standard_normal(len(t)),20,40)*3))/SR
    o=sum(a*np.sin(ph*p+p) for p,a in((1,1),(2.31,.7),(3.87,.5),(5.9,.34),(8.2,.2))); g=bp(r.standard_normal(len(t)),900,6500); return fade((o*.16+g*.30*(.4+.6*np.abs(np.sin(ph*.045))))*np.sin(np.pi*np.clip(t/d,0,1))**.7)
def scrape(d=.5,lo=350,hi=2600,seed=15,rate=38):
    r=np.random.default_rng(seed); t=T(d); return fade(bp(r.standard_normal(len(t)),lo,hi)*(.35+.65*np.abs(np.sin(np.pi*rate*t+2*np.sin(9*t))))*np.sin(np.pi*t/d)**.8)
# --- one function for each cue: put(sound, time, level, side)
def S_burst(put,e):
    t=e["t"]; put(thud(58,1.0),t,1.05); put(clay(420,2.4,2),t,.85); put(clay(760,1.8,3),t+.012,.70,-.3); put(clay(1180,1.4,4),t+.026,.55,.35); put(crumbs(1.15,150,4),t+.02,.80); put(whoosh(.55,200,3200,pk=.25),t,.30)
    GR=9.5; Y=(.80,.90,.59,.40,.21,.04,-.16,-.61,-.49,-.41); V=(1.7,1.9,1.8,1.5,1.5,1.3,1.4,1.5,1.0,1.4); X=(0,0,.8,0,-.8,.7,-.3,.3,-.7,0)
    for i in(2,4,5,6,8):
        L=(V[i]+np.sqrt(V[i]**2+2*GR*max(.05,Y[i]+.92)))/GR; f=520+60*((i*7)%9); put(clay(f,1.7,20+i),t+L,.62,X[i]); put(thud(90,.25),t+L,.22,X[i]); put(clay(f*1.1,1.1,40+i),t+L+.22,.30,X[i]); put(clay(f*1.16,.8,60+i),t+L+.36,.13,X[i])
def S_open(put,e): put(sheet(.70,360),e["t"],.62); put(ring(640,1.4,.55,.6),e["t"]+.62,.16)
def S_open2(put,e): put(sheet(.42,390),e["t"],.40); put(ring(640,1.0,.4,.5),e["t"]+.40,.12)
def S_shut(put,e): put(sheet(.32,420,False),e["t"],.42); put(clay(900,.7,71),e["t"]+.30,.25); put(ring(700,.7,.2,.5),e["t"]+.30,.12)
def S_out(put,e): put(whoosh(.55,120,1900,pk=.55,seed=61),e["t"],.52); put(thud(52,.7),e["t"]+.40,.55); put(ring(330,1.2,.45,.6),e["t"]+.42,.12)
def S_copper(put,e): put(whoosh(.34,300,3000,pk=.55,seed=62),e["t"]-.03,.26,-.3); put(ring(587,2.4,1.05,1.),e["t"]+.05,.46,-.35); put(ring(592,2.0,.8,.6),e["t"]+.052,.20,-.1)
def S_iron(put,e): put(scrape(.42),e["t"]-.02,.42,.3); put(ring(311,.9,.26,1.3),e["t"]+.06,.46,.35); put(ring(1130,.5,.12,1.1),e["t"]+.06,.22,.35); put(thud(80,.35),e["t"]+.06,.35,.3)
def S_tar(put,e): put(thud(66,.55),e["t"]+.10,.72); put(scrape(.34,120,820,16,17),e["t"],.62); put(wood(165,.35),e["t"]+.11,.40)
def S_join(put,e): put(whoosh(.40,250,2200,pk=.8,seed=63),e["t"],.30); put(wood(420,.2),e["t"]+.40,.42,-.2); put(ring(523,1.0,.34,.8),e["t"]+.44,.24); put(thud(74,.4),e["t"]+.52,.55)
def S_into(put,e): put(whoosh(.45,160,1700,pk=.7,seed=64),e["t"],.36); put(clay(520,1.6,81),e["t"]+.44,.42); put(ring(415,1.0,.3,.6),e["t"]+.45,.14)
def S_pour(put,e): put(pour(e["dur"]),e["t"],.52); put(bubbles(1.5,8,30),e["t"]+e["dur"]-.1,.16)
def S_spark(put,e): put(crackle(1.0),e["t"],.40,.05); put(ring(1980,1.0,.3,.4),e["t"],.06); put(thud(100,.2),e["t"],.20)
def S_down(put,e):
    t=T(.55); f=420*np.exp(-t/.16)+48; put(fade(np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/.22)),e["t"],.42); put(pour(.40,19,900,260),e["t"]+.02,.34)
def S_draw(put,e):
    t=T(.46); q=t/.46; put(fade((np.sin(2*np.pi*np.cumsum(330+520*q*q)/SR)+.4*np.sin(2*np.pi*np.cumsum(660+1040*q*q)/SR))*np.sin(np.pi*q)**.8),e["t"],.085,.4); put(glass(1560,.8),e["t"]+.44,.12,.6)
def S_fall(put,e):
    r=np.random.default_rng(33); put(pluck(233,.6),e["t"],.34,.3); put(pluck(156,.7),e["t"]+.03,.30,.6)
    for i in range(18): put(glass(1500+1800*r.random(),.3,i),e["t"]+.36+.62*r.random(),.035+.05*r.random(),r.uniform(.0,.9))
def S_lamp(put,e): t=T(.62); put(fade(sum(np.sin(2*np.pi*100*k*t)/k for k in(1,2,4,6,9)),.03,.02),e["t"],.055,.5); put(glass(1175,1.2),e["t"]+.02,.20,.5)
def S_pop(put,e): put(shatter(),e["t"],.52,.5); put(thud(95,.25),e["t"],.45,.4)
def S_tubes(put,e): put(whoosh(.62,180,2300,pk=.6,seed=65),e["t"],.42); put(ring(494,1.8,.7,.9),e["t"]+.52,.27,-.3); put(ring(659,1.8,.7,.8),e["t"]+.66,.21,.4)
def S_slide(put,e): put(rustle(.75,3,80),e["t"],.40,.3); put(scrape(.6,500,3400,17,13),e["t"]+.02,.16,.2)
def S_front(put,e): put(whoosh(.60,150,1800,pk=.55,seed=66),e["t"],.36); put(ring(440,1.1,.4,.5),e["t"]+.72,.10); put(rustle(.4,23,60),e["t"]+.20,.18)
def S_unroll(put,e): put(rustle(.95,29,130),e["t"]-.02,.62); put(whoosh(.6,300,2600,pk=.5,seed=67),e["t"],.16)
def S_rollup(put,e): put(rustle(.55,31,130)[::-1],e["t"],.50); put(wood(300,.2),e["t"]+.46,.20)
def S_close(put,e):
    r=np.random.default_rng(44); d=e["dur"]; put(crumbs(1.0,120,14)[::-1],e["t"]-.18,.46); put(whoosh(d,140,1800,pk=.93,seed=17),e["t"],.36)
    for i in range(10): put(clay(560+520*r.random(),1.2,90+i),e["t"]+d*(.50+.46*(i/9)**.8),.24+.03*i,r.uniform(-.6,.6))
    put(clay(380,2.2,101),e["t"]+d-.03,.62); put(thud(62,.6),e["t"]+d-.03,.62)
def S_gone(put,e): put(whoosh(.40,200,5200,pk=.96,seed=71),e["t"]-.385,.34); put(wood(900,.05),e["t"],.26); put(thud(40,1.0),e["t"]+.005,.50); S_back(put,{**e,"t":e["t1"]})
def S_back(put,e): put(clay(430,2.2,103),e["t"],.58); put(thud(56,.8),e["t"],.72); put(whoosh(.16,300,2600,pk=.9,seed=72),e["t"]-.15,.18)
def S_shake(put,e):
    r=np.random.default_rng(55); d=e["dur"]
    for i in range(15): x=i/14; put(clay(640+460*r.random(),.9,120+i),e["t"]+d*x*.93,.10+.24*np.sin(np.pi*min(1,x*1.02)),r.uniform(-.5,.5))
    put(crumbs(.7,26,24,1.),e["t"]+.12,.30); t=T(d); put(fade(bp(r.standard_normal(len(t)),45,160)*np.sin(np.pi*t/d)),e["t"],.55)
# balance against the voice (measured: every cue about 8 to 14 dB under it)
GAIN=dict(open=1.75,shut=1.7,out=1.15,copper=1.15,iron=1.35,tar=.95,join=1.3,open2=1.1,into=2.1,pour=1.35,spark=2.0,down=1.1,draw=1.4,fall=1.9,lamp=2.0,pop=1.15,tubes=2.1,slide=2.6,front=2.6,unroll=2.3,rollup=2.4,close=1.55,gone=1.25,shake=1.9)
def make(ep,ev,dur):
    N=int(dur*SR); fx=np.zeros((N+4*SR,2))
    def put(x,t,g=1.,pan=0.):
        i=int(t*SR)
        if i<0: x=x[-i:]; i=0
        m=min(len(x),len(fx)-i)
        if m>0: fx[i:i+m,0]+=x[:m]*g*np.sqrt(.5*(1-pan)); fx[i:i+m,1]+=x[:m]*g*np.sqrt(.5*(1+pan))
    put(clay(500,2.0,7),0.,.30); put(ring(196,2.0,.9,.4),0.,.10)                       # frame 0 is not silent: the pieces already creak
    for e in ev:
        if e.get("snd"): k=GAIN.get(e["snd"],1.); globals()["S_"+e["snd"]](lambda x,t,g=1.,pan=0.:put(x,t,g*k,pan),e)
    r=np.random.default_rng(11); ir=np.stack([r.standard_normal(int(1.5*SR))*np.exp(-T(1.5)/.33) for _ in(0,1)],1); ir=np.stack([bp(ir[:,i],180,5200) for i in(0,1)],1); ir/=np.sqrt((ir**2).sum(0))
    # the room without the jar: the sounds before it stop with the cut
    t=np.arange(N)/SR; env=np.ones(N); gate=np.ones(len(fx))
    for e in ev:
        if e["do"]=="gone": a,b=e["t"],e["t1"]; env*=1-.93*np.clip((t-a)/.02,0,1)*np.clip((b-t)/.03,0,1)
    wet=np.stack([fftconvolve(fx[:,i],ir[:,i])[:len(fx)] for i in(0,1)],1); fxm=(fx+.30*wet)[:N]
    # low bed: slow, open fifths, no melody
    bed=np.zeros((N,2)); lp=2*np.pi*round(dur*65.4)/dur
    for i,(m,a,dt) in enumerate(((.5,.8,0),(1,1,.13),(1,1,-.17),(1.5,.50,.09),(2,.30,.21),(2.25,.09,-.2),(3,.12,.3))):
        ph=(lp*m+2*np.pi*round(dt*dur)/dur)*t; s=a*(np.sin(ph)+.25*np.sin(2*ph+1)+.12*np.sin(3*ph)); p=.5+.35*np.sin(i*2.1); bed[:,0]+=s*np.sqrt(1-p); bed[:,1]+=s*np.sqrt(p)
    k=round(dur*1.05); bed*=(.75+.25*np.cos(2*np.pi*k*t/dur)**2)[:,None]; bed+=bp(np.random.default_rng(2).standard_normal(N),150,1100)[:,None]*.35
    v=np.load(f"{H}/tmp/{ep}.voice.npy")[:N].astype(float); v=np.pad(v,(0,N-len(v))); v=bp(v,75,20001)
    e=np.sqrt(np.convolve(v*v,np.ones(960)/960,"same"))+1e-6; g=np.minimum(1,(.10/e))**.35; g=np.convolve(g,np.ones(960)/960,"same"); v=v*g; v=v+.18*bp(v,2500,9000); v/=np.sqrt((v[np.abs(v)>.01]**2).mean())
    duck=np.convolve(np.minimum(1,np.abs(v)/1.0),np.ones(4800)/4800,"same"); fxm=fxm*(1-.42*np.minimum(1,duck*1.6))[:,None]
    m=.125*v[:,None]+.34*fxm+.0085*bed*env[:,None]; m=np.tanh(m*1.15)/1.15; m[-240:]*=np.linspace(1,.0,240)[:,None]
    import scipy.io.wavfile as wf; raw=f"{H}/tmp/{ep}.raw.wav"; wf.write(raw,SR,m.astype(np.float32)); wf.write(f"{H}/tmp/{ep}.fx.wav",SR,(.34*fxm).astype(np.float32))
    x=subprocess.run(["ffmpeg","-nostdin","-i",raw,"-af","loudnorm=I=-15:TP=-1.8:LRA=11:print_format=json","-f","null","-"],capture_output=True,text=True).stderr; j=json.loads(x[x.rindex("{"):x.rindex("}")+1])
    out=f"{H}/tmp/{ep}.mix.wav"; subprocess.run(["ffmpeg","-v","error","-y","-i",raw,"-af",f"loudnorm=I=-15:TP=-1.8:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true,alimiter=limit=.80:level=false,aresample=48000",out],check=True); return out
