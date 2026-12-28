import sys,subprocess,numpy as np
from PIL import Image,ImageDraw
v,out,n,cols,w=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]),int(sys.argv[5]); a=float(sys.argv[6]) if len(sys.argv)>6 else 0; b=float(sys.argv[7]) if len(sys.argv)>7 else None
P=subprocess.run(["ffprobe","-v","error","-select_streams","v","-show_entries","stream=width,height,duration","-of","csv=p=0",v],capture_output=True,text=True).stdout.strip().split(","); W,H,D=int(P[0]),int(P[1]),float(P[2]); b=b or D; h=round(w*H/W/2)*2
raw=subprocess.run(["ffmpeg","-v","error","-ss",str(a),"-t",str(b-a),"-i",v,"-vf",f"fps={n/(b-a)},scale={w}:{h}","-f","rawvideo","-pix_fmt","rgb24","-"],capture_output=True).stdout; F=np.frombuffer(raw,np.uint8).reshape(-1,h,w,3)[:n]
r=(len(F)+cols-1)//cols; S=Image.new("RGB",(cols*(w+6),r*(h+22)),"#444"); d=ImageDraw.Draw(S)
for i,f in enumerate(F): x,y=i%cols*(w+6),i//cols*(h+22); S.paste(Image.fromarray(f),(x,y+18)); d.text((x+4,y+3),f"{a+(i+.5)*(b-a)/n:.1f}s",fill="yellow")
S.save(out,quality=88); print(S.size,len(F))
