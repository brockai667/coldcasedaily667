"""bench.py <name> <n> <scale> <times> -- <chrome args...>   measures seconds per frame of the page and saves PNG stills"""
import sys, os, json, time, threading, functools, http.server, platform
from playwright.sync_api import sync_playwright
H = os.path.dirname(os.path.abspath(__file__))
name, n, sc, times = sys.argv[1], int(sys.argv[2]), float(sys.argv[3]), [float(x) for x in sys.argv[4].split(",")]
extra = sys.argv[6:]
web = os.environ.get("WEB", "web"); ep = os.environ.get("EP", "ep02")
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *x): pass
S.extensions_map = {**S.extensions_map, ".js": "text/javascript"}
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(S, directory=H))
threading.Thread(target=srv.serve_forever, daemon=True).start()
W, Hh = round(1080 * sc), round(1920 * sc)
os.makedirs(H + "/stills", exist_ok=True)
res = dict(name=name, n=n, scale=sc, args=extra, cpu=platform.processor(), cores=os.cpu_count(), frames=[])
try:
    print(open("/proc/cpuinfo").read().split("model name")[1].split("\n")[0], os.cpu_count(), flush=True)
except Exception:
    print(platform.platform(), platform.processor(), os.cpu_count(), flush=True)
kw = {}
if os.environ.get("CHANNEL"): kw["channel"] = os.environ["CHANNEL"]
with sync_playwright() as p:
    br = p.chromium.launch(args=extra + ["--ignore-gpu-blocklist"], **kw)
    print("browser", br.version, flush=True)
    pg = br.new_page(viewport=dict(width=W, height=Hh)); pg.set_default_timeout(900000)
    errs = []
    pg.on("console", lambda m: print("  js", m.type, m.text[:300], flush=True) if m.type in ("error", "warning") else None)
    pg.on("pageerror", lambda e: (errs.append(str(e)), print("  ERR", str(e)[:600], flush=True)))
    info = pg.evaluate("""()=>{const c=document.createElement('canvas');const g=c.getContext('webgl2');if(!g)return 'no webgl2';const d=g.getExtension('WEBGL_debug_renderer_info');return [d?g.getParameter(d.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER),!!g.getExtension('EXT_float_blend'),!!g.getExtension('EXT_color_buffer_float'),!!g.getExtension('OES_texture_float_linear'),g.getParameter(g.MAX_TEXTURE_SIZE)].join(' | ')}""")
    print("renderer", info, flush=True); res["renderer"] = info
    t = time.time(); pg.goto(f"http://127.0.0.1:{srv.server_port}/{web}/index.html?ep={ep}&n={n}&s={sc}", wait_until="commit")
    while not pg.evaluate("window.READY===true"):
        if errs or time.time() - t > 1500: print("page did not start", errs[:3]); sys.exit(1)
        time.sleep(.5)
    res["ready"] = round(time.time() - t, 1); print("ready", res["ready"], flush=True)
    for s in times:
        for k in range(2):
            t = time.time(); ms = pg.evaluate(f"seek({s + k / 30})"); t1 = time.time()
            pg.screenshot(path=f"{H}/stills/{name}_{s:05.2f}.png") if k == 0 else pg.screenshot(type="jpeg", quality=96)
            t2 = time.time(); res["frames"].append([s + k / 30, round(t1 - t, 2), round(t2 - t1, 2)])
            print(f"{name} t={s + k / 30:.3f} seek {t1 - t:.2f} s, screenshot {t2 - t1:.2f} s", flush=True)
    br.close()
json.dump(res, open(f"{H}/stills/{name}.json", "w"), indent=0)
a = [f[1] + f[2] for f in res["frames"]]; print(f"RESULT {name}: {sum(a) / len(a):.2f} s per frame, ready {res['ready']} s, {info}")
