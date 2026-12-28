"""Sound of ep07 (Viking sunstone), computed from the event times of the picture: an event with "snd":"name" in ep07.json plays S_name.
make(ep, events, dur) -> tmp/ep07.mix.wav   (same mixing chain and loudness as sound.py)"""
import numpy as np, json, os, subprocess
from scipy.signal import fftconvolve
from sound import bp, T, ring, thud, whoosh, wood, pluck, SR
from sound_nadoba import fade, clay, crumbs, bubbles, glass, scrape, rustle
H=os.path.dirname(os.path.abspath(__file__)); AT={}                              # AT[name] = time of the first event with that sound
def noise(d,lo,hi,seed): return bp(np.random.default_rng(seed).standard_normal(int(d*SR)),lo,hi)
def slow(d,rate,seed,lo=.45): n=int(d*SR); k=int(d*rate)+3; r=np.random.default_rng(seed); g=np.interp(np.arange(n)/SR*rate,np.arange(k),r.random(k)); return lo+(1-lo)*np.convolve(g,np.ones(2400)/2400,"same")
def stone(d=1.,seed=3):
    """a glassy stone turns on rough wood: fine grain, small catches, a thin sung overtone"""
    t=T(d); r=np.random.default_rng(seed); g=np.interp(t,np.linspace(0,d,int(d*34)+2),r.random(int(d*34)+2)**2.2); x=noise(d,900,6800,seed)*(.20+.80*g)+.55*noise(d,190,720,seed+1)*(.3+.7*g); s=np.sin(2*np.pi*1244*t+3*np.sin(5*t))*g*.10
    return fade((x*.5+s)*np.sin(np.pi*t/d)**.6,.02,.05)
def water(d=1.2,seed=7):
    """a wave closes over the listener: bright spray first, then only the low part is left"""
    t=T(d); n=np.random.default_rng(seed).standard_normal(len(t)); return fade(bp(n,900,9000)*np.exp(-((t-.16)/.13)**2)*.75+bp(n,240,1500)*np.exp(-((t-.30)/.22)**2)*1.3+bp(n,45,240)*(1-np.exp(-t/.25))*np.exp(-t/.55)*2.4,.01,.2)
# --- one function for each cue: put(sound, time, level, side)
def S_turn(put,e): put(stone(e["dur"],int(3+e["t"]*10)),e["t"],.36); put(glass(1318,.7),e["t"]+.05,.07,.3)
def S_lift(put,e): put(whoosh(.95,130,1700,pk=.55,seed=61),e["t"],.55); put(wood(210,.25),e["t"]+.03,.30); put(glass(1175,1.2),e["t"]+.06,.13,-.2); put(glass(1568,1.2),e["t"]+.42,.11,.3)
def S_wind(put,e):
    d=AT["splash"]-e["t"]+.35; w=noise(d,170,760,21)*slow(d,.9,5)+.50*noise(d,700,2400,22)*slow(d,1.6,6,.1)**2+.9*noise(d,55,190,23)*slow(d,.7,8); n=len(w); q=np.minimum(1,np.arange(n)/SR/.7)*np.minimum(1,np.arange(n)[::-1]/SR/.35); put(w*q,e["t"],.115)
def S_shine(put,e):
    for i,f in enumerate((523,784,1175)): put(ring(f,1.7,.7,.5),e["t"]+.05*i,.10,(-.4,.0,.4)[i])
