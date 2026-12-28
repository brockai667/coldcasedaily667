"""bench4.py <web> <ep> <time>: which part of a frame costs the time on a Linux machine"""
import sys, os, time, threading, functools, http.server
from playwright.sync_api import sync_playwright
H = os.path.dirname(os.path.abspath(__file__)); web, ep, T = sys.argv[1], sys.argv[2], [float(v) for v in sys.argv[3].split(",")]; N = 6
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *x): pass
    def end_headers(s): s.send_header("Cache-Control", "no-store"); super().end_headers()
    def do_GET(s):
        if s.path.split("?")[0].endswith("/stage.js"):
            t = open(s.translate_path(s.path), encoding="utf-8").read(); b = (t + "\n;window.DBG={sc,R,THREE,cam};\n").encode()
            s.send_response(200); s.send_header("Content-Type", "text/javascript"); s.send_header("Content-Length", str(len(b))); s.end_headers(); s.wfile.write(b); return
        super().do_GET()
S.extensions_map = {**S.extensions_map, ".js": "text/javascript"}
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(S, directory=H)); threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    br = p.chromium.launch(args=["--ignore-gpu-blocklist", "--use-angle=vulkan", "--enable-features=Vulkan", "--disable-vulkan-surface", "--font-render-hinting=none"])
    pg = br.new_page(viewport=dict(width=1080, height=1920)); pg.set_default_timeout(600000); pg.on("pageerror", lambda e: print("  ERR", str(e)[:500], flush=True)); pg.on("console", lambda m: print("  js", m.text[:300], flush=True) if m.type in ("error", "warning") else None)
    pg.goto(f"http://127.0.0.1:{srv.server_port}/{web}/index.html?ep={ep}&n={N}&s=1", wait_until="commit")
    while not pg.evaluate("window.READY===true"): time.sleep(.3)
    print(pg.evaluate("""()=>{const o=[];DBG.sc.traverse(m=>{if(m.isMesh||m.isPoints||m.isLine)o.push([m.geometry.index?m.geometry.index.count/3|0:m.geometry.attributes.position.count/3|0,m.isInstancedMesh?m.count:1,m.material.type,m.castShadow,m.receiveShadow,m.material.side,m.renderOrder,m.material.transparent])});window.ALL=o;const g=DBG.R.getContext();return 'draw buffers '+g.getParameter(g.MAX_DRAW_BUFFERS)+', varyings '+g.getParameter(g.MAX_VARYING_VECTORS)+', meshes (triangles, instances, material, casts, receives, side, order, transparent): '+o.sort((a,b)=>b[0]-a[0]).slice(0,14).map(x=>x.join(' ')).join(' | ')+' ... '+o.length}"""), flush=True)
    pg.evaluate("""()=>{const {sc,THREE}=DBG,B=c=>new THREE.MeshBasicMaterial({color:c,side:THREE.DoubleSide}),big=[],room=[];
     sc.traverse(m=>{if(!m.isMesh||m.isInstancedMesh||!m.material.isMeshStandardMaterial)return;const n=m.geometry.index?m.geometry.index.count/3:0;m.userData.m=m.material;m.userData.g=m.geometry;if(n>200000)big.push(m);else if(m.receiveShadow&&!m.castShadow)room.push(m);});
     const all=[];sc.traverse(m=>{if(m.isMesh&&m.userData.m)all.push(m)});let small=null;sc.traverse(m=>{if(m.isMesh&&m.castShadow&&m.material.colorWrite===false&&!small)small=m.geometry});
     window.set=k=>{for(const m of all){m.material=m.userData.m;m.geometry=m.userData.g;m.visible=m.userData.v??m.visible;}
      if(k==='bigFlat')big.forEach(m=>m.material=B(0x336655));if(k==='roomFlat')room.forEach(m=>m.material=B(0x993322));if(k==='allFlat')all.forEach(m=>m.material=B(0x558844));if(k==='coarse'&&small)big.forEach(m=>m.geometry=small);
      return 'big '+big.length+', room '+room.length+', all '+all.length+', coarse '+(small?small.index.count/3:0);};}""")
    for t in T:
        for k in ("base", "bigFlat", "roomFlat", "allFlat", "coarse", "base"):
            i = pg.evaluate(f"set('{k}')"); pg.evaluate(f"seek({t})"); s = time.time(); pg.evaluate(f"seek({t + .01})"); s = time.time() - s
            print(f"RESULT {ep} t={t} {k:9s} {s:6.2f} s for {N} sub-pictures = {s / N:.3f} s each   ({i})", flush=True)
    br.close()
