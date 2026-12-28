"""bench6.py <web> <ep> <n> <times> : how many browsers side by side draw the most pictures on one machine (kroky.py's own page, through defer.js)"""
import sys, os, json, time, subprocess
H = os.path.dirname(os.path.abspath(__file__)); os.chdir(H)
if sys.argv[1] == "worker":
    k, W, K = map(int, sys.argv[2:5]); import kroky
    p = kroky.Page(kroky.NS); p.pg.evaluate(kroky.SEEK % 1.0); open(f"w{k}", "w").close()
    while not os.path.exists("go"): time.sleep(.05)
    os.makedirs("stills", exist_ok=True)
    for j in range(K):
        f = 60 + (j * W + k) * 53 % 700; t = time.time(); p.pg.evaluate(kroky.SEEK % (f / 30)); p.pg.screenshot(path=f"stills/{kroky.EP}_{f:05d}.jpg", type="jpeg", quality=96); print(f"   worker {k} frame {f}: {time.time() - t:.2f} s", flush=True)
    print("   errors:", p.errs[:2], flush=True); p.close(); sys.exit()
web, ep, n = sys.argv[1], sys.argv[2], int(sys.argv[3])
json.dump(dict(ep=ep, web=web, slug="bench", n=n, on="linux", parts=1), open("case.json", "w")); import kroky; assert kroky.once()
def stat(): v = [int(x) for x in open("/proc/stat").readline().split()[1:]]; return sum(v), v[3] + v[4]
print("machine", subprocess.run("lscpu | grep 'Model name'; nproc; free -m | sed -n 2p", shell=True, capture_output=True, text=True).stdout.replace("\n", " | "), flush=True)
for W, K, th in ((1, 2, 0), (2, 2, 0), (3, 2, 0), (4, 1, 0), (3, 2, 2)):
    [os.path.exists(f) and os.remove(f) for f in ["go"] + [f"w{k}" for k in range(9)]]; t = time.time()
    P = [subprocess.Popen([sys.executable, "-u", __file__, "worker", str(k), str(W), str(K)], env={**os.environ, **({"LP_NUM_THREADS": str(th)} if th else {})}) for k in range(W)]
    while not all(os.path.exists(f"w{k}") for k in range(W)):
        time.sleep(.2)
        if any(p.poll() for p in P): sys.exit("worker died")
    r = time.time() - t; a = stat(); t = time.time(); open("go", "w").close(); m = 1e9
    while any(p.poll() is None for p in P): time.sleep(.5); m = min(m, int(subprocess.run("free -m | sed -n 2p", shell=True, capture_output=True, text=True).stdout.split()[6]))
    b = stat(); d = time.time() - t; print(f"RESULT {ep} {W} browsers{f' with {th} threads' if th else ''}: {d / (W * K):.2f} s per frame, processor busy {100 * (1 - (b[1] - a[1]) / (b[0] - a[0])):.0f} %, ready after {r:.0f} s, free memory at least {m} MB", flush=True)
