"""Writes docs/badges/*.svg: self-hosted badges, so they show while the repo is private and need no outside service."""
from pathlib import Path
from PIL import ImageFont

FONT = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 11)
OUT = Path(__file__).resolve().parent.parent / 'badges'
BADGES = {
    'claude-code': ('CLAUDE CODE', 'PLUGIN', '#d97757'),
    'version': ('VERSION', '0.1.0', '#2da44e'),
    'platforms': ('RUNS ON', 'WINDOWS · MACOS · LINUX', '#57606a'),
    'license': ('LICENSE', 'MIT', '#0969da'),
}

def width(text):
    return FONT.getlength(text) + 1.2 * len(text)  # letter-spacing

for name, (label, value, color) in BADGES.items():
    lw, vw = width(label) + 22, width(value) + 22
    w = lw + vw
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="{w:.0f}" height="28" role="img" aria-label="{label}: {value}">
<title>{label}: {value}</title>
<clipPath id="r"><rect width="{w:.0f}" height="28" rx="6"/></clipPath>
<g clip-path="url(#r)"><rect width="{lw:.1f}" height="28" fill="#24292f"/><rect x="{lw:.1f}" width="{vw:.1f}" height="28" fill="{color}"/></g>
<g fill="#fff" font-family="DejaVu Sans,Verdana,Geneva,sans-serif" font-size="11" font-weight="bold" letter-spacing="1.2" text-anchor="middle">
<text x="{lw / 2:.1f}" y="18">{label}</text><text x="{lw + vw / 2:.1f}" y="18">{value}</text></g>
</svg>
'''
    (OUT / f'{name}.svg').write_text(svg)