def S_card(put,e): put(whoosh(.62,90,900,pk=.5,seed=62),e["t"],.55); put(scrape(.42,220,1500,16,21),e["t"]+.12,.22); put(wood(150,.35),e["t"]+.62,.42); put(thud(70,.4),e["t"]+.62,.42)
def S_spot(put,e): put(glass(660,1.6),e["t"]+.04,.42); put(ring(660,1.8,.7,.5),e["t"]+.04,.22)
def S_split(put,e): put(whoosh(.45,300,2600,pk=.7,seed=63),e["t"],.26); put(glass(660,1.2),e["t"]+.42,.38,-.55); put(glass(784,1.2),e["t"]+.47,.38,.55); put(ring(784,1.1,.4,.5),e["t"]+.47,.16,.5)
def S_tones(put,e):
    """two voices, one for each spot: far apart, each as loud as its spot is bright; they slide together and become one note at the match"""
    m=AT["match"]; d=m-e["t"]; t=T(d); q=t/d; g=np.interp(q,[0,.55,1],[.19,-.13,0]); f2=440*2**g; b=np.interp(q,[0,.28,.55,1],[-.8,.2,.75,0]); a=lambda f,k:(np.sin(2*np.pi*np.cumsum(f*np.ones(len(t)))/SR)+.35*np.sin(4*np.pi*np.cumsum(f*np.ones(len(t)))/SR)+.12*np.sin(6*np.pi*np.cumsum(f*np.ones(len(t)))/SR))*(1+k*b*.75)*np.minimum(1,t/.25)
    put(fade(a(440.,-1),.02,.01),e["t"],.060,-.5); put(fade(a(f2,1),.02,.01),e["t"],.060,.5); put(stone(.9,31),e["t"],.16); put(stone(.75,32),e["t"]+1.12,.15)
def S_match(put,e): put(glass(880,1.8),e["t"],.55); put(ring(440,2.6,1.1,.6),e["t"],.34); put(ring(1320,1.8,.7,.4),e["t"]+.01,.13); put(thud(66,.5),e["t"],.40)
def S_beam(put,e):
    t=T(.5); q=t/.5; put(fade(np.sin(2*np.pi*np.cumsum(294+590*q**1.6)/SR)*np.sin(np.pi*q)**.7),e["t"],.10,.2); put(whoosh(.5,260,3600,pk=.8,seed=64),e["t"],.30,.2)
def S_sun(put,e):
    for i,(f,a) in enumerate(((147,.42),(220,.30),(294,.26),(370,.20),(440,.16))): put(ring(f,2.8,1.25,.45),e["t"]+.09+.035*i,a,(-.4,.3,-.2,.4,.0)[i])
def S_narrow(put,e):
    t=T(.58); q=t/.58; put(fade(np.sin(2*np.pi*np.cumsum(620-326*q)/SR)*(1-.6*q)),e["t"],.075,.2); put(fade(np.sin(2*np.pi*np.cumsum(140+154*q)/SR)*(1-.4*q)),e["t"],.13,-.2); put(glass(1175,1.),e["t"]+.60,.30); put(wood(520,.12),e["t"]+.60,.24)
def S_ship(put,e):
    put(thud(58,.9),e["t"]+.10,.60); put(scrape(.7,140,620,18,9),e["t"]+.15,.34,-.3); put(noise(.55,300,3800,41)*np.sin(np.pi*np.linspace(0,1,int(.55*SR)))**1.6,e["t"]+.45,.17,.3); put(thud(58,.9),e["t"]+1.12,.45); put(noise(.5,300,3800,42)*np.sin(np.pi*np.linspace(0,1,int(.5*SR)))**1.6,e["t"]+1.42,.13,-.3); put(pluck(147,1.2),e["t"]+.12,.20)
def S_splash(put,e): put(water(1.5),e["t"]-.05,.62); put(bubbles(1.7,8,70),e["t"]+.35,.26,.1); put(thud(44,1.1),e["t"]+.42,.55)
def S_sink(put,e):
    d=1.55; t=T(d); f=392*2**(-1.35*t/d); put(fade((np.sin(2*np.pi*np.cumsum(f)/SR)+.3*np.sin(4*np.pi*np.cumsum(f)/SR))*np.sin(np.pi*t/d)**.7),e["t"],.085); put(bubbles(1.5,18,46),e["t"]+.05,.17,-.2)
