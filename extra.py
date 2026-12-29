"""Extra checks of the format: python -X utf8 extra.py ep01   (first word, event gaps, the turn, transcript)"""
import sys,json,re,subprocess,difflib,numpy as np
ep=sys.argv[1];W=json.load(open(f"out/{ep}.words.json"));E=json.load(open(f"episodes/{ep}.json",encoding="utf-8"));ev=json.load(open(f"out/{ep}.events.json"));f=f"out/{ep}.mp4"
print("first word",W["words"][0]["t0"]); t=sorted({round(e["t"],2) for e in ev if "t" in e}); D=float(subprocess.check_output(["ffprobe","-v","0","-show_entries","format=duration","-of","csv=p=0",f]))
g=[(round(b-a,2),a) for a,b in zip(t,t[1:]+[D])]; print("longest gaps between event starts (s, at)",sorted(g,reverse=True)[:4])
r=subprocess.run(["ffmpeg","-v","error","-i",f,"-vf","scale=108:192,format=gray","-f","rawvideo","-"],capture_output=True).stdout; F=np.frombuffer(r,np.uint8).reshape(-1,192,108).astype(int)
best=max(((np.abs(F[i+21]-F[i])>12).mean(),i/30) for i in range(90,160)); print("turn: most pixels changed within 0.7 s, between 3 and 6 s: %.0f %% at %.2f s"%(best[0]*100,best[1]))
def NUM(s):
    s=s.lower().replace("’","'")
    for a,b in(("thirty-six hundred","3600"),("3,600","3600"),("a hundred and thirty","130"),("one hundred and thirty","130"),("fifteen thirty-five","1535"),("fifty","50")): s=s.replace(a,b)
    return s
d=np.array([(np.abs(F[i+1]-F[i])).mean() for i in range(len(F)-1)]); print("stillest second: mean change %.2f at %.1f s"%min((d[i:i+30].mean(),i/30) for i in range(len(d)-30)))
from faster_whisper import WhisperModel; n=lambda s:re.findall(r"[a-z0-9]+",NUM(s))
s=n(" ".join(x.text for x in WhisperModel("base",device="cpu",compute_type="int8",cpu_threads=4,local_files_only=True).transcribe(f,language="en")[0])); a=n(" ".join(b["say"] for b in E["beats"])); m=sum(x.size for x in difflib.SequenceMatcher(None,a,s,False).get_matching_blocks()); print(f"whisper {m}/{len(a)} = {100*m/len(a):.0f} %"," ".join(s))
