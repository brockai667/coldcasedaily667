"""render.py ep01 [--stills 0,2,6] [--from a --to b] [--scale .5] [--n 16] [--out file]"""
import sys, os, json, time, threading, functools, argparse, subprocess, http.server
from playwright.sync_api import sync_playwright
H=os.path.dirname(os.path.abspath(__file__))
EXE="C:/Users/damia/.cache/puppeteer/chrome-headless-shell/win64-156.0.8078.47/chrome-headless-shell-win64/chrome-headless-shell.exe"
def render(ep,stills=None,a=0,b=None,scale=1,n=16,out=None,fps=30):
    class S(http.server.SimpleHTTPRequestHandler):
        def log_message(s,*x): pass
    S.extensions_map={**S.extensions_map,".js":"text/javascript"}
    srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(S,directory=H)); threading.Thread(target=srv.serve_forever,daemon=True).start()
    gl=["--use-angle=swiftshader","--enable-unsafe-swiftshader"] if os.environ.get("RENDER")=="cpu" else ["--use-angle=d3d11","--enable-gpu"]
    errs=[]; W,Hh=round(1080*scale),round(1920*scale)
    kw=dict(executable_path=EXE) if os.path.exists(EXE) else {}
    def log(m):
        if m.type in("error","warning") and not any(k in m.text for k in("GPU stall","favicon","X4122","404")):
            print("  js:",m.text[:600],flush=True)
            if m.type=="error": errs.append(m.text[:300])
    with sync_playwright() as p:
        def start():
            br=p.chromium.launch(args=gl+["--ignore-gpu-blocklist"],**kw); pg=br.new_page(viewport=dict(width=W,height=Hh)); pg.set_default_timeout(150000)
            pg.on("console",log); pg.on("pageerror",lambda e:(errs.append(str(e)),print("  ERR",str(e)[:900],flush=True)))
            t=time.time(); pg.goto(f"http://127.0.0.1:{srv.server_port}/{os.environ.get('WEB','web')}/index.html?ep={ep}&n={n}&s={scale}",wait_until="commit")
            while not pg.evaluate("window.READY===true"):
                if errs or time.time()-t>400: sys.exit("page did not start: "+"; ".join(errs[:3]))
                time.sleep(.3)
            print(f"ready {time.time()-t:.1f}s",flush=True); return br,pg
        br,pg=start(); dur=pg.evaluate("DUR"); json.dump(pg.evaluate("LAYOUT"),open(f"{H}/out/{ep}.layout.json","w",encoding="utf-8"),ensure_ascii=False,indent=1)
        json.dump(pg.evaluate("EV"),open(f"{H}/out/{ep}.events.json","w"),indent=0)
        if stills is not None:
            for s in stills:
                ms=pg.evaluate(f"seek({s})"); f=f"{H}/tmp/{ep}_{s:05.2f}.png"; pg.screenshot(path=f); print(f,f"{ms:.0f} ms",flush=True)
        else:
            b=min(b or dur,dur); N0,N1=round(a*fps),round(b*fps); t=time.time(); again=0
            ff=subprocess.Popen(["ffmpeg","-v","error","-y","-f","image2pipe","-c:v","mjpeg","-r",str(fps),"-i","-","-vf","scale=out_range=tv:out_color_matrix=bt709,format=yuv420p","-c:v","libx264","-preset","medium","-crf","18","-maxrate","16M","-bufsize","32M","-threads","4","-colorspace","bt709","-color_primaries","bt709","-color_trc","bt709","-color_range","tv",out],stdin=subprocess.PIPE)
            for i in range(N0,N1):
                while True:
                    try: pg.evaluate(f"seek({i/fps})"); jpg=pg.screenshot(type="jpeg",quality=96); break
                    except Exception as e:   # the shared graphics card sometimes stalls: new browser, same frame
                        again+=1; print("  restart at frame",i,type(e).__name__,flush=True)
                        if again>6: raise
                        try: br.close()
                        except Exception: pass
                        br,pg=start()
                ff.stdin.write(jpg)
                if i%60==0: print(f"{i}/{N1} {time.time()-t:.0f}s",flush=True)
            ff.stdin.close(); ff.wait(); print(f"{N1-N0} frames in {time.time()-t:.0f}s ({(time.time()-t)/max(1,N1-N0)*1000:.0f} ms each)",flush=True)
        br.close()
    srv.shutdown(); return errs,dur
if __name__=="__main__":
    A=argparse.ArgumentParser(); A.add_argument("ep"); A.add_argument("--stills"); A.add_argument("--from",dest="a",type=float,default=0); A.add_argument("--to",type=float); A.add_argument("--scale",type=float,default=1); A.add_argument("--n",type=int,default=16); A.add_argument("--out")
    x=A.parse_args(); e,_=render(x.ep,[float(s) for s in x.stills.split(",")] if x.stills else None,x.a,x.to,x.scale,x.n,x.out or f"{H}/tmp/part.mp4"); print("page errors",len(e))
