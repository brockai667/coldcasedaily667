# -*- coding: utf-8 -*-
"""ColdCase in the cloud, the part that runs on GitHub (case-render.yml):  kroky.py priprava | obraz <part> | spoj
The branch holds a copy of the format folder; everything about this one episode is in case.json, written by posli.py."""
import sys, os, json, time, shutil, subprocess, threading, functools, http.server, importlib
H = os.path.dirname(os.path.abspath(__file__)); os.chdir(H); sys.path.insert(0, H)
C = json.load(open("case.json", encoding="utf-8")); EP, WEB, SLUG, NS, FPS = C["ep"], C["web"], C["slug"], C["n"], 30
# a Mac runner has a small graphics card (about 2 s per frame); Linux draws on the processor with Mesa lavapipe (16 to 31 s, with defer.js about half; SwiftShader 120 s)
GL = ["--ignore-gpu-blocklist"] + (["--use-angle=metal", "--enable-gpu"] if sys.platform == "darwin" else ["--use-angle=vulkan", "--enable-features=Vulkan", "--disable-vulkan-surface", "--font-render-hinting=none"])
SEEK = "(async()=>{await seek(%s);return document.querySelector('canvas').getContext('webgl2').isContextLost()})()"
# the page draws up to ten whole pictures before it is ready, only to compile everything early; here that would cost minutes on every machine
SKIP = "(()=>{let f,r=false;const d=(k,g,s)=>Object.defineProperty(window,k,{get:g,set:s});d('seek',()=>r?f:async()=>0,v=>{f=v});d('READY',()=>r,v=>{r=v})})()"


def run(*c, **k):
    subprocess.run([str(x) for x in c], check=True, **k)


def once():
    """only on this machine: stage.js draws through defer.js, which colours every visible point once, not once for every triangle"""
    f = f"{WEB}/stage.js"; s = open(f, encoding="utf-8").read(); a = "R.setRenderTarget(rt);R.autoClear=true;R.render(sc,cam);"
    if s.count(a) != 1: return False
    shutil.copy("defer.js", "web"); open(f, "w", encoding="utf-8", newline="").write("import {defer as DEFER} from '../web/defer.js';let DEF=null;" + s.replace(a, "(DEF??=DEFER(R,sc))(cam,rt);")); return True


def same(p, dur):
    """8 pictures drawn both ways; defer.js is used for the episode only when they look the same (two machines differ by about 30 to 38 dB)"""
    import io; import numpy as np; from PIL import Image
    T = [round(dur * (k + .5) / 8, 2) for k in range(8)]; A = {}
    try:
        for off in ("true", "false"):
            p.pg.evaluate(f"window.DEFER_OFF={off}")
            for t in T: p.pg.evaluate(SEEK % t); A[off, t] = np.asarray(Image.open(io.BytesIO(p.pg.screenshot())).convert("RGB")).astype(np.float32)
    except Exception as e: p.errs.append(str(e)[:300])
    err, p.errs = p.errs, []
    if err: return False, "defer.js does not work with this page, drawn the plain way: " + err[0][:200].replace("\n", " ")
    D = {t: np.abs(A["true", t] - A["false", t]) for t in T}; Q = {t: 10 * np.log10(255 ** 2 / max(float((D[t] ** 2).mean()), 1e-6)) for t in T}; far = {t: 100 * float((D[t].max(2) > 24).mean()) for t in T}
    w = min(T, key=Q.get); os.makedirs("out/data", exist_ok=True); h = lambda m: np.clip(m, 0, 255).astype(np.uint8); Image.fromarray(np.hstack([h(A["true", w]), h(A["false", w]), h(D[w] * 6)])).save("out/data/plain-once-difference.jpg", quality=90)
    ok = bool(min(Q.values()) > 38 and max(far.values()) < .5); big = p.pg.evaluate("window.DEFER?DEFER.meshes+' meshes, '+DEFER.materials+' materials':'no big mesh'")
    return ok, f"every point coloured once ({big}): 8 test pictures against the plain way, worst {Q[w]:.1f} dB at {w} s, at most {max(far.values()):.2f} % of the points visibly different" + ("" if ok else " -> NOT the same, drawn the plain way")


