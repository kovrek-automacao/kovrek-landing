"""Generate outlined DM Sans wordmark and small-size MaatUp lockup."""
from pathlib import Path
import build_logos as font

out=Path(__file__).resolve().parents[1]/'review/maatup-ceramica'
out.mkdir(parents=True,exist_ok=True)
font.WEIGHT=720
font.KERN=dict.fromkeys(font.KERN,-30)
paths,width,_=font.lettering()
type_paths=''.join(f'<path d="{d}"/>' for d in paths)
def svg(name,w,h,content):
    (out/name).write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" role="img" aria-label="MaatUp" fill="#111113">{content}</svg>',encoding="utf-8")

svg('maatup-wordmark-flat.svg',width,64,type_paths)
# A compact crossing and a single uninterrupted M with an upward terminal.
mark="""<g fill="#FF5A4E">
<rect x="7" y="31" width="11" height="11" rx="2" transform="rotate(16 12 36)"/>
<rect x="1" y="55" width="13" height="13" rx="3" transform="rotate(-12 7 61)"/>
<rect x="9" y="77" width="8" height="8" rx="2"/>
<rect x="24" y="15" width="8" height="8" rx="2" transform="rotate(-12 31 22)"/>
</g>
<g fill="none" stroke="#111113" stroke-linecap="round" stroke-width="12">
<path d="M66 81C38 68 32 18 55 18C71 18 73 37 69 53M43 82C17 93 15 46 51 46C84 46 78 84 94 84Q106 84 106 72V40Q106 24 117 38L141 69Q146 76 151 69L173 38Q184 24 184 40V84"/>
<path d="M181 36L196 22" stroke="#00BDE5"/>
<path d="M173 38Q184 24 184 40V54"/>
<path d="M31 53Q40 44 55 46" stroke="#FF5A4E"/>
</g>
<rect x="199" y="11" width="6" height="6" rx="1.5" fill="#00BDE5"/>
<rect x="209" y="1" width="13" height="13" rx="3" fill="#00BDE5"/>"""
svg('maatup-header.svg',500,100,mark+f'<g transform="translate(240 .45) scale({259/width:.6f})">{type_paths}</g>')
