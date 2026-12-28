"""bench3.py <web> <ep> <frames per browser> <config> ...   config = <browsers>x<threads of the rasterizer, 0 = default>: how many frames per minute one Linux machine draws when several browsers draw at once"""
import sys, os, time, threading, functools, http.server, multiprocessing as mp
H = os.path.dirname(os.path.abspath(__file__)); web, ep, per = sys.argv[1], sys.argv[2], int(sys.argv[3]); OLD = "} else if ( object.isLight ) {"
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *x): pass
    def end_headers(s): s.send_header("Cache-Control", "no-store"); super().end_headers()
    def do_GET(s):
        if s.path.split("?")[0].endswith("/three.module.js"):
            t = open(s.translate_path(s.path), encoding="utf-8").read(); assert t.count(OLD) == 1
            b = t.replace(OLD, "} else if ( object.isLight && ! ( object.intensity > 0 ) ) {\n\n\t\t\t\t" + OLD).encode()
            s.send_response(200); s.send_header("Content-Type", "text/javascript"); s.send_header("Content-Length", str(len(b))); s.end_headers(); s.wfile.write(b); return
        super().do_GET()
S.extensions_map = {**S.extensions_map, ".js": "text/javascript"}
def busy():
    a = [int(x) for x in open("/proc/stat").readline().split()[1:9]]; return sum(a) - a[3] - a[4], sum(a)
def work(k, thr, port, go, q):
    from playwright.sync_api import sync_playwright
    try:
        env = {**os.environ, **({"LP_NUM_THREADS": str(thr)} if thr else {})}
        with sync_playwright() as p:
            br = p.chromium.launch(args=["--ignore-gpu-blocklist", "--use-angle=vulkan", "--enable-features=Vulkan", "--disable-vulkan-surface", "--font-render-hinting=none"], env=env)
            pg = br.new_page(viewport=dict(width=1080, height=1920)); pg.set_default_timeout(900000); errs = []; pg.on("pageerror", lambda e: errs.append(str(e))); t = time.time()
            pg.goto(f"http://127.0.0.1:{port}/{web}/index.html?ep={ep}&n=18&s=1", wait_until="commit")
            while not pg.evaluate("window.READY===true"):
                if errs: raise RuntimeError(errs[0][:400])
                time.sleep(.3)
            pg.evaluate(f"seek({3 + k})"); q.put(("ready", k, time.time() - t)); go.wait(); f = []
            for i in range(per):
                t = time.time(); pg.evaluate(f"seek({2 + 26 * (i * 4 + k + .5) / (per * 4)})"); pg.screenshot(path=f"/tmp/b{k}.jpg", type="jpeg", quality=96); f.append(time.time() - t)
            q.put(("done", k, f)); br.close()
    except Exception as e: q.put(("error", k, str(e)[:400]))
if __name__ == "__main__":
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(S, directory=H)); threading.Thread(target=srv.serve_forever, daemon=True).start()
    cpu = open("/proc/cpuinfo").read(); print(cpu.split("model name")[1].split("\n")[0], os.cpu_count(), flush=True); ctx = mp.get_context("spawn")
    for c in sys.argv[4:]:
        P, thr = (int(v) for v in c.split("x")); go, q = ctx.Event(), ctx.Queue(); W = [ctx.Process(target=work, args=(k, thr, srv.server_port, go, q)) for k in range(P)]; [w.start() for w in W]
        r = [q.get(timeout=900) for _ in W]; bad = [x for x in r if x[0] == "error"]
        if bad: print(f"RESULT {ep} {c} ERROR {bad[0][2]}", flush=True); [w.terminate() for w in W]; continue
        time.sleep(1); b0 = busy(); t = time.time(); go.set(); f = [q.get(timeout=1500) for _ in W]; t = time.time() - t; b1 = busy()
        mem = {l.split(":")[0]: int(l.split()[1]) / 1e6 for l in open("/proc/meminfo")}
        print(f"RESULT {ep} browsers={P} threads={thr or 'default'}: {t / (P * per):.2f} s per frame of the machine  ({[round(v, 1) for x in f for v in (x[2] if x[0] == 'done' else [0])]}), ready {max(x[2] for x in r):.0f} s, processor busy {100 * (b1[0] - b0[0]) / (b1[1] - b0[1]):.0f} %, memory free {mem['MemAvailable']:.1f} of {mem['MemTotal']:.1f} GB", flush=True)
        [w.join(30) for w in W]
