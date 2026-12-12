# sky patch inside the arch ring (fractions of frame), mean RGB and HSV saturation
from PIL import Image; import numpy as np
P='/home/user/Dog/public/stations/arch.jpg'; S='/tmp/claude-0/s/897761673244/scratchpad/'
p=Image.open(P);W,H=p.size
crop=p.crop((int(W*0.0535),int(H*(0.355-0.1885)),int(W*0.9465),int(H*(0.355+0.1885)))).resize((1280,720))
box=(int(1280*0.30),int(720*0.16),int(1280*0.55),int(720*0.26))
for n,im in (('painting',crop),('before',Image.open(S+'before-archstation.jpg')),('after',Image.open(S+'after-archstation.jpg'))):
    a=np.asarray(im.convert('RGB').resize((1280,720)).crop(box),dtype=float)/255
    mx=a.max(2);mn=a.min(2);s=((mx-mn)/np.maximum(mx,1e-6)).mean()
    r,g,b=a.reshape(-1,3).mean(0); print(f'{n:8s} sky R {r:.3f} G {g:.3f} B {b:.3f}  B-R {b-r:+.3f}  sat {s:.3f}')
