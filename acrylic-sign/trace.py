import sys, numpy as np, potrace
from PIL import Image
im = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(int)
r,g,b = im[...,0],im[...,1],im[...,2]
masks = {
 'orange': (r>200)&(g<180)&(b<130)&(r-b>90),
 'brown':  (r-b>12)&(r<170)&(r-b<=90),
 'black':  (r<135)&(abs(r-b)<=12)&(abs(r-g)<=12),
}
# brown vs black: brown has r-b ~ 29, black ~0
out=[]
for name,m in masks.items():
    bmp = potrace.Bitmap(~m)
    path = bmp.trace(turdsize=10, alphamax=1.0, opticurve=True, opttolerance=0.2)
    d=[]
    for c in path:
        s=c.start_point; d.append(f"M{s.x:.1f} {s.y:.1f}")
        for seg in c:
            if seg.is_corner:
                d.append(f"L{seg.c.x:.1f} {seg.c.y:.1f}L{seg.end_point.x:.1f} {seg.end_point.y:.1f}")
            else:
                d.append(f"C{seg.c1.x:.1f} {seg.c1.y:.1f} {seg.c2.x:.1f} {seg.c2.y:.1f} {seg.end_point.x:.1f} {seg.end_point.y:.1f}")
        d.append("Z")
    out.append((name,"".join(d)))
    ys,xs=np.nonzero(m); print(name, m.sum(), xs.min(),xs.max(),ys.min(),ys.max())
import json; json.dump(out, open(sys.argv[2],'w'))
