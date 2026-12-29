"""Sounds of the stone sphere episode, all computed from the event times of the page. make(ep, events, dur) -> tmp/epNN.mix.wav
Helpers and the mixing (room, bed, voice, loudness) follow sound.py; the material here is stone, earth, leaves and a glow of gold."""
import numpy as np, json, os, subprocess
from scipy.signal import fftconvolve
from sound import bp, T, thud, rubble, whoosh, wood, ring, SR
H = os.path.dirname(os.path.abspath(__file__))


def knock(f=900, d=.18, seed=1, low=.6):                                     # stone on stone
    t = T(d); n = np.random.default_rng(seed).standard_normal(len(t))
    return bp(n, f * .55, min(11000, f * 2.8)) * np.exp(-t / .011) * 1.4 + .45 * np.sin(2 * np.pi * f * t) * np.exp(-t / .016) + .28 * np.sin(2 * np.pi * f * 1.83 * t) * np.exp(-t / .009) + low * np.sin(2 * np.pi * f * .19 * t) * np.exp(-t / .05)


def boom(d=2.6, seed=3):                                                     # the blast: crack, body, long low tail
    t = T(d); r = np.random.default_rng(seed); n = r.standard_normal(len(t))
    x = 1.5 * np.sin(2 * np.pi * np.cumsum(34 + 95 * np.exp(-t / .035)) / SR) * np.exp(-t / .42) + bp(n, 30, 240) * np.exp(-t / .55) * 1.9 + bp(n, 240, 3200) * np.exp(-t / .10) * 1.3 + bp(n, 2500, 12000) * np.exp(-t / .018) * 1.1
    return np.tanh(1.5 * x) * (1 - np.exp(-t / .0008))


def roll(d, seed=1, lo=45, hi=340, bumps=9.):                                # a heavy ball on the ground
    t = T(d); r = np.random.default_rng(seed); n = r.standard_normal(len(t)); k = int(SR / bumps); a = np.interp(np.arange(len(t)), np.arange(0, len(t) + k, k), r.uniform(.35, 1., len(range(0, len(t) + k, k))))
    return (bp(n, lo, hi) * 1.6 + bp(n, hi, hi * 5) * .16) * a


def glow(d, seed=2):                                                         # gold: a quiet cluster that shivers
    t = T(d); r = np.random.default_rng(seed); o = 0
    for i, (f, a) in enumerate(((587, .8), (880, 1.), (1175, .7), (1760, .5), (2349, .32), (3520, .16))): o = o + a * np.sin(2 * np.pi * f * t * (1 + .0005 * np.sin(4.1 * t + i))) * (.55 + .45 * np.sin(2 * np.pi * (.8 + .37 * i) * t + r.uniform(0, 6)))
    return o


def leaf(d=.5, seed=1):
    t = T(d); r = np.random.default_rng(seed); n = r.standard_normal(len(t)); e = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 1.4 * (.5 + .5 * np.abs(np.sin(2 * np.pi * (17 + 9 * r.random()) * t))); return bp(n, 1400, 8000) * e + .5 * bp(n, 300, 1400) * e


def fade(x, a=.05, b=.1):
    x = x.copy(); i, j = int(a * SR), int(b * SR); x[:i] *= np.linspace(0, 1, i); x[-j:] *= np.linspace(1, 0, j) ** 1.5; return x


