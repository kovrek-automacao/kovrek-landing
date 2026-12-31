"""Encode after render_header_m.py --sequence. Requires ffmpeg on PATH."""
from pathlib import Path
import json
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
FRAMES = ROOT / 'review/header-m-frames-final'
ASSETS = ROOT / 'site/assets'
TIMING = json.loads((ROOT / 'src/data/header-m-anchors.json').read_text())
COUNT = TIMING['fps'] * TIMING['seconds']


def export(name, *args):
    target = ASSETS / f'header-m-{name}'
    tmp = target.with_suffix('.tmp' + target.suffix)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', *args, tmp], check=True)
    tmp.replace(target)
    print(target.name, target.stat().st_size, 'bytes', flush=True)


def encode():
    for index in range(COUNT):
        path = FRAMES / f'{index:04}.png'
        if not path.is_file():
            raise FileNotFoundError(path)
    common = ['-framerate', str(TIMING['fps']), '-i', FRAMES / '%04d.png',
              '-frames:v', str(COUNT), '-an', '-vf', 'scale=out_color_matrix=bt709,format=yuv420p',
              '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709']
    export('motion.mp4', *common, '-c:v', 'libx264', '-preset', 'slow', '-crf', '18',
           '-movflags', '+faststart')
    codecs = subprocess.check_output(['ffmpeg', '-hide_banner', '-encoders'])
    if b'libvpx-vp9' in codecs:
        export('motion.webm', *common, '-c:v', 'libvpx-vp9', '-row-mt', '1', '-threads', '6',
               '-tile-columns', '1', '-cpu-used', '3', '-b:v', '0', '-crf', '24')


if __name__ == '__main__':
    export('poster.webp', '-i', ROOT / 'review/header-m-keyframe-assembled.png',
           '-c:v', 'libwebp', '-quality', '94', '-compression_level', '6')
    if '--poster-only' not in sys.argv:
        encode()
