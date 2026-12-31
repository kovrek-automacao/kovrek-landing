"""MaatUp. python tools/build_logos.py
Vector tools: shapely, svgwrite, fonttools, brotli. All output stays in review.
"""
import base64
import json
import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REVIEW = ROOT / "review"
OUT = REVIEW / "logo-concepts"
sys.path.insert(0, str(REVIEW / ".logo-python"))
import svgwrite
from shapely import Polygon, box
from shapely.affinity import rotate, translate
from shapely.geometry.polygon import orient
from shapely.ops import unary_union
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.transformPen import TransformPen

ORANGE, INK = "#D63B13", "#111113"
NAME = "MaatUp"
WEIGHT = 735
# Optical adjustments, in thousandths of an em. Applied before outlining.
KERN = {"Ma": -46, "aa": -32, "at": -19, "tU": -28, "Up": -37}
FONT = ROOT / "site/assets/fonts/dm-sans.woff2"
if not FONT.exists():
    FONT = REVIEW / "maatup-font/dm-sans.woff2"


def fmt(p):
    return " ".join(str(round(float(x), 3)).removesuffix(".0") for x in p)


def fillet(shape, radius=1.65):
    """Replace each grid vertex by a circular fillet tangent to both edges."""
    assert shape.is_valid and not shape.interiors
    points = list(orient(shape.simplify(.001)).exterior.coords)[:-1]
    path = []
    for i, (x, y) in enumerate(points):
        adjacent = (points[i-1], points[(i+1) % len(points)])
        lengths = [math.dist((x, y), p) for p in adjacent]
        a, b = [((u-x)/n, (v-y)/n) for (u,v),n in zip(adjacent,lengths)]
        angle = math.acos(max(-1, min(1, a[0]*b[0] + a[1]*b[1])))
        d = min(min(lengths)*.46, radius/math.tan(angle/2))
        handle = 4/3 * d*math.tan(angle/2) * math.tan((math.pi-angle)/4)

        def step(v, t):
            return fmt((x+v[0]*t, y+v[1]*t))

        path.append(("L" if i else "M") + step(a,d))
        path.append("C" + " ".join([step(a,d-handle), step(b,d-handle), step(b,d)]))
    return "".join(path) + "Z", len(points)*2


def blades():
    # One parallelogram cut from a 16 x 36 module. Pitch 20, rise 10.
    blade = box(4,24,20,60).difference(Polygon([(4,24),(20,24),(4,32)]))
    blade = blade.difference(Polygon([(4,60),(20,52),(20,60)]))
    return [fillet(translate(blade, i*20, -i*10), 2.3) for i in range(3)]


def balance():
    # A level split at 45 degrees. Two equal circular segments flank a
    # rising axis. Solve the inner tangencies rather than polygonizing arcs.
    r, gap, f = 28, 11, 1.65
    a = math.acos((gap+f)/(r-f))
    x = (r-f)*math.sin(a)

    def cap(sign):
        def project(u,v):
            return fmt((32 + sign*(u+v)/math.sqrt(2),32 + sign*(v-u)/math.sqrt(2)))

        p = ["M"+project(-x,gap), "L"+project(x,gap)]
        def arc(cx,cy,rad,t0,t1):
            k = 4/3*math.tan((t1-t0)/4)
            def pt(t,m):
                return project(cx+rad*(math.sin(t)+m*math.cos(t)),
                               cy+rad*(math.cos(t)-m*math.sin(t)))
            p.append("C"+" ".join([pt(t0,k),pt(t1,-k),pt(t1,0)]))
        arc(x,gap+f,f,math.pi,a)
        arc(0,0,r,a,0)
        arc(0,0,r,0,-a)
        arc(-x,gap+f,f,-a,-math.pi)
        return "".join(p)+"Z",5

    shaft = rotate(box(5,25,76,39),-45,origin=(32,32))
    axis = shaft.intersection(box(0,4,60,64))
    return [cap(-1),fillet(axis,1.65),cap(1)]


def monogram():
    # Two 14u pillars joined by a folded band. The right ascender is
    # cut on the same 1:2 pitch as the three planes in A.
    left, right = box(4,12,18,58),box(46,11,60,58)
    join = Polygon([(18,12),(32,32),(46,11),(46,34),(35,49),(29,49),(18,34)])
    cut = Polygon([(46,11),(60,4),(60,11)])
    return [fillet(unary_union([left,right,join,cut]),1.65)]


def lettering():
    font = instantiateVariableFont(TTFont(FONT), {"wght": WEIGHT})
    glyphs, cmap = font.getGlyphSet(),font.getBestCmap()
    scale = 54/font["head"].unitsPerEm
    x, paths, origins = 0,[],[]
    for i,ch in enumerate(NAME):
        glyph = glyphs[cmap[ord(ch)]]
        bounds = BoundsPen(glyphs)
        glyph.draw(bounds)
        if not i:
            x = -bounds.bounds[0]
        else:
            x += KERN[NAME[i-1:i+1]]
        origins.append(round(x*scale,3))
        pen = SVGPathPen(glyphs, ntos=lambda n:fmt([n]))
        glyph.draw(TransformPen(pen, (scale,0,0,-scale,x*scale,50)))
        paths.append(pen.getCommands())
        end = x + bounds.bounds[2]
        x += glyph.width
    return paths, math.ceil(end*scale)+1, origins


def make_svg(name, width=64):
    dwg = svgwrite.Drawing(str(OUT / (name+".svg")), size=(width,64),profile="full")
    dwg.viewbox(0,0,width,64)
    dwg.set_desc(title=NAME)
    return dwg


def build():
    OUT.mkdir(parents=True,exist_ok=True)
    letters,width,origins = lettering()
    # Retain one live text layer with the same per-letter origins. The
    # outlined SVGs remain independent of font availability.
    live = make_svg("wordmark-editable",width)
    encoded = base64.b64encode(FONT.read_bytes()).decode("ascii")
    live.defs.add(live.style("@font-face{font-family:'DM Sans';src:url(data:font/woff2;base64,"
                            + encoded + ");font-weight:100 1000}"))
    label = live.text(NAME, x=origins, y=[50], font_family="DM Sans", font_size=54, fill=INK,
                      style=f"font-weight:{WEIGHT};font-kerning:none")
    live.add(label)
    live.save()
    doc = make_svg("wordmark",width)
    for d in letters:
        doc.add(doc.path(d=d,fill=INK))
    doc.save()
    info = {}
    for key,fn in zip("abc",(blades,balance,monogram)):
        shapes = fn()
        info[key] = dict(parts=len(shapes),nodes=sum(n for d,n in shapes))
        for variant,fill,text in [("",ORANGE,None),("-light",ORANGE,INK),
                                  ("-dark",ORANGE,"#FFFFFF"),("-mono",INK,INK)]:
            svg = make_svg(key+variant, width+72 if text else 64)
            for i,(d,n) in enumerate(shapes):
                svg.add(svg.path(d=d,fill=fill,id=f"{key}-{i}"))
            if text:
                for d in letters:
                    svg.add(svg.path(d=d,fill=text,transform="translate(72 0)"))
            svg.save()
    (OUT/"geometry.json").write_text(json.dumps(dict(symbols=info,kerning=KERN,weight=WEIGHT),
                                               indent=2),encoding="utf-8")
    print(info)


if __name__ == "__main__":
    build()
