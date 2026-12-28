"""bench5.py <web> <ep> <n> <times> [scale]: the same pictures drawn the old way and by defer.js: time and difference"""
import sys, os, io, time, threading, functools, http.server
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
H = os.path.dirname(os.path.abspath(__file__)); web, ep, n, T = sys.argv[1], sys.argv[2], sys.argv[3], [float(v) for v in sys.argv[4].split(",")]; SC = sys.argv[5] if len(sys.argv) > 5 else "1"
OLD = "R.setRenderTarget(rt);R.autoClear=true;R.render(sc,cam);"; NEW = [False]; GPU = os.environ.get("GPU") == "1"
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *x): pass
    def end_headers(s): s.send_header("Cache-Control", "no-store"); super().end_headers()
    def do_GET(s):
        f = s.path.split("?")[0]; b = None
        if NEW[0] and f.endswith("/stage.js"):
            t = open(s.translate_path(s.path), encoding="utf-8").read(); assert t.count(OLD) == 1, "stage.js"
            b = ("import {defer as DEFER} from './defer.js';let DEF=null;\n" + t.replace(OLD, "(DEF??=DEFER(R,sc))(cam,rt);")).encode()
        if f.endswith("/defer.js"):
            t = open(H + "/defer.js", encoding="utf-8").read(); assert t.count("window.DEFER={") == 1
            t = t.replace("window.DEFER={", "window.DR=R;window.DEFER={").replace("/*T:start*/", "TICK();").replace("/*T:write*/", "TICK('write');").replace("/*T:draw*/", "TICK('draw');")
            t += "\nlet T0=0,TB=new Float32Array(4);function TICK(k){const p=window.PROF;if(!p)return;const g=window.DR.getContext();g.readPixels(0,0,1,1,g.RGBA,g.FLOAT,TB);const n=performance.now();if(k)p[k]=(p[k]||0)+n-T0;T0=n;}\n"; b = t.encode()
        if b is None: return super().do_GET()
        s.send_response(200); s.send_header("Content-Type", "text/javascript"); s.send_header("Content-Length", str(len(b))); s.end_headers(); s.wfile.write(b)
S.extensions_map = {**S.extensions_map, ".js": "text/javascript"}
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(S, directory=os.environ.get('BASE', H))); threading.Thread(target=srv.serve_forever, daemon=True).start()
ARGS = ["--ignore-gpu-blocklist", "--font-render-hinting=none"] + ([] if GPU else ["--use-angle=vulkan", "--enable-features=Vulkan", "--disable-vulkan-surface"])
os.makedirs("stills", exist_ok=True); P = {}; TM = {}
with sync_playwright() as p:
    for k in ("old", "new"):
        NEW[0] = k == "new"; br = p.chromium.launch(args=ARGS, **(dict(channel="chrome") if GPU else {})); s = float(SC)
        pg = br.new_page(viewport=dict(width=round(1080 * s), height=round(1920 * s))); pg.set_default_timeout(900000); errs = []
        pg.on("pageerror", lambda e: (errs.append(1), print("  ERR", str(e)[:1500], flush=True))); pg.on("console", lambda m: print("  js", m.text[:3000], flush=True) if m.type == "error" else None)
        t = time.time(); pg.goto(f"http://127.0.0.1:{srv.server_port}/{web}/index.html?ep={ep}&n={n}&s={SC}", wait_until="commit")
        while not pg.evaluate("window.READY===true"):
            if errs or time.time() - t > 600: sys.exit(1)
            time.sleep(.3)
        r = time.time() - t; pg.evaluate(f"seek({T[0] + 1})"); print(k, f"ready {r:.0f} s", pg.evaluate("JSON.stringify(window.DEFER||null)+' '+(()=>{const c=document.createElement('canvas').getContext('webgl2');const e=c.getExtension('WEBGL_debug_renderer_info');return c.getParameter(e.UNMASKED_RENDERER_WEBGL)})()"), flush=True)
        for q in T:
            t = time.time(); pg.evaluate(f"seek({q})"); TM[k, q] = time.time() - t; b = pg.screenshot(); P[k, q] = np.asarray(Image.open(io.BytesIO(b)).convert("RGB")).astype(float); open(f"stills/{ep}_{k}_{q:05.2f}.png", "wb").write(b)
        if k == "new":
            for q in T[:2]:
                for a in ("true", "false"):                                          # where the time goes, with and without new shadows
                    t = time.time(); r = pg.evaluate(f"(async()=>{{window.PROF={{}};DR.shadowMap.autoUpdate={a};await seek({q}+.01);const p=JSON.stringify(PROF);window.PROF=null;DR.shadowMap.autoUpdate=true;return p}})()"); print(f"PROF t={q} shadows {a}: {time.time() - t:.2f} s in total, ms: {r}", flush=True)
            pg.goto(f"http://127.0.0.1:{srv.server_port}/{web}/index.html?ep={ep}&n=18&s={SC}", wait_until="commit"); pg.wait_for_function("window.READY===true", timeout=900000); pg.evaluate(f"seek({T[0] + 1})")
            for q in T: t = time.time(); pg.evaluate(f"seek({q})"); print(f"FULL new n=18 t={q}: {time.time() - t:.2f} s", flush=True)
        br.close()
for q in T:
    d = P["old", q] - P["new", q]; m = (d ** 2).mean(); print(f"RESULT {ep} t={q:5.2f}: old {TM['old', q]:6.2f} s, new {TM['new', q]:6.2f} s = {TM['old', q] / TM['new', q]:.2f} times faster, PSNR {10 * np.log10(255 ** 2 / max(m, 1e-9)):.1f} dB, largest difference {np.abs(d).max():.0f}, points that differ by more than 8: {100 * (np.abs(d).max(2) > 8).mean():.3f} %, mean {P['old', q].mean():.2f} -> {P['new', q].mean():.2f}", flush=True)