class Page:
    """the episode's page in a headless browser; the same address and the same calls as render.py"""
    def __init__(s, n, skip=False):
        from playwright.sync_api import sync_playwright
        class S(http.server.SimpleHTTPRequestHandler):
            def log_message(s, *x): pass
        S.extensions_map = {**S.extensions_map, ".js": "text/javascript"}
        srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(S, directory=H)); threading.Thread(target=srv.serve_forever, daemon=True).start()
        s.url = f"http://127.0.0.1:{srv.server_port}/{WEB}/index.html?ep={EP}&n={n}&s=1"; s.errs = []; s.skip = skip; s.br = None; s.p = sync_playwright().start(); s.open()

    def log(s, m):
        if m.type not in ("error", "warning") or any(k in m.text for k in ("GPU stall", "X4122")): return
        u = (m.location or {}).get("url", "")
        if "404" in m.text: return "favicon" in u or print("  file not found:", u.split("/", 3)[-1], flush=True)
        print("  js:", m.text[:600], flush=True)
        if m.type == "error": s.errs.append(m.text[:300])

    def open(s):
        if s.br:
            try: s.br.close()
            except Exception: pass
        s.br = s.p.chromium.launch(args=GL); s.pg = s.br.new_page(viewport=dict(width=1080, height=1920)); s.pg.set_default_timeout(600000)
        s.pg.on("console", s.log); s.pg.on("pageerror", lambda e: (s.errs.append(str(e)), print("  ERR", str(e)[:900], flush=True)))
        print("browser", s.br.version, s.pg.evaluate("()=>{const g=document.createElement('canvas').getContext('webgl2'),d=g&&g.getExtension('WEBGL_debug_renderer_info');return g?g.getParameter(d?d.UNMASKED_RENDERER_WEBGL:g.RENDERER):'no webgl2'}"), flush=True)
        t = time.time(); s.skip and s.pg.add_init_script(SKIP); s.pg.goto(s.url, wait_until="commit")
        while not s.pg.evaluate("window.READY===true"):
            if s.errs or time.time() - t > 1200: sys.exit("::error::page did not start: " + "; ".join(s.errs[:3]))
            time.sleep(.3)
        if s.skip: s.pg.evaluate(SEEK % 0)
        print(f"ready {time.time() - t:.1f}s", flush=True)

    def close(s): s.br.close(); s.p.stop()


def early(dur):
    """texts, length and sound are final before the first picture is drawn: the same check.py on a grey film, so a text that goes by too fast costs 4 minutes, not 50"""
    f = f"out/{EP}.mp4"; run("ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", f"color=gray:s=1080x1920:r={FPS}:d={dur}", "-i", f"tmp/{EP}.mix.wav", "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-shortest", f)
    a = [x.replace("{ep}", EP) for x in C["gate"]]; g = subprocess.run([sys.executable, "-X", "utf8", "check.py", f, *a], capture_output=True, text=True, encoding="utf-8"); os.remove(f)
    bad = [l for l in g.stdout.splitlines() if l.startswith(("FAIL text[", "FAIL length", "FAIL loudness", "FAIL true_peak", "FAIL longest_silence"))]
    if not bad: return print("texts, length and sound pass the gate", flush=True)
    os.makedirs("hotove", exist_ok=True); open(f"hotove/{SLUG}-gate.txt", "w", encoding="utf-8").write(f"$ check.py {' '.join(a)}\n" + "\n".join(bad) + "\nGATE FAIL (found before drawing: texts, length and sound; correct this and send the episode again)\n"); sys.exit("::error::gate, before drawing: " + " | ".join(bad))


