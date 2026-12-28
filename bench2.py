"""bench2.py <web> <ep> <times>: seconds per frame and stills of several settings on one Linux machine (Mesa lavapipe)"""
import sys, os, json, time, threading, functools, http.server
from playwright.sync_api import sync_playwright
H = os.path.dirname(os.path.abspath(__file__)); web, ep, times = sys.argv[1], sys.argv[2], [float(x) for x in sys.argv[3].split(",")]
OFF = [False]; OLD = "} else if ( object.isLight ) {"
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *x): pass
    def end_headers(s): s.send_header("Cache-Control", "no-store"); super().end_headers()
    def do_GET(s):
        if OFF[0] and s.path.split("?")[0].endswith("/three.module.js"):
            t = open(s.translate_path(s.path), encoding="utf-8").read(); assert t.count(OLD) == 1
            b = t.replace(OLD, "} else if ( object.isLight && ! ( object.intensity > 0 ) ) {\n\n\t\t\t\t" + OLD).encode()
            s.send_response(200); s.send_header("Content-Type", "text/javascript"); s.send_header("Content-Length", str(len(b))); s.end_headers(); s.wfile.write(b); return
        super().do_GET()
S.extensions_map = {**S.extensions_map, ".js": "text/javascript"}
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(S, directory=H)); threading.Thread(target=srv.serve_forever, daemon=True).start()
cpu = open("/proc/cpuinfo").read(); wide = "avx512f" in cpu; print(cpu.split("model name")[1].split("\n")[0], os.cpu_count(), "avx512" if wide else "no avx512", flush=True)
def busy():
    a = [int(x) for x in open("/proc/stat").readline().split()[1:9]]; return sum(a) - a[3] - a[4], sum(a)
V = [("A18", 18, False, False), ("B18", 18, True, False)] + ([("C18", 18, True, True)] if wide else []) + [("D12", 12, True, False), ("E09", 9, True, False)]
os.makedirs("stills", exist_ok=True); res = dict(cpu=cpu.split("model name")[1].split("\n")[0], wide=wide)
with sync_playwright() as p:
    for name, n, off, w in V:
        OFF[0] = off; env = {**os.environ, **({"LP_NATIVE_VECTOR_WIDTH": "512"} if w else {})}
        br = p.chromium.launch(args=["--ignore-gpu-blocklist", "--use-angle=vulkan", "--enable-features=Vulkan", "--disable-vulkan-surface", "--font-render-hinting=none"], env=env)
        pg = br.new_page(viewport=dict(width=1080, height=1920)); pg.set_default_timeout(600000); errs = []
        pg.on("pageerror", lambda e: (errs.append(str(e)), print("  ERR", str(e)[:500], flush=True)))
        t = time.time(); pg.goto(f"http://127.0.0.1:{srv.server_port}/{web}/index.html?ep={ep}&n={n}&s=1", wait_until="commit")
        while not pg.evaluate("window.READY===true"):
            if errs: sys.exit(1)
            time.sleep(.3)
        r = time.time() - t; pg.evaluate(f"seek({times[0] + 1})"); f = []; b0 = busy()
        for s in times:
            t = time.time(); pg.evaluate(f"seek({s})"); f.append(round(time.time() - t, 2)); pg.screenshot(path=f"stills/{ep}_{name}_{s:05.2f}.png")
        b1 = busy(); res[name] = f
        print(f"RESULT {ep} {name}: n={n} off={off} wide={w}  {sum(f) / len(f):.2f} s per frame {f}, ready {r:.0f} s, processor busy {100 * (b1[0] - b0[0]) / (b1[1] - b0[1]):.0f} %", flush=True); br.close()
json.dump(res, open(f"stills/{ep}.json", "w"))
