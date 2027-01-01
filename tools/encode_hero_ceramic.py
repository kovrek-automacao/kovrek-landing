"""MaatUp / composite Cycles straight RGBA onto white + encode the alpha master.
Requires Pillow, NumPy and FFmpeg with libx264 and libvpx-vp9. --watch can
consume a running, sequential render. --track-only checks the camera pass.
"""
from pathlib import Path
import argparse,sys,time,json,shutil,subprocess
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'review/.logo-python'))
from PIL import Image,ImageFilter,ImageEnhance
import numpy as np

work=root/'review/hero-ceramic'
assets=root/'site/assets'
frames=work/'frames'
parser=argparse.ArgumentParser()
parser.add_argument('--rim-pass',action='store_true')
parser.add_argument('--watch',action='store_true')
parser.add_argument('--track-only',action='store_true')
args=parser.parse_args()
w,h,fps,count=1920,1280,30,480
name='hero-ceramic'
def anchors(folder):
    rows=[json.loads((folder/f'{i:04d}.json').read_text()) for i in range(count)]
    for i,row in enumerate(rows):
        assert abs(row['t']-i/fps)<.00001
        for key in ['problems','solutions']:
            assert len(row[key])==3
            for p in row[key]:
                if p: assert -.02<p[0]<1 and 0<p[1]<1
        if i<=330: assert not any(row['solutions'])
        if 183<=i<=330: assert not any(row['problems'])
    events=[dict(id=i,entry=entry,absorbed=absorb,emergence=exit_at,landing=land,
                 dissolve=round(14.84+.065*(2-i),3)) for i,(entry,absorb,exit_at,land) in
            enumerate(zip([.06,1.04,2.01],[4.,4.96,5.92],[11.,11.96,12.92],[11.96,12.92,13.88]))]
    if 'accents' not in rows[0] and (work/'tracking/0000.json').exists():
        for i,row in enumerate(rows):
            tracked=json.loads((work/'tracking'/f'{i:04d}.json').read_text())
            if 'accents' in tracked: row['accents']=tracked['accents']
    data=dict(fps=fps,width=w,height=h,seconds=16,origin='top-left normalized, null when absent',
        events=events,accentEntries=[round(.19+events[j%3]['entry'],3) for j in range(6)],frames=[{k:v for k,v in row.items() if k!='floor'} for row in rows])
    (assets/f'{name}.json').write_text(json.dumps(data,separators=(',',':')))
    return rows

def render_pass(i,points):
    # Wait for the following frame manifest before reading a concurrent PNG.
    ready=frames/f'{i+1:04d}.json' if i+1<count else frames/'0479.png'
    path=frames/f'{i:04d}.png'
    deadline=time.monotonic()+240
    while True:
        if ready.exists():
            try:
                src=Image.open(path)
                src.load()
                break
            except (OSError,ValueError):
                pass
        if not args.watch or time.monotonic()>deadline:raise RuntimeError(str(path))
        time.sleep(.45)
    assert src.size==(w,h) and src.mode=='RGBA'
    # Optional overlap for a cropped preview pass. The full scene now renders with extra overscan.
    if args.rim_pass and 281<=i<360:
        rim=work/'rim'/path.name
        while args.watch and not (work/'rim/0359.png').exists() and time.monotonic()<deadline+300:
            time.sleep(1)
        with Image.open(rim) as extra:
            field=extra.getbbox()
            assert field and field[0]>107 and field[1]>440 and field[3]<1130, field
            alpha=np.clip((321-np.arange(329))/42,0,1)
            mask=Image.fromarray(np.tile((alpha*255).astype('uint8'),(h,1)))
            src.paste(extra.crop((0,0,329,h)),(0,0),mask)
    # Neutral contact shadows follow the three projected load-bearing points of
    # the sculpture, preserving a zero-alpha surround including all four corners.
    y,x=np.ogrid[:320,:480]
    def bed(p,sx,sy,g):
        return g*np.exp(-((x/480-p[0])/sx)**2-((y/320-p[1])/sy)**2)
    l,c,r=points
    s=(r[0]-l[0])/.447
    alpha=bed(((l[0]+r[0])/2,(l[1]+r[1])/2+.021*s),.29*s,.029*s,.065)
    for pt,sx,sy,opacity,dy in [(l,.118,.021,.11,.022),(c,.079,.012,.088,.015),(r,.069,.014,.11,0),(r,.026,.006,.095,-.009)]:
        alpha+=bed((pt[0],pt[1]+dy*s),sx*s,sy*s,opacity)
    # AgX shoulder compensation on chroma alone, retaining white reflections.
    a=src.resize((480,320),Image.Resampling.BILINEAR)
    pix=np.asarray(a,dtype='f')/255
    mask=Image.fromarray(np.rint(alpha*255).astype('uint8'))
    layer=Image.new('RGBA',a.size,'#111113')
    layer.putalpha(mask)
    delta=(pix[:,:,0]-pix[:,:,2])*pix[:,:,3]
    for color,channel in [('#FF5A4E',delta),('#00BDE5',-delta)]:
        glow=Image.new('RGBA',a.size,color)
        glow.putalpha(Image.fromarray((np.maximum(channel,0)*102).astype('uint8')).filter(ImageFilter.GaussianBlur(4)))
        layer.alpha_composite(glow)
    merged=layer.resize(src.size,Image.Resampling.BILINEAR)
    # Saturation adjustment on opaque cinema pass only.
    src=ImageEnhance.Color(src).enhance(1.22)
    merged.alpha_composite(src)
    return merged

def encode(rows):
    export=work/'final'
    export.mkdir(exist_ok=True)
    base=['ffmpeg','-y','-v','error','-f','rawvideo','-video_size',f'{w}x{h}','-framerate','30']
    def writer(fmt,params):
        return subprocess.Popen(base+['-pix_fmt',fmt,'-i','pipe:0','-an','-threads','3','-g','60']+params,stdin=subprocess.PIPE)
    mp4=writer('rgb24',['-c:v','libx264','-preset','medium','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',str(export/'film.mp4')])
    webm=writer('rgba',['-c:v','libvpx-vp9','-b:v','0','-crf','22','-deadline','good','-cpu-used','4',
                       '-auto-alt-ref','0','-row-mt','1','-pix_fmt','yuva420p',str(export/'film.webm')])
    for i,row in enumerate(rows):
        rgba=render_pass(i,row['floor'])
        if i==0:first=rgba
        if i==count-1:
            assert not any(row['problems']+row['solutions'])
            rgba=first
        white=Image.new('RGB',rgba.size,'white')
        white.paste(rgba,mask=rgba.getchannel('A'))
        if not i:white.save(assets/f'{name}-cover.webp',quality=96)
        mp4.stdin.write(white.tobytes())
        webm.stdin.write(rgba.tobytes())
        if i%12==0 or i in (91,422,479):
            print(i,flush=True)
            white.save(work/f'preview-{i:04}.png')
    for p in (mp4,webm):p.stdin.close()
    assert not mp4.wait() and not webm.wait()
    for ext in ['mp4','webm']:
        shutil.copyfile(export/('film.'+ext),assets/f'{name}.{ext}')
    assert anchors(frames)==rows
if __name__=='__main__':
    source=root/'review/maatup-ceramica/maatup-hero-shadowed.png'
    if source.exists():shutil.copyfile(source,assets/f'{name}-still.png')
    rows=anchors(work/'tracking' if args.track_only or args.watch else frames)
    if not args.track_only:encode(rows)
