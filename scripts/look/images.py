"""Writes the site's picture files from full-size masters. Usage: images.py folder-of-masters [name ...]
Each picture gets up to four webp sizes, named by their short side: img/s 440, img/m 660, img/l 1080 and img/ (full, 2560 at most).
look.js lets the browser pick, so a picture is never shown larger than the file it came from and a phone never downloads the big one."""
import sys,os,glob
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
M=sys.argv[1];O=os.path.dirname(os.path.abspath(__file__))+'/../../site/img/'
SIZES=[('s/',440,74),('m/',660,76),('l/',1080,82)]
def one(f):
    k=os.path.splitext(os.path.basename(f))[0]
    im=Image.open(f).convert('RGB')
    if max(im.size)>2560: im.thumbnail((2560,2560),Image.LANCZOS)
    w,h=im.size;n=0
    for d,s,q in SIZES+[('',None,84)]:
        os.makedirs(O+d,exist_ok=True);p=O+d+k+'.webp'
        if s and s>=min(w,h):
            if os.path.exists(p): os.remove(p)
            continue
        z=im if not s else im.resize((round(w*s/min(w,h)),round(h*s/min(w,h))),Image.LANCZOS)
        z.save(p,quality=q,method=4);n+=os.path.getsize(p)
    return k,(w,h),n//1024
if __name__=='__main__':
    L=[f for f in sorted(glob.glob(M+'/*.*')) if len(sys.argv)<3 or os.path.splitext(os.path.basename(f))[0] in sys.argv[2:]]
    with ThreadPoolExecutor(4) as p:
        for r in p.map(one,L): print(*r)
