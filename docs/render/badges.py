"""Writes docs/badges/*.svg: self-hosted badges, so the README needs no outside badge service.

The version comes from plugins/usage-bars/.claude-plugin/plugin.json, so run this after a version bump:
    python3 docs/render/badges.py      (needs Pillow: pip install pillow)
"""
import json
from pathlib import Path
from PIL import ImageFont

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'docs' / 'badges'
VERSION = json.loads((ROOT / 'plugins/usage-bars/.claude-plugin/plugin.json').read_text())['version']

# Only used to size each badge; textLength in the SVG makes the text fit whatever font the browser picks.
FONTS = ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/Library/Fonts/Arial Bold.ttf',
         '/System/Library/Fonts/Supplemental/Arial Bold.ttf', 'C:/Windows/Fonts/arialbd.ttf']
FONT = next(ImageFont.truetype(f, 11) for f in FONTS if Path(f).exists())

H, ACCENT, LABEL_BG = 20, '#c15f3c', '#2f353d'
BADGES = {
    'claude-code': ('Claude Code', 'plugin'),
    'version': ('version', VERSION),
    'license': ('license', 'MIT'),
}

for name, (label, value) in BADGES.items():
    lt, vt = FONT.getlength(label), FONT.getlength(value)
    lw, vw = lt + 16, vt + 16
    w = lw + vw
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="{w:.0f}" height="{H}" role="img" aria-label="{label}: {value}">
<title>{label}: {value}</title>
<clipPath id="r"><rect width="{w:.0f}" height="{H}" rx="4"/></clipPath>
<g clip-path="url(#r)"><rect width="{lw:.1f}" height="{H}" fill="{LABEL_BG}"/><rect x="{lw:.1f}" width="{vw:.1f}" height="{H}" fill="{ACCENT}"/></g>
<rect x=".5" y=".5" width="{w - 1:.0f}" height="{H - 1}" rx="3.5" fill="none" stroke="#fff" stroke-opacity=".18"/>
<g fill="#fff" font-family="DejaVu Sans,Verdana,Geneva,sans-serif" font-size="11" font-weight="bold" text-anchor="middle">
<text x="{lw / 2:.1f}" y="14" textLength="{lt:.1f}" lengthAdjust="spacingAndGlyphs">{label}</text><text x="{lw + vw / 2:.1f}" y="14" textLength="{vt:.1f}" lengthAdjust="spacingAndGlyphs">{value}</text></g>
</svg>
'''
    (OUT / f'{name}.svg').write_text(svg)
(OUT / 'platforms.svg').unlink(missing_ok=True)
print('badges written, version', VERSION)
