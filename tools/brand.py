"""MaatUp assets. Run with Python, Playwright, Chrome and Pillow (WebP/AVIF).
python tools/brand.py vectors
blender -b --factory-startup --python-exit-code 1 -P tools/render_logo_v2.py -- --official --cuda
python tools/brand.py export
"""
import io
import sys
from pathlib import Path
from xml.etree import ElementTree as ET

sys.dont_write_bytecode = True
ROOT = Path(__file__).resolve().parents[1]
REVIEW = ROOT / 'review'
WORK = REVIEW / 'maatup'
BRAND = ROOT / 'site/assets/brand'
sys.path.insert(0,str(REVIEW / '.logo-python'))
from PIL import Image
from playwright.sync_api import sync_playwright

INK, WHITE = '#111113', '#FFFFFF'
TRI = ('#AF6051','#8B6CA0','#587CA1')


def vectors():
    from build_logos_v2 import contours, pivot, lettering
    shapes = contours(pivot())
    assert sum(n for _,n in shapes)==24
    letters,width,_ = lettering()
    paths = [d for d,_ in shapes]
    approved = REVIEW/'logo-v2/A1-light.svg'
    if approved.exists():
        assert [p.get('d') for p in ET.parse(approved).findall('{*}path')] == paths+letters

    def emit(name,colors,word=None,optical=False):
        w = 72+width if word else 64
        lines = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} 64" width="{w}" height="64">',
                 '<title>MaatUp</title>']
        if optical:
            lines.append('<style>svg{color:#111113}@media(prefers-color-scheme:dark){svg{color:#fff}}</style>')
        for i,(d,color) in enumerate(zip(paths,colors)):
            shift = f' transform="translate({(i-1)*.6} 0)"' if optical and i!=1 else ''
            lines.append(f'<path id="blade-{i}" fill="{color}"{shift} d="{d}"/>')
        if word:
            lines.append(f'<g transform="translate(72 0)" fill="{word}">')
            lines.extend(f'<path d="{d}"/>' for d in letters)
            lines.append('</g>')
        (BRAND/(name+'.svg')).write_text('\n'.join(lines+['</svg>','']),encoding='utf-8')

    emit('maatup-mark-tricolor',TRI)
    emit('maatup-mark-mono',['currentColor']*3)
    emit('maatup-mark-accent',['#D63B13']*3)
    for suffix,tone in [('dark',INK),('light',WHITE)]:
        emit('maatup-logo-tricolor-'+suffix,TRI,tone)
        emit('maatup-logo-mono-'+suffix,[tone]*3,tone)
    emit('favicon',['currentColor']*3,optical=True)


def icons(browser):
    # Render the optical drawing directly at each target size. No font fallback.
    page=browser.new_page(color_scheme='light')
    def raster(name,size,pad=0):
        page.set_viewport_size({'width':size,'height':size})
        page.goto((BRAND/(name+'.svg')).as_uri())
        page.evaluate("""([size,pad])=>{
          const svg=document.documentElement
          svg.setAttribute('width',size)
          svg.setAttribute('height',size)
          svg.setAttribute('viewBox',[-pad,-pad,64+2*pad,64+2*pad].join(' '))
        }""",[size,pad])
        return Image.open(io.BytesIO(page.screenshot(omit_background=not pad))).convert('RGBA')

    sizes=[raster('favicon',size) for size in (16,24,32)]
    sizes[-1].save(BRAND/'favicon-32.png')
    sizes[-1].save(BRAND/'favicon.ico',sizes=[im.size for im in sizes],append_images=sizes[:2])
    for n,filename in [(180,'apple-touch-icon.png'),(512,'icon-512.png')]:
        raster('maatup-mark-tricolor',n,10).convert('RGB').save(BRAND/filename)
    page.close()


def compose(browser):
    page=browser.new_page(viewport={'width':1200,'height':630})
    page.goto(WORK.as_uri()+'/')
    assets='../../site/assets/'
    template=f"""<!doctype html><html lang="pt-BR"><meta charset="utf-8">
    <style>
    @font-face{{font-family:Inter;src:url('{assets}fonts/inter.woff2');font-weight:100 900}}
    @font-face{{font-family:Serif;src:url('{assets}fonts/instrument-serif.woff2');font-style:italic}}
    body{{margin:0;background:#dad9d8 url(social-studio.png) center/cover no-repeat;height:100vh}}
    img{{position:absolute;width:22vw;left:7.1vw;top:18%}}
    h1{{position:absolute;left:7.3vw;top:40%;margin:0;font:330 6.35vw/1.04 Inter,sans-serif;
        color:#111113;letter-spacing:-.078em}}
    em{{color:#d63b13;font:italic 1.17em/1 Serif,serif;letter-spacing:-.045em}}
    </style><img src="{assets}brand/maatup-logo-tricolor-dark.svg" alt="MaatUp">
    <h1>Dados em ordem.<br>O trabalho <em>flui.</em></h1></html>"""
    def proof(content):
        page.set_content(content)
        page.evaluate("async()=>{await document.fonts.ready; await Promise.all([...document.images].map(i=>i.decode()))}")
        assert page.evaluate("document.fonts.check('330 76px Inter') && document.fonts.check('italic 90px Serif')")
    proof(template)
    page.screenshot(path=BRAND/'og-maatup.png')
    # Existing film title. Keep lower left clear for the real player control.
    for width in (1600,720):
        page.set_viewport_size({'width':width,'height':width*9//16})
        proof(template.replace('Dados em ordem.<br>O trabalho <em>flui.</em>', 'Do pedido<br><em>à ação</em>')
              .replace('7.3vw;top:40%', '9vw;top:26%').replace('7.1vw;top:18%','8.8vw;top:10%')
              .replace('6.35vw','7.1vw'))
        Image.open(io.BytesIO(page.screenshot())).save(BRAND.parent/f'filme-{width}.webp',quality=94)
    page.close()


def export():
    for suffix in ('','-mineral'):
        file=BRAND/('maatup-3d-tricolor'+suffix)
        with Image.open(file.with_suffix('.png')) as png:
            assert png.size==(1024,1024)
            image=png.convert('RGB' if suffix else 'RGBA')
            image.save(file.with_suffix('.webp'),quality=96,method=6,exact=True)
            image.save(file.with_suffix('.avif'),quality=94,subsampling='4:4:4')
    with sync_playwright() as app:
        browser=app.chromium.launch(channel='chrome')
        icons(browser)
        compose(browser)
        browser.close()


if __name__=='__main__':
    BRAND.mkdir(parents=True,exist_ok=True)
    WORK.mkdir(parents=True,exist_ok=True)
    if sys.argv[1]=='vectors':
        vectors()
    elif sys.argv[1]=='export':
        export()