def make(ep, ev, dur):
    N = int(dur * SR); fx = np.zeros((N + 4 * SR, 2)); R = np.random.default_rng(17); X = {}
    for e in ev: X.setdefault(e["do"], e)

    def put(x, t, g=1., pan=0.):
        i = max(0, int(t * SR)); x = x[max(0, -int(t * SR)):]; x = x[:len(fx) - i]; fx[i:i + len(x), 0] += x * g * np.sqrt(.5 * (1 - pan)); fx[i:i + len(x), 1] += x * g * np.sqrt(.5 * (1 + pan))
    B, D, G = X["blast"]["t"], X["dud"]["t"], X["glow"]["t"]
    # the gold inside: already there on frame 0, it swells once more at the end, so the loop has no hole
    put(fade(glow(B + .1), .002, .1), 0., .050); put(roll(B + .05, 5, 30, 200, 30), 0., .55)
    for k in range(5): put(knock(1500 + 300 * k, .08, k + 1, .2), .02 + k * .045, .16, -.4 + .2 * k)
    put(boom(), B, 1.05); put(rubble(1.7, 5, 170), B + .02, .60); put(whoosh(.7, 120, 2600, pk=.12, seed=3), B, .40)
    t = T(D - B - .25); put(fade(roll(len(t) / SR, 8, 28, 130, 3.), .5, .5), B + .30, .62)                         # slow motion: deep air
    g = glow(D - B - .4, 4); put(fade(g * np.linspace(.35, 1., len(g)) ** 1.6, .5, .05), B + .45, .052)
    for k in range(16): x = B + .5 + (D - B - .8) * R.random(); put(knock(1300 + 1900 * R.random(), .10, 50 + k, .1), x, .06 + .05 * R.random(), R.uniform(-.8, .8))
    # it goes out, the pieces fall
    t = T(.34); put(np.sin(2 * np.pi * np.cumsum(420 * np.exp(-t / .10) + 45) / SR) * np.exp(-t / .13), D - .02, .32)
    for k in range(15): x = D + .36 + .36 * R.random() ** .8; f = 210 + 260 * R.random(); put(knock(f, .3, 80 + k, 1.2), x, .30 + .35 * R.random(), R.uniform(-.7, .7)); put(thud(48 + 26 * R.random(), .5), x, .24)
    put(thud(44, 1.), D + .52, .95); put(rubble(.9, 9, 90), D + .50, .42)
    # back together, the raw boulder closes around it
    m = X["mend"]; put(rubble(.62, 6, 120, True)[-int(.95 * SR):], m["t"] - .35, .40); put(whoosh(m["dur"], 140, 2000, pk=.92, seed=17), m["t"], .30); put(knock(260, .3, 7, 1.4), m["t"] + m["dur"] - .02, .55)
    q = X["rough"]; put(whoosh(.45, 160, 1500, pk=.8, seed=18), q["t"], .26); put(thud(52, .5), q["t"] + q["dur"] - .05, .62)
    for k in range(7): put(knock(300 + 60 * k, .2, 20 + k, 1.), q["t"] + q["dur"] * (.45 + .09 * k), .20, R.uniform(-.6, .6))
    # blows of a hammer stone
    p = X["peck"]; n = p["hits"]
    for h in range(n):
        x = p["t"] + (p["t1"] - p["t"]) * h / (n - 1); pan = .5 * (-1) ** h; put(knock(1180 + 420 * R.random(), .2, 120 + h, .9), x, .62, pan); put(knock(300 + 60 * R.random(), .2, 140 + h, 1.), x, .30, pan)
        for k in range(5): put(knock(2400 + 2600 * R.random(), .07, 160 + 9 * h + k, .1), x + .05 + .22 * R.random(), .07, R.uniform(-.7, .7))
        if h % 3 == 1: put(knock(240, .3, 260 + h, 1.4), x + .30, .26, -pan)
    put(whoosh(X["age"]["dur"] + .3, 200, 2400, pk=.55, seed=44), X["age"]["t"], .20)
    # person, ruler, the heavy drop
    put(wood(190, .25), X["man"]["t"] + .20, .34, .5); g = X["gauge"]; put(whoosh(.45, 700, 5000, pk=.8, seed=23), g["t"], .14); put(ring(1240, .9, .28, .5), g["t"] + .45, .07)
    for k in range(13): put(wood(1500, .05), g["t"] + .08 + k * .030, .05, -.6 + .1 * k)
    l = X["lift"]; d = l["hitT"] - l["t"]; put(fade(roll(d - .2, 12, 40, 240, 22), .08, .15), l["t"], .48); t = T(d - .24); put(np.sin(2 * np.pi * np.cumsum(58 + 50 * t / t[-1]) / SR) * np.sin(np.pi * t / t[-1]) ** .7, l["t"], .20)
    put(boom(1.9, 9), l["hitT"], .82); put(thud(36, 1.3), l["hitT"], .9); put(rubble(1.1, 14, 80), l["hitT"] + .02, .34)
    # 299 more
    r0, r1 = X["rollin"]["t"], X["rollin"]["t1"]
    for s in (-1, 1): put(fade(roll(1.75, 30 + s, 42, 360, 14), .15, .55), r0, .55, .65 * s); put(fade(roll(1.6, 34 + s, 42, 360, 14), .20, .8), r1, .52, .65 * s)
    for k in range(46): x = r0 + .50 + .95 * R.random() ** .8; f = 240 + 700 * R.random() ** 2; put(knock(f, .16, 300 + k, .8), x, .09 + .12 * R.random(), R.uniform(-.9, .9))
    put(whoosh(.6, 110, 1300, pk=.7, seed=60), r0 - .1, .28)
    # leaves
    p = X["plants"]
    for k in range(16): put(leaf(.42 + .2 * R.random(), 400 + k), p["t"] + .045 * k * (.7 + .6 * R.random()), .13, R.uniform(-.9, .9))
    put(thud(58, .4), p["t"] + .05, .34); put(whoosh(.5, 200, 3000, pk=.5, seed=61), p["t1"], .34)
    # the plan
    put(whoosh(.8, 100, 1500, pk=.55, seed=62), p["t1"], .34); f = X["five"]
    for i in range(5):
        x = f["t"] + .10 * i; s = (.6, .5, .6, -.6, -.6)[i]; put(fade(roll(.72, 500 + i, 50, 420, 16), .24, .25), x, .40, s); put(thud(60 + 4 * i, .4), x + .70, .30, s * .5); put(knock(260 + 30 * i, .2, 510 + i, 1.), x + .70, .18, s * .5)
        x = f["t1"] + .09 * i; put(fade(roll(.85, 520 + i, 45, 380, 12), .06, .45), x, .46, s); put(thud(66 - 4 * i, .35), x + .02, .24, s * .4)
    if "ring" in X: q = X["ring"]; put(whoosh(q["dur"], 500, 4200, pk=.85, seed=68), q["t"], .13); put(ring(587, 1.2, .5, .5), q["t"] + q["dur"] - .06, .10)
    L = X["lines"]
    for i, h in enumerate((330, 392, 494)): put(ring(h, 1.3, .55, .5), L["t"] + .20 * i, .10, .4); put(whoosh(.24, 700, 4200, pk=.6, seed=70 + i), L["t"] + .20 * i, .09, .4)
    for i, h in enumerate((294, 370, 440)): put(ring(h, 1.3, .55, .5), L["twoT"] + .20 * i, .10, -.4); put(whoosh(.24, 700, 4200, pk=.6, seed=74 + i), L["twoT"] + .20 * i, .09, -.4)
    t = T(.66); u = t / t[-1]; put(np.sin(2 * np.pi * np.cumsum(330 + 330 * u ** 1.5) / SR) * np.sin(np.pi * u) ** .6, L["lineT"], .075); put(whoosh(.66, 300, 4000, pk=.9, seed=79), L["lineT"], .18); put(ring(660, 2.2, 1., .6), L["lineT"] + .62, .15); put(thud(70, .4), L["lineT"] + .62, .30)
    for i in range(3): put(wood(900 + 160 * i, .08), L["nT"] + .09 * i, .14)
    put(ring(220, 3., 1.5, .3), L["nT"] + .35, .10); t = T(.6); put(np.sin(2 * np.pi * np.cumsum(520 * np.exp(-t / .22) + 60) / SR) * np.exp(-t / .22), L["t1"], .12)
    # the last one: camera down, it cracks, the gold comes back
    put(whoosh(1.2, 100, 1500, pk=.6, seed=80), G - .75, .34)
    for k, x in enumerate((0, .05, .13, .24, .30, .42, .55, .70, .88, 1.02)): put(knock(700 + 900 * R.random(), .16, 600 + k, .9), G + x, .42 * (1 - .05 * k), R.uniform(-.5, .5))
    put(thud(50, .7), G, .6); e = dur - G; g = glow(e, 2); put(g * np.linspace(0, 1, len(g)) ** 1.2, G, .052); put(fade(roll(e, 5, 30, 200, 30), .25, .004), G, .55)
    # --- room, bed, voice, loudness: as in sound.py
    r = np.random.default_rng(11); ir = np.stack([r.standard_normal(int(1.5 * SR)) * np.exp(-T(1.5) / .33) for _ in (0, 1)], 1); ir = np.stack([bp(ir[:, i], 180, 5200) for i in (0, 1)], 1); ir /= np.sqrt((ir ** 2).sum(0))
    wet = np.stack([fftconvolve(fx[:, i], ir[:, i])[:len(fx)] for i in (0, 1)], 1); fxm = fx + .30 * wet
    t = np.arange(N) / SR; bed = np.zeros((N, 2)); lp = 2 * np.pi * round(dur * 65.4) / dur
    for i, (m_, a, dt) in enumerate(((.5, .8, 0), (1, 1, .13), (1, 1, -.17), (1.5, .45, .09), (2, .30, .21), (2.67, .12, -.2), (3, .10, .3))):
        ph = (lp * m_ + 2 * np.pi * round(dt * dur) / dur) * t; s = a * (np.sin(ph) + .25 * np.sin(2 * ph + 1) + .12 * np.sin(3 * ph)); q = .5 + .35 * np.sin(i * 2.1); bed[:, 0] += s * np.sqrt(1 - q); bed[:, 1] += s * np.sqrt(q)
    k = round(dur * .9); bed *= (.75 + .25 * np.cos(2 * np.pi * k * t / dur) ** 2)[:, None]; bed += bp(np.random.default_rng(2).standard_normal(N), 150, 1100)[:, None] * .35
    env = np.ones(N) * (1 - .8 * np.exp(-((t - (D + .15)) / .30) ** 2))                                                # a hole of silence when the gold goes out
    v = np.load(f"{H}/tmp/{ep}.voice.npy")[:N].astype(float); v = np.pad(v, (0, N - len(v))); v = bp(v, 75, 20001)
    e = np.sqrt(np.convolve(v * v, np.ones(960) / 960, "same")) + 1e-6; g = np.minimum(1, (.10 / e)) ** .35; g = np.convolve(g, np.ones(960) / 960, "same"); v = v * g; v = v + .18 * bp(v, 2500, 9000); v /= np.sqrt((v[np.abs(v) > .01] ** 2).mean())
    duck = np.convolve(np.minimum(1, np.abs(v)), np.ones(4800) / 4800, "same"); fxm = fxm[:N] * (1 - .42 * np.minimum(1, duck * 1.6))[:, None]
    m = .125 * v[:, None] + .33 * fxm + .0085 * bed * env[:, None]; m = np.tanh(m * 1.15) / 1.15; m[-240:] *= np.linspace(1, .0, 240)[:, None]
    raw = f"{H}/tmp/{ep}.raw.wav"; import scipy.io.wavfile as wf; wf.write(raw, SR, m.astype(np.float32))
    x = subprocess.run(["ffmpeg", "-nostdin", "-i", raw, "-af", "loudnorm=I=-15:TP=-1.8:LRA=11:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr; j = json.loads(x[x.rindex("{"):x.rindex("}") + 1])
    out = f"{H}/tmp/{ep}.mix.wav"; subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", raw, "-af", f"loudnorm=I=-15:TP=-1.8:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true,alimiter=limit=.80:level=false,aresample=48000", out], check=True); return out
