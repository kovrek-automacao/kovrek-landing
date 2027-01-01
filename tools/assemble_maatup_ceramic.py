"""Assemble the RGBA studio passes, optional contact shadow and responsive lockups."""
import sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'review/.logo-python'))
import numpy as np
from PIL import Image, ImageFilter
out=root/'review/maatup-ceramica'
work=out/'work'

def clear(size):
    return Image.new('RGBA',size)
def shadow(size):
    w,h=size
    y,x=np.ogrid[:h,:w]
    def bed(cx,cy,sx,sy,k):
        return k*np.exp(-((x/w-cx)/sx)**2-((y/h-cy)/sy)**2)
    a=bed(.531,.795,.296,.031,.072)+bed(.35,.775,.118,.022,.096)+bed(.502,.787,.079,.011,.088)+bed(.80,.795,.069,.015,.119)+bed(.8,.789,.028,.006,.094)
    layer=Image.new('RGBA',size,'#111113')
    layer.putalpha(Image.fromarray(np.round(255*a).astype('uint8')))
    return layer
def glow(src,night=False):
    # Narrow colour selection rejects all white softbox reflections.
    size=src.size
    thumb=src.resize(tuple(round(x*.4) for x in size),Image.Resampling.LANCZOS)
    a=np.asarray(thumb,dtype=np.float32)/255
    red=np.maximum(a[:,:,0]-a[:,:,1],0)
    blue=np.maximum(a[:,:,2]-a[:,:,0],0)
    layer=clear(thumb.size)
    for tone,m in [('#FF5A4E',red),('#00BDE5',blue)]:
        c=Image.new('RGBA',thumb.size,tone)
        m=Image.fromarray((m*a[:,:,3]*255).astype('uint8'))
        for radius,opacity in [(.004,.34),(.013,.25),(.027,.095)]:
            blur=m.filter(ImageFilter.GaussianBlur(thumb.width*radius))
            c.putalpha(blur.point(lambda x:x*opacity*(2 if night else 1)))
            layer.alpha_composite(c)
    return Image.alpha_composite(layer.resize(size,Image.Resampling.BILINEAR),src)
def over(src,tone):
    bg=Image.new('RGBA',src.size,tone)
    bg.alpha_composite(src)
    return bg.convert('RGB')
def make(night):
    suffix='-dark' if night else ''
    symbol=Image.open(work/('symbol'+suffix+'.png')).convert('RGBA')
    body=glow(symbol,night)
    bounds=symbol.getbbox()
    word=Image.open(work/('wordmark'+suffix+'.png')).convert('RGBA')
    title=glow(word,night)
    if not night:
        body.save(out/'maatup-hero.png')
        layer=shadow(symbol.size)
        layer.save(out/'maatup-shadow.png')
        layer.alpha_composite(body)
        layer.save(out/'maatup-hero-shadowed.png')
        over(layer,'#FFFFFF').save(out/'maatup-white.png')
        title.save(out/'maatup-wordmark.png')
        over(shadow((1152,768)),'#FFFFFF').save(work/'bed.png')
    else:
        over(body,'#111113').save(out/'maatup-hero-dark.png')
    def place(src,bbox,width,x,y):
        l,t,r,b=bbox
        s=width/(r-l)
        piece=src.resize((round(src.width*s),round(src.height*s)),Image.Resampling.LANCZOS)
        lockup.alpha_composite(piece,(round(x-l*s),round(y-(t+b)*s/2)))
    lockup=clear((3000,600))
    place(body,bounds,1095,45,283)
    place(title,word.getbbox(),1718,1237,315)
    if night:
        over(lockup,'#111113').save(out/'maatup-footer.png')
        lockup.save(out/'maatup-footer-alpha.png')
    else:
        lockup.save(out/'maatup-lockup.png')
make(False)
make(True)

if '--movie' in sys.argv:
    import subprocess
    folder=work/'sequence'
    if not all((folder/f'{frame:04d}.png').exists() for frame in range(144)):
        raise RuntimeError('Render --scene loop before assembling --movie')
    subprocess.run(['ffmpeg','-loglevel','error','-y','-framerate','24','-i',str(folder/'%04d.png'),
        '-framerate','24','-i',str(work/'bed.png'),'-filter_complex',
        '[1:v][0:v]overlay=format=rgb:eval=init,hqdn3d=1.45:1:1.75:1.3,format=yuv420p',
        '-r','24','-frames:v','144','-c:v','libx264','-preset','slow','-crf','15',
        '-movflags','+faststart','-an',str(out/'maatup-loop.mp4')],check=True)
