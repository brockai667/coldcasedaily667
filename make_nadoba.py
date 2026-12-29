"""ep05 Baghdad jar (web-nadoba): preview on this PC, half size. The final render runs in the cloud (fabriky/spolocne/case-cloud/posli.py).
python -I -X utf8 D:/Praca/praca/prerobka-fabrik/_fronta.py -- python -X utf8 make_nadoba.py ep05 [--sound] [--scale .5] [--n 10] [--from a --to b]"""
import sys, os, json, subprocess, argparse, time
H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H); os.chdir(H); os.environ["WEB"]="web-nadoba"
import voice, render
import sound_nadoba
if __name__=="__main__":
    A=argparse.ArgumentParser(); A.add_argument("ep"); A.add_argument("--scale",type=float,default=.5); A.add_argument("--n",type=int,default=10); A.add_argument("--from",dest="a",type=float,default=0); A.add_argument("--to",type=float); A.add_argument("--sound",action="store_true"); x=A.parse_args(); t=time.time()
    if not os.path.exists("web-nadoba/geo/jar.bin"): import geo_nadoba; geo_nadoba.main()
    dur,_,_=voice.make(x.ep); pic=f"tmp/{x.ep}.draft.mp4"
    if not x.sound:
        er,_=render.render(x.ep,None,x.a,x.to,x.scale,x.n,pic)
        if er: sys.exit("page errors: "+"; ".join(er[:3]))
    mix=sound_nadoba.make(x.ep,json.load(open(f"out/{x.ep}.events.json")),dur); out=f"tmp/{x.ep}.draft_av.mp4"
    subprocess.run(["ffmpeg","-v","error","-y","-i",pic,*(["-ss",str(x.a)] if x.a else []),"-i",mix,"-map","0:v","-map","1:a","-c:v","copy","-c:a","aac","-b:a","192k","-movflags","+faststart","-shortest",out],check=True); print("done",out,f"{time.time()-t:.0f}s")
