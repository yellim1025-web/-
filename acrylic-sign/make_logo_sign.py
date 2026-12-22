import json, sys
paths = json.load(open(sys.argv[1])); OUT = sys.argv[2]
COL = {'orange':'#FB6101','brown':'#2E1D13','black':'#111111'}
X0,Y0,LW,LH = 86,86,1827,1499       # logo content box in source px
B = 3
def build(W,H,logo_w,name):
    s = logo_w/LW; lh = LH*s
    ox = B+(W-logo_w)/2; oy = B+(H-lh)/2
    g = "".join(f'<path d="{d}" fill="{COL[n]}" fill-rule="evenodd"/>' for n,d in paths)
    logo = f'<g transform="translate({ox:.3f} {oy:.3f}) scale({s:.6f}) translate({-X0} {-Y0})">{g}</g>'
    CW,CH = W+2*B,H+2*B
    head = f'<svg xmlns="http://www.w3.org/2000/svg" width="{CW}mm" height="{CH}mm" viewBox="0 0 {CW} {CH}">'
    bg = f'<rect width="{CW}" height="{CH}" fill="#FFFFFF"/>'
    guide = (f'<rect x="{B}" y="{B}" width="{W}" height="{H}" fill="none" stroke="red" stroke-width="0.3"/>'
             f'<rect x="{B+3}" y="{B+3}" width="{W-6}" height="{H-6}" fill="none" stroke="#1E6BFF" stroke-width="0.25" stroke-dasharray="1.5 1"/>')
    open(f"{OUT}/{name}_print.svg","w").write(head+bg+logo+"</svg>\n")
    open(f"{OUT}/{name}_guide.svg","w").write(head+bg+logo+guide+"</svg>\n")
    print(name, f"logo {logo_w:.1f}x{lh:.1f}mm")
build(105,148,81,"oddlygoods_logo_105x148")
build(148,105,95,"oddlygoods_logo_148x105")
