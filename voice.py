"""Speaks every beat with edge-tts, trims it, lays the beats on one timeline -> out/epNN.voice.wav + out/epNN.words.json"""
import asyncio, json, os, sys, subprocess, time, hashlib, numpy as np, edge_tts
H=os.path.dirname(os.path.abspath(__file__)); SR=48000
def say(text,v,out):
    key=hashlib.md5((text+json.dumps(v)).encode()).hexdigest()[:10]; mp=f"{H}/tmp/{key}.mp3"; js=f"{H}/tmp/{key}.json"
    if os.path.exists(js): return mp,json.load(open(js))
    async def go():
        W=[];A=b""
        async for c in edge_tts.Communicate(text,v["name"],rate=v["rate"],boundary="WordBoundary").stream():
            if c["type"]=="audio": A+=c["data"]
            elif c["type"]=="WordBoundary": W.append([c["text"],c["offset"]/1e7,(c["offset"]+c["duration"])/1e7])
        return A,W
    for w in (0,2,4,8,16,30):
        time.sleep(w)
        try:
            A,W=asyncio.run(asyncio.wait_for(go(),25))
            if A and W: open(mp,"wb").write(A); json.dump(W,open(js,"w")); return mp,W
        except Exception as e: print("tts",type(e).__name__,flush=True)
    sys.exit("edge-tts: no answer after 6 tries")
def pcm(f): return np.frombuffer(subprocess.run(["ffmpeg","-v","error","-i",f,"-ac","1","-ar",str(SR),"-f","f32le","-"],capture_output=True).stdout,np.float32)
def make(ep):
    E=json.load(open(f"{H}/episodes/{ep}.json",encoding="utf-8")); t=.05; buf=[]; words=[]; beats=[]
    for b in E["beats"]:
        f,W=say(b["say"],E["voice"],None); a=pcm(f); k=np.flatnonzero(np.abs(a)>.012); s=max(0,k[0]-int(.02*SR)); e=min(len(a),k[-1]+int(.06*SR)); a=a[s:e].copy()
        a[:240]*=np.linspace(0,1,240); a[-960:]*=np.linspace(1,0,960)
        # long pauses inside a line are shortened to 0.26 s (word times move with them)
        env=np.convolve(np.abs(a),np.ones(480)/480,"same"); q=env<.006; cuts=[]; i=0
        while i<len(q):
            if q[i]:
                j=i
                while j<len(q) and q[j]: j+=1
                if (j-i)/SR>.30 and i>0 and j<len(q): m=b.get('pause',.26)/2; (j-i)/SR>2*m+.02 and cuts.append((i+int(m*SR),j-int(m*SR)))
                i=j
            else: i+=1
        W=[[w,x-s/SR,y-s/SR] for w,x,y in W]
        for c0,c1 in cuts[::-1]:
            a=np.concatenate([a[:c0],a[c1:]]); L=(c1-c0)/SR; m=(c0+c1)/2/SR
            W=[[w,x-L if x>c0/SR+.02 else x,y-L if y>m else y] for w,x,y in W]
        s=0
        beats.append(dict(id=b["id"],t0=round(t,3),t1=round(t+len(a)/SR,3)))
        for w,x,y in W: words.append(dict(beat=b["id"],w=w,t0=round(t+x-s/SR,3),t1=round(t+y-s/SR,3)))
        buf.append((t,a)); t+=len(a)/SR+b["gap"]
    dur=round(round(t*30)/30,4); o=np.zeros(int(dur*SR)+SR,np.float32)
    for x,a in buf: i=int(x*SR); o[i:i+len(a)]+=a
    o=o[:int(dur*SR)]; np.save(f"{H}/tmp/{ep}.voice.npy",o); json.dump(dict(dur=dur,beats=beats,words=words),open(f"{H}/out/{ep}.words.json","w"),indent=0); return dur,beats,words
if __name__=="__main__":
    d,b,w=make(sys.argv[1]); print(d); print(*b,sep="\n"); print(" ".join(f'{x["w"]}@{x["t0"]:.2f}' for x in w))