def priprava():
    """meshes, voice (only when the author sent none), text layout and event times from the page, sound, list of parts"""
    t = time.time(); os.makedirs("tmp", exist_ok=True); os.makedirs("out", exist_ok=True); os.makedirs(f"{WEB}/geo", exist_ok=True); os.makedirs("web/geo", exist_ok=True)
    gho = lambda x: os.environ.get("GITHUB_OUTPUT") and open(os.environ["GITHUB_OUTPUT"], "a").write(x); gho(f"slug={SLUG}\n")
    ps = [(g, subprocess.Popen([sys.executable, "-u", "-X", "utf8", g])) for g in C["geo"]]
    if any(p.wait() for _, p in ps): sys.exit("::error::mesh script failed: " + ", ".join(g for g, p in ps if p.returncode))
    print(f"meshes {time.time() - t:.0f}s", flush=True)
    for f in C["files"]:
        if not os.path.exists(f): print(f"::warning::{f} is on the PC, but no geo script of this run made it (posli.py --geo or --plus)", flush=True)
    if not (os.path.exists(f"tmp/{EP}.voice.npy") and os.path.exists(f"out/{EP}.words.json")):
        import voice; voice.make(EP); print("voice made here", flush=True)
    how = "drawn the plain way"; fast = C["on"] == "linux" and not C["plain"]
    if fast and not once(): fast, how = False, how + ": defer.js did not find its line in stage.js"
    p = Page(1); dur = p.pg.evaluate("DUR"); json.dump(p.pg.evaluate("LAYOUT"), open(f"out/{EP}.layout.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    json.dump(p.pg.evaluate("EV"), open(f"out/{EP}.events.json", "w"), indent=0)
    if fast: fast, how = same(p, dur)
    print(how, flush=True); p.close()
    import make; m = importlib.import_module(C["sound"])                     # an own sound module (like sound_slab) takes the page's events as they are
    mix = m.make(EP, make.events(EP, dur) if C["sound"] == "sound" else json.load(open(f"out/{EP}.events.json")), dur)
    if os.path.abspath(mix) != os.path.abspath(f"tmp/{EP}.mix.wav"): shutil.copy(mix, f"tmp/{EP}.mix.wav")
    C.get("late") or early(dur)
    n = round(dur * FPS); k = min(C["parts"], n); json.dump(dict(frames=n, parts=k, dur=dur, fast=fast, how=how), open("out/plan.json", "w"))
    print(f"{n} frames, {dur:.2f} s, {k} parts, prepared in {time.time() - t:.0f}s", flush=True)
    gho(f"casti={json.dumps(list(range(k)))}\nstroj={dict(mac='macos-15', linux='ubuntu-24.04')[C['on']]}\n")


def obraz(i):
    """one machine: several browsers side by side, because a part of the work of each one runs on a single processor"""
    P = json.load(open("out/plan.json")); os.makedirs("frames", exist_ok=True); P["fast"] and once(); w = C["browsers"] if P["fast"] else 1; t = time.time()
    ps = [subprocess.Popen([sys.executable, "-u", "-X", "utf8", "kroky.py", "kresli", str(i), str(j), str(w)]) for j in range(w)]
    if any([p.wait() for p in ps]): sys.exit("::error::a browser of this part failed, see above")
    n = len(range(i, P["frames"], P["parts"])); print(f"::notice::part {i}: {n} frames, {(time.time() - t) / n:.2f} s each with {w} browsers, start included", flush=True)


def kresli(i, j, w):
    """every k-th frame, so that all parts take the same time; a frame depends only on its own time, never on the frame before"""
    P = json.load(open("out/plan.json")); todo = range(i, P["frames"], P["parts"])[j::w]; p = Page(NS, True); t = time.time(); again = 0
    for m, f in enumerate(todo):
        while True:
            try:
                if p.pg.evaluate(SEEK % (f / FPS)): raise RuntimeError("the graphics context was lost")
                p.pg.screenshot(path=f"frames/{f:05d}.jpg", type="jpeg", quality=96); break
            except Exception as e:
                again += 1; print("  restart at frame", f, type(e).__name__, str(e)[:200], flush=True)
                if again > 6: raise
                p.open()
        if m % 10 == 0: print(f"{m + 1}/{len(todo)} {time.time() - t:.0f}s", flush=True)
    if p.errs: sys.exit("::error::page errors: " + "; ".join(p.errs[:3]))
    p.close()


def seams(f, k):
    """frames came from k machines in turn: is any single frame unlike both neighbours, is any machine a little lighter or darker"""
    import numpy as np
    F = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-vf", "scale=54:96:flags=area", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True).stdout, np.uint8).reshape(-1, 96, 54, 3).astype(np.float32)
    d = lambda a, b: np.abs(a - b).mean((1, 2, 3)); a, b, c = d(F[1:-1], F[:-2]), d(F[2:], F[1:-1]), d(F[2:], F[:-2]); bad = [int(i) + 1 for i in np.flatnonzero(np.minimum(a, b) > 2 + 2 * c)]
    m = F.mean((1, 2, 3)); r = m[1:-1] - (m[2:] + m[:-2]) / 2; q = [float(np.median(r[(np.arange(len(r)) + 1) % k == i])) for i in range(k)]
    return bad, max(map(abs, q)), len(F)


def spoj():
    """one encoding of all frames (same settings as render.py and make.py), sound, small copy, cover, contact sheet, gate"""
    P = json.load(open("out/plan.json")); miss = [f for f in range(P["frames"]) if not os.path.exists(f"frames/{f:05d}.jpg")]
    if miss: sys.exit(f"::error::{len(miss)} frames are missing, first {miss[:5]}")
    pic, out, V = f"tmp/{EP}.pic.mp4", f"out/{EP}.mp4", f"hotove/{SLUG}"; os.makedirs("hotove/data", exist_ok=True)
    run("ffmpeg", "-v", "error", "-y", "-framerate", FPS, "-i", "frames/%05d.jpg", "-vf", "scale=out_range=tv:out_color_matrix=bt709,format=yuv420p", "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-maxrate", "16M", "-bufsize", "32M",
        "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", pic)
    m, wav = round(P["frames"] * 48000 / FPS), f"tmp/{EP}.cut.wav"              # sound exactly as long as the picture; never -shortest: with -c:v copy it loses the last 1 to 3 frames on Ubuntu
    run("ffmpeg", "-v", "error", "-y", "-i", f"tmp/{EP}.mix.wav", "-af", f"aresample=48000,apad=whole_len={m},atrim=end_sample={m}", wav)
    run("ffmpeg", "-v", "error", "-y", "-i", pic, "-i", wav, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out)
    run("ffmpeg", "-v", "error", "-y", "-i", out, "-vf", "scale=720:1280:flags=lanczos", "-c:v", "libx264", "-crf", "27", "-preset", "slow", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", V + "-small.mp4")
    run(sys.executable, "-X", "utf8", "_pas.py", out, V + "-prehlad.jpg", 32, 8, 270)
    shutil.copy(f"frames/{min(P['frames'] - 1, round(C['cover'] * FPS)):05d}.jpg", V + ".jpg"); shutil.copy(out, V + ".mp4")
    for f in (f"out/{EP}.layout.json", f"out/{EP}.events.json", f"out/{EP}.words.json", f"tmp/{EP}.mix.wav", "out/plan.json", "case.json", "out/data/plain-once-difference.jpg"): os.path.exists(f) and shutil.copy(f, "hotove/data")
    a = [x.replace("{ep}", EP) for x in C["gate"]]; g = subprocess.run([sys.executable, "-X", "utf8", "check.py", out, *a], capture_output=True, text=True, encoding="utf-8")
    x = subprocess.run([sys.executable, "-X", "utf8", "extra.py", EP], capture_output=True, text=True, encoding="utf-8")
    own = "faster_whisper" in x.stderr                                          # its last line needs the speech model, which is only on the PC: posli.py adds that line
    snd = len(subprocess.run(["ffmpeg", "-v", "error", "-i", out, "-map", "0:a", "-ac", "1", "-ar", "48000", "-f", "s16le", "-"], capture_output=True).stdout) / 96000; sec = P["frames"] / FPS
    bad, dif, n = seams(out, P["parts"]); ok = not g.returncode and (own or not x.returncode) and not bad and dif < .5 and n == P["frames"] and abs(snd - sec) < .03
    txt = f"$ check.py {' '.join(a)}\n{g.stdout}{g.stderr}\n$ extra.py {EP}\n{x.stdout}{'' if own else x.stderr[-1500:]}\ndrawing: {P['how']}\nlength: picture {n / FPS:.3f} s, sound {snd:.3f} s, wanted {sec:.3f} s\nseams: {n} of {P['frames']} frames, single odd frames {bad or 'none'}, brightness step between machines {dif:.3f} of 255 (allowed 0.5)\nGATE {'PASS' if ok else 'FAIL'}\n"
    open(V + "-gate.txt", "w", encoding="utf-8").write(txt); print(txt, flush=True); sys.exit(0 if ok else 1)


if __name__ == "__main__":
    {"priprava": priprava, "obraz": lambda: obraz(int(sys.argv[2])), "kresli": lambda: kresli(*map(int, sys.argv[2:5])), "spoj": spoj}[sys.argv[1]]()
