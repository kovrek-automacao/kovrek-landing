"""MaatUp A-series. Run python tools/build_logos_v2.py. No site writes."""
import sys
sys.dont_write_bytecode = True
import json
import math
from itertools import combinations
from xml.etree import ElementTree as ET

from build_logos import (REVIEW, ORANGE, INK, WEIGHT, KERN, blades, fillet,
                         lettering, svgwrite)
from shapely import Polygon
from shapely.geometry.polygon import orient
from shapely.affinity import translate
from shapely.ops import unary_union

OUT = REVIEW / "logo-v2"
LENS = REVIEW / "logo-v2-lens"
RIBBON = ("#AF6051", "#8B6CA0", "#587CA1")
assert WEIGHT == 735 and KERN == {"Ma":-46, "aa":-32, "at":-19, "tU":-28, "Up":-37}


def plane(x, y, width, rise, bank, depth):
    """Oblique projection of two grid vectors sharing an origin."""
    return Polygon([(x, y), (x+width, y-rise),
                    (x+width+bank, y+depth-rise), (x+bank, y+depth)])


def pivot():
    # Project open / edge / open across the change of bank in the ribbon.
    return [plane(2, 14, 16, -10, 5, 36),
            plane(26, 24, 10, 6, 1, 36),
            plane(41, 16, 21, 13, 0, 35)]


def stack():
    # The diagonal repeat is smaller than the plate itself. Subtract the
    # union of nearer layers plus a 4u offset normal to each exposed edge.
    face = plane(4, 40, 34, 8, 0, 20)
    plates = [translate(face, 11*i, -14*i) for i in range(3)]
    visible = [face]
    for i,plate in enumerate(plates[1:],1):
        cover = unary_union(plates[:i]).buffer(4, join_style="mitre")
        visible.append(plate.difference(cover))
    return visible


def leap():
    base = plane(4, 28, 14, 7, 4, 30)
    return [base, translate(base, 19, 0), plane(42, 15, 17, 11, 3, 27)]


def nested_corner(shape):
    """The inside return and the card below share a centre: R=2.1+4."""
    v = [complex(*p) for p in list(orient(shape).exterior.coords)[:-1]]
    def xy(z):
        return f"{z.real:.3f} {z.imag:.3f}"
    path = []
    for i,p in enumerate(v):
        a,b = v[i-1]-p,v[(i+1)%len(v)]-p
        u,w = a/abs(a),b/abs(b)
        dot = u.conjugate()*w
        r = 6.1 if dot.imag>0 else 2.1
        angle = math.acos(dot.real)
        d = r/math.tan(angle/2)
        h = d - 4*r*math.tan((math.pi-angle)/4)/3
        assert d < min(abs(a),abs(b))
        path.append(("L" if i else "M")+xy(p+u*d))
        path.append(f"C{xy(p+u*h)} {xy(p+w*h)} {xy(p+w*d)}")
    return "".join(path)+"Z",2*len(v)


def contours(polys):
    for p in polys:
        assert p.is_valid and p.geom_type == "Polygon" and not p.interiors
    assert min(a.distance(b) for a,b in combinations(polys,2)) >= 3.8
    return [nested_corner(p) if len(p.exterior.coords)>5 else fillet(p, 2.1) for p in polys]


def draw(key, shapes, word, width):
    for suffix,colors,text in [
        ("",[ORANGE]*3,None), ("-ink",[INK]*3,None), ("-tri",RIBBON,None),
        ("-light",[ORANGE]*3,INK), ("-dark",[ORANGE]*3,"#FFFFFF"),
        ("-mono",[INK]*3,INK)]:
        w = width+72 if text else 64
        svg = svgwrite.Drawing(str(OUT / (key+suffix+".svg")), size=(w,64))
        svg["viewBox"] = f"0 0 {w} 64"
        svg.set_desc(title="MaatUp " + key)
        for i, ((path,_),fill) in enumerate(zip(shapes,colors)):
            svg.add(svg.path(d=path,fill=fill,id=f"{key}-{i}"))
        if text:
            for d in word:
                svg.add(svg.path(d=d,fill=text,transform="translate(72 0)"))
        svg.save()


def build():
    OUT.mkdir(parents=True,exist_ok=True)
    word,width,_ = lettering()
    original = REVIEW / "logo-concepts/a-light.svg"
    if original.exists():
        approved = ET.parse(original).findall("{*}path")
        assert [p.get("d") for p in approved[3:]] == word
        assert [p.get("d") for p in approved[:3]] == [d for d,_ in blades()]
    mark = svgwrite.Drawing(str(OUT/"wordmark.svg"),size=(width,64))
    mark["viewBox"] = f"0 0 {width} 64"
    for d in word:
        mark.add(mark.path(d=d,fill=INK))
    mark.save()
    report = {}
    for key,design in zip(("A0","A1","A2","A3"),(None,pivot,stack,leap)):
        polygons = design() if design else [plane(4+20*i,32-10*i,16,8,0,28) for i in range(3)]
        shapes = contours(polygons) if design else blades()
        draw(key, shapes, word, width)
        report[key] = {"nodes":sum(n for _,n in shapes),
                       "grid":[list(p.exterior.coords)[:-1] for p in polygons]}
    (OUT/"geometry.js").write_text("const geometry = "+json.dumps(report)+";",encoding="utf-8")
    (OUT/"geometry.json").write_text(json.dumps(report,indent=2),encoding="utf-8")


def lens():
    """Render each unlabelled search tile in Chrome. No network required."""
    from playwright.sync_api import sync_playwright
    LENS.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as app:
        browser = app.chromium.launch(channel="chrome")
        page = browser.new_page(viewport={"width":512,"height":512})
        for key in ["A1","A2","A3"]:
            for source,suffix in [("-ink",""),("","-orange")]:
                svg = (OUT / (key+source+".svg")).read_text(encoding="utf-8")
                page.set_content("<style>body{margin:0;background:white}svg{display:block}</style>"+svg)
                page.evaluate("""() => {
                    const svg = document.querySelector('svg')
                    const {x,y,width,height} = svg.getBBox()
                    const side = Math.max(width,height)*4/3
                    svg.setAttribute('viewBox',[x+(width-side)/2,y+(height-side)/2,side,side].join(' '))
                    svg.setAttribute('width','512')
                    svg.setAttribute('height','512')
                }""")
                page.screenshot(path=LENS / (key+suffix+".png"))
        browser.close()


if __name__ == "__main__":
    build()
    lens()
