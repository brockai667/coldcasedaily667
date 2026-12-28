"""Slab-type episode (stone with letters) from its JSON; same options as make.py, but its own page web-sator/, geometry geo_slab.py and sounds sound_slab.py:
python -I -X utf8 D:/Praca/praca/prerobka-fabrik/_fronta.py [--kratka] -- python -X utf8 make_slab.py ep03 [--stills 0,2,6] [--scale 1] [--n 24] [--from a --to b] [--sound] [--draft]"""
import sys, os, json, subprocess, argparse, time
H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H); os.chdir(H); os.environ["WEB"]="web-sator"
import voice, render
if __name__=="__main__":
    A=argparse.ArgumentParser(); A.add_argument("ep"); A.add_argument("--stills"); A.add_argument("--scale",type=float,default=1); A.add_argument("--n",type=int,default=18); A.add_argument("--from",dest="a",type=float,default=0); A.add_argument("--to",type=float); A.add_argument("--sound",action="store_true"); A.add_argument("--draft",action="store_true")
    x=A.parse_args(); t=time.time(); E=json.load(open(f"episodes/{x.ep}.json",encoding="utf-8"))
    for i in E.get("images",[]):
        if i.get("licence") not in("Public domain","CC0"): sys.exit(f"image {i.get('file')}: licence {i.get('licence')} not allowed")
    if not os.path.exists("web-sator/geo/slab.bin"): import geo_slab; geo_slab.main()
    dur,_,_=voice.make(x.ep); pic=f"tmp/{x.ep}.{'draft' if x.draft else 'pic'}.mp4"
    if x.stills: render.render(x.ep,[float(s) for s in x.stills.split(",")],scale=x.scale,n=x.n); sys.exit()
    if not x.sound:
        er,_=render.render(x.ep,None,x.a,x.to,x.scale,x.n,pic)
        if er: sys.exit("page errors: "+"; ".join(er[:3]))
    import sound_slab
    mix=sound_slab.make(x.ep,json.load(open(f"out/{x.ep}.events.json")),dur); out=f"tmp/{x.ep}.draft_av.mp4" if x.draft else f"out/{x.ep}.mp4"
    cut=["-ss",str(x.a)]+(["-t",str(x.to-x.a)] if x.to else []) if x.a or x.to else []
    subprocess.run(["ffmpeg","-v","error","-y","-i",pic,*cut,"-i",mix,"-map","0:v","-map","1:a","-c:v","copy","-c:a","aac","-b:a","192k","-movflags","+faststart","-shortest",out],check=True)
    if not x.draft:
        subprocess.run(["ffmpeg","-v","error","-y","-i",out,"-vf","scale=720:1280:flags=lanczos","-c:v","libx264","-crf","27","-preset","slow","-threads","4","-c:a","aac","-b:a","128k","-movflags","+faststart",f"out/{x.ep}-small.mp4"],check=True)
        subprocess.run([sys.executable,"-I","-X","utf8","D:/Praca/praca/prerobka-fabrik/_pas.py",out,f"out/{x.ep}.contact.jpg","32","8","270"])
        subprocess.run(["ffmpeg","-v","error","-y","-i",out,"-frames:v","1",f"out/{x.ep}.png"])
    print("done",out,f"{time.time()-t:.0f}s")