def S_thud(put,e): put(thud(52,.9),e["t"],1.0); put(clay(300,2.2,33),e["t"],.30); put(noise(.8,500,4200,43)*np.exp(-T(.8)/.17),e["t"]+.01,.26); put(crumbs(.5,30,24),e["t"]+.03,.20); put(glass(880,.8),e["t"]+.01,.10)
def S_swim(put,e): put(whoosh(.9,70,520,pk=.5,seed=66),e["t"],.60); put(ring(740,2.2,.9,.9),e["t"]+.42,.26,.5); put(ring(988,1.8,.7,.8),e["t"]+.56,.18,.6); put(bubbles(.6,28,12),e["t"]+.2,.12,.4)
def S_low(put,e): put(whoosh(1.2,60,400,pk=.6,seed=67),e["t"],.55); put(thud(46,1.),e["t"]+.52,.70); put(pluck(98,1.6),e["t"]+.52,.40)
def S_veil(put,e): d=.80; t=T(d); put(noise(d,260,5200,44)*np.exp(-((t-.32)/.17)**2),e["t"],.34); put(whoosh(.5,120,1500,pk=.7,seed=68),e["t"],.38)
def S_draw(put,e):
    r=np.random.default_rng(33); d=e["dur"]
    for i in range(22): put(glass(1480+900*(i%5)/5+300*r.random(),.16,i),e["t"]+d*(i/22)**.95,.085+.05*r.random(),r.uniform(-.6,.6))
def S_empty(put,e): put(pluck(110,1.4),e["t"],.52); put(wood(140,.4),e["t"],.34); put(ring(165,1.5,.55,.4),e["t"],.20)
def S_turn2(put,e):
    for i in range(9): put(glass(1760 if i%2 else 1480,.12,i),e["t"]+e["dur"]*i/9,.085,-.5+i/9)
def S_land(put,e): put(whoosh(.42,220,2600,pk=.92,seed=69),e["t"]-.42,.40); put(wood(205,.4),e["t"]+.03,.85); put(thud(68,.55),e["t"]+.03,.80); put(glass(1046,1.),e["t"]+.035,.34); put(clay(640,1.2,35),e["t"]+.03,.36); put(stone(.5,36),e["t"]+.10,.26)
# balance against the voice (measured: every cue about 7 to 15 dB under it)
GAIN=dict(turn=2.2,lift=1.36,wind=1.1,shine=3.,card=2.5,spot=.95,split=1.05,tones=2.1,match=.86,sun=1.05,narrow=1.7,ship=.5,splash=.73,sink=1.7,thud=.61,swim=1.66,veil=1.05,draw=2.5,empty=1.17,turn2=1.9,land=.75)
def make(ep,ev,dur):
    N=int(dur*SR); fx=np.zeros((N+4*SR,2)); AT.clear(); [AT.setdefault(e['snd'],e['t']) for e in ev if e.get('snd')]
    def put(x,t,g=1.,pan=0.):
        i=int(t*SR)
        if i<0: x=x[-i:]; i=0
        m=min(len(x),len(fx)-i)
        if m>0: fx[i:i+m,0]+=x[:m]*g*np.sqrt(.5*(1-pan)); fx[i:i+m,1]+=x[:m]*g*np.sqrt(.5*(1+pan))
    put(wood(205,.4),0.,.36); put(glass(1046,1.),0.,.20); put(thud(68,.5),0.,.30)          # frame 0 is not silent: the stone has just touched the wood
    for e in ev:
        if e.get("snd"): k=GAIN.get(e["snd"],1.); globals()["S_"+e["snd"]](lambda x,t,g=1.,pan=0.:put(x,t,g*k,pan),e)
    r=np.random.default_rng(11); ir=np.stack([r.standard_normal(int(1.5*SR))*np.exp(-T(1.5)/.33) for _ in(0,1)],1); ir=np.stack([bp(ir[:,i],180,5200) for i in(0,1)],1); ir/=np.sqrt((ir**2).sum(0))
    t=np.arange(N)/SR; env=np.ones(N); a,b=AT["splash"]+.35,AT["veil"]+.30                 # under water: the room tone goes down, a deep moving rumble and single bubbles come
    uw=np.clip((t-a)/.5,0,1)*np.clip((b-t)/.30,0,1); env*=1-.45*uw; d=b-a+.2; put(noise(d,38,210,45)*slow(d,1.3,9)*np.clip(T(d)/.5,0,1)*np.clip((d-T(d))/.35,0,1),a,.42)
    for i in range(7): put(bubbles(.35,70+i,4),a+1.6+i*.72,.09,(-1)**i*.6)
    wet=np.stack([fftconvolve(fx[:,i],ir[:,i])[:len(fx)] for i in(0,1)],1); fxm=(fx+.30*wet)[:N]
    # low bed: slow, open fifths, no melody
    bed=np.zeros((N,2)); lp=2*np.pi*round(dur*73.4)/dur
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
