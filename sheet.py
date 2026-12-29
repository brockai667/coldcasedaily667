import sys,glob
from PIL import Image
f=sys.argv[3:];w=int(sys.argv[2]);I=[Image.open(f"tmp/ep01_{float(x):05.2f}.png").convert('RGB').resize((w,w*16//9)) for x in f]
c=min(len(I),6 if w<400 else 4);r=-(-len(I)//c);S=Image.new('RGB',(c*w,r*(w*16//9)))
for i,x in enumerate(I):S.paste(x,(i%c*w,i//c*(w*16//9)))
S.save(sys.argv[1],quality=90)
