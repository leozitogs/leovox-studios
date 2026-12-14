# As texturas da TV de tubo (scripts/blender/tv.py): a grade do
# alto-falante (#grade) e a marca (#marca). A tela é a foto do fundador
# (public/textures/tv/fundador.webp), tratada no shader (src/canvas/telaMaterial.ts).
#
#   python scripts/blender/tv-texturas.py <saida>/tv.html
#   node scripts/stickers/foto.mjs <saida>/tv.html <saida> grade marca
#   ffmpeg -i <saida>/grade.png -c:v libwebp -pix_fmt yuva420p -quality 90 public/textures/tv/grade.webp
#   ffmpeg -i <saida>/marca.png -c:v libwebp -pix_fmt yuva420p -quality 90 public/textures/tv/marca.webp
import re, sys
from pathlib import Path
R = Path(__file__).resolve().parents[2].as_posix()  # a raiz do projeto
lvx = re.search(r' d="([^"]+)"', open(R + '/public/branding/monogram/lvx-contorno.svg', encoding='utf-8').read()).group(1)
html = f'''<!doctype html><html><head><meta charset="utf-8"><style>
html,body{{margin:0;background:transparent}}
#grade,#marca{{width:512px;height:256px}}
</style></head><body>
<div id="grade"><svg viewBox="0 0 512 256" width="512" height="256">
<defs><pattern id="d" width="17" height="17" patternUnits="userSpaceOnUse"><circle cx="8.5" cy="8.5" r="4.6" fill="#000"/></pattern>
<clipPath id="c"><rect x="8" y="8" width="496" height="240" rx="60"/></clipPath></defs>
<rect x="8" y="8" width="496" height="240" fill="url(#d)" clip-path="url(#c)"/></svg></div>
<div id="marca"><svg viewBox="0 0 512 256" width="512" height="256">
<g transform="translate(150 128) scale(0.42) translate(-224 -219)"><path d="{lvx}" fill="#000"/></g>
<text x="250" y="152" font-family="Anton" font-size="78" fill="#000" letter-spacing="3">LEOVOX</text></svg></div>
</body></html>'''
html = html.replace('<head>', '<head><style>@font-face{font-family:Anton;src:url("file:///' + R + '/public/fonts/Anton/Anton-Regular.ttf")}</style>', 1)
open(sys.argv[1], 'w', encoding='utf-8').write(html)
