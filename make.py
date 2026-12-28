"""One episode from its JSON:  python -I -X utf8 D:/Praca/praca/prerobka-fabrik/_fronta.py -- python -X utf8 make.py ep01
make.py ep01 [--stills 0,2,6] [--scale 1] [--n 24] [--from a --to b] [--sound]  (--sound = only new sound under the finished picture)"""
import sys, os, json, subprocess, argparse, time
H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H); os.chdir(H)
import voice, render, sound
def events(ep,dur):
    """numeric event times for the sound, from the page's own timeline (out/epNN.events.json)"""
    import re; W=json.load(open(f"out/{ep}.words.json")); ev=json.load(open(f"out/{ep}.events.json")); nz=lambda s:re.sub(r"[^a-z0-9'-]","",s.lower())
    def at(s):
        m=re.match(r"^(\w+):([^+-]+(?:-[a-z]+)?)?([+-][\d.]+)?$",s,re.I); o=float(m[3] or 0)
        if m[1]=="END": return dur+o
        return (next(w["t0"] for w in W["words"] if w["beat"]==m[1] and nz(w["w"])==nz(m[2])) if m[2] else next(b["t0"] for b in W["beats"] if b["id"]==m[1]))+o
    for e in ev:
        for a,b in(("wave","wv"),("swing","sw"),("drop","dp"),("tight","ti"),("off","of"),("offTo","ot")):
            if a in e: e[b]=at(e[a])
    return ev
if __name__=="__main__":
    A=argparse.ArgumentParser(); A.add_argument("ep"); A.add_argument("--stills"); A.add_argument("--scale",type=float,default=1); A.add_argument("--n",type=int,default=18); A.add_argument("--from",dest="a",type=float,default=0); A.add_argument("--to",type=float); A.add_argument("--sound",action="store_true"); A.add_argument("--draft",action="store_true")
    x=A.parse_args(); t=time.time(); E=json.load(open(f"episodes/{x.ep}.json",encoding="utf-8"))
    for i in E.get("images",[]):
        if i.get("licence") not in("Public domain","CC0"): sys.exit(f"image {i.get('file')}: licence {i.get('licence')} not allowed")
    if not os.path.exists("web/geo/dod.bin"): import geo; geo.main()
    if E.get("object")=="disc" and not os.path.exists("web/geo/disc.bin"): import geo_disc; geo_disc.main()
    dur,_,_=voice.make(x.ep); pic=f"tmp/{x.ep}.{'draft' if x.draft else 'pic'}.mp4"
    if x.stills: render.render(x.ep,[float(s) for s in x.stills.split(",")],scale=x.scale,n=x.n); sys.exit()
    if not x.sound:
        er,_=render.render(x.ep,None,x.a,x.to,x.scale,x.n,pic)
        if er: sys.exit("page errors: "+"; ".join(er[:3]))
    mix=sound.make(x.ep,events(x.ep,dur),dur); out=f"tmp/{x.ep}.draft_av.mp4" if x.draft else f"out/{x.ep}.mp4"
    cut=["-ss",str(x.a)]+(["-t",str(x.to-x.a)] if x.to else []) if x.a or x.to else []
    subprocess.run(["ffmpeg","-v","error","-y","-i",pic,*cut,"-i",mix,"-map","0:v","-map","1:a","-c:v","copy","-c:a","aac","-b:a","192k","-movflags","+faststart","-shortest",out],check=True)
    if not x.draft:
        subprocess.run(["ffmpeg","-v","error","-y","-i",out,"-vf","scale=720:1280:flags=lanczos","-c:v","libx264","-crf","27","-preset","slow","-threads","4","-c:a","aac","-b:a","128k","-movflags","+faststart",f"out/{x.ep}-small.mp4"],check=True)
        subprocess.run([sys.executable,"-I","-X","utf8","D:/Praca/praca/prerobka-fabrik/_pas.py",out,f"out/{x.ep}.contact.jpg","32","8","270"])
        subprocess.run(["ffmpeg","-v","error","-y","-i",out,"-frames:v","1",f"out/{x.ep}.png"])
    print("done",out,f"{time.time()-t:.0f}s")
