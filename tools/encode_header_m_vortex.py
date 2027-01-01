"""Encode the Cycles loop and its static fallback using the exported timing."""
from pathlib import Path
import json
import subprocess

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT/'site/assets'
FRAMES = ROOT/'review/m-vortex-frames'
META = json.loads((ASSETS/'header-m-anchors.json').read_text())
COUNT = len(META['frames'])
FPS = META['fps']
assert COUNT == round(META['seconds'] * FPS) == 461
for i in range(COUNT):
    if not (FRAMES/f'{i:04}.png').is_file():
        raise FileNotFoundError(i)

def export(name, *args):
    target=ASSETS/f'header-m-{name}'
    tmp=target.with_suffix('.tmp'+target.suffix)
    subprocess.run(['ffmpeg','-nostdin','-y','-loglevel','error',*args,tmp],check=True)
    if target.suffix!='.webp':
        data=subprocess.check_output(['ffprobe','-v','error','-count_frames',
            '-show_entries','stream=codec_type,nb_read_frames,avg_frame_rate,pix_fmt',
            '-of','json',tmp])
        stream,=json.loads(data)['streams']
        assert stream['codec_type']=='video' and int(stream['nb_read_frames'])==COUNT
        assert stream['avg_frame_rate']==f'{FPS}/1' and stream['pix_fmt']=='yuv420p'
    tmp.replace(target)
    print(target.name,target.stat().st_size,'bytes',flush=True)
    return target.stat().st_size

export('poster.webp','-i',ROOT/'review/pilot-03-m15-clean.png',
       '-c:v','libwebp','-quality','95','-compression_level','6')

common=['-framerate',str(FPS),'-i', FRAMES/'%04d.png','-frames:v',str(COUNT),'-an',
        '-vf','scale=out_color_matrix=bt709,format=yuv420p',
        '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-g','48']
for crf in (17,19,21,23,25):
    size=export('vortex.mp4',*common,'-c:v','libx264','-preset','slow',
                '-crf',str(crf),'-movflags','+faststart')
    if size<3500000:
        break
export('vortex.webm',*common,'-c:v','libvpx-vp9','-row-mt','1','-threads','6',
       '-tile-columns','1','-cpu-used','3','-b:v','0','-crf','23')
