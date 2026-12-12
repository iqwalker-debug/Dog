import sys
from PIL import Image
import numpy as np
P='/home/user/Dog/public/stations/'
CFG={'archstation':('arch.jpg',0.355,0.377,0.893),'swimstation':('swimhole.jpg',0.34,0.377,0.893),'station':('creek.jpg',0.5,0.753,0.893)}
def stats(im):
    a=np.asarray(im.convert('RGB').resize((320,180)),dtype=float)/255
    mx=a.max(2); mn=a.min(2); s=np.where(mx>0,(mx-mn)/np.maximum(mx,1e-6),0)
    l=a@[0.2126,0.7152,0.0722]
    return dict(sat=s.mean(),luma=l.mean(),contrast=l.std(),r=a[...,0].mean(),g=a[...,1].mean(),b=a[...,2].mean())
prefix=sys.argv[1]
print('level        src       sat   luma  contr   R     G     B')
for lv,(f,c,fy,fx) in CFG.items():
    p=Image.open(P+f); W,H=p.size
    crop=p.crop((int(W*(0.5-fx/2)),int(H*(c-fy/2)),int(W*(0.5+fx/2)),int(H*(c+fy/2))))
    for name,im in (('painting',crop),(prefix,Image.open(f'/tmp/claude-0/s/897761673244/scratchpad/{prefix}-{lv}.jpg'))):
        s=stats(im); print(f"{lv:12s} {name:8s} "+' '.join(f"{s[k]:.3f}" for k in ('sat','luma','contrast','r','g','b')))
