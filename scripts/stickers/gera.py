# Os stickers da TV de tubo (cena Sobre): rec, sem-corte, play, lvx,
# claquete, no-ar, recife e sonhos. Gera um HTML com um #id por sticker;
# foto.mjs fotografa cada um com fundo transparente e o ffmpeg passa pra WebP.
#
#   python scripts/stickers/gera.py <saida>/stickers.html
#   node scripts/stickers/foto.mjs <saida>/stickers.html <saida> rec sem-corte play lvx claquete no-ar recife sonhos
#   ffmpeg -i <saida>/rec.png -c:v libwebp -pix_fmt yuva420p -quality 90 public/commons/stickers/rec.webp
#
# A paleta é a da marca: preto, verde chapado, o creme do 3D e o off-white.
import re, sys
from pathlib import Path
R = Path(__file__).resolve().parents[2].as_posix()  # a raiz do projeto
lvx = re.search(r' d="([^"]+)"', open(R + '/public/branding/monogram/lvx-contorno.svg', encoding='utf-8').read()).group(1)
G, K, C, W = '#19BC00', '#000000', '#d8cec5', '#FBFBFB'
DEFS = f'''<defs>
<pattern id="ht" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="5.5" cy="5.5" r="2.6" fill="{K}"/></pattern>
<pattern id="htg" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="5.5" cy="5.5" r="2.4" fill="{G}"/></pattern>
</defs>'''

def corte(forma, giro=0, cx=256, cy=256):
    """o recorte do sticker: borda branca larga, contorno de tinta e a arte"""
    return f'''<g transform="rotate({giro} {cx} {cy})">
<g fill="{W}" stroke="{W}" stroke-width="44" stroke-linejoin="round">{forma}</g>
<g fill="none" stroke="{K}" stroke-width="4" stroke-linejoin="round" transform="translate(0 0)">{forma.replace('<', '<').replace('fill=', 'data-f=')}</g>
</g>'''

def sticker(nome, forma, arte, giro=0):
    return nome, f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">{DEFS}<g transform="rotate({giro} 256 256)"><g fill="{W}" stroke="{W}" stroke-width="46" stroke-linejoin="round" stroke-linecap="round">{forma}</g>{arte}</g></svg>'

T = 'stroke="#000" stroke-width="13" stroke-linejoin="round"'
lista = []

# 1. REC: o plano-sequência gravando
lista.append(sticker('rec', '<rect x="58" y="158" width="396" height="196" rx="44"/>', f'''
<rect x="58" y="158" width="396" height="196" rx="44" fill="{K}"/>
<circle cx="150" cy="256" r="50" fill="{G}" {T.replace('#000','#000')}/>
<path d="M150 206 a50 50 0 0 1 0 100 a62 62 0 0 0 0-100z" fill="url(#ht)" opacity="0"/>
<text x="222" y="303" font-family="Anton" font-size="132" fill="{W}" letter-spacing="4">REC</text>''', -6))

# 2. SEM CORTE: o codinome do projeto, em etiqueta de papel
lista.append(sticker('sem-corte', '<path d="M64 120 L452 100 L446 384 L70 408 Z"/>', f'''
<path d="M64 120 L452 100 L446 384 L70 408 Z" fill="{C}" {T}/>
<path d="M66 330 L447 312 L446 384 L70 408 Z" fill="url(#ht)"/>
<text x="96" y="226" font-family="Anton" font-size="118" fill="{K}" transform="rotate(-3 256 256)">SEM</text>
<text x="96" y="338" font-family="Anton" font-size="118" fill="{K}" transform="rotate(-3 256 256)">CORTE</text>
<rect x="100" y="352" width="190" height="42" fill="{G}" stroke="#000" stroke-width="8" transform="rotate(-3 256 256)"/>
<text x="112" y="384" font-family="Bebas Neue" font-size="33" fill="{K}" letter-spacing="2" transform="rotate(-3 256 256)">TOMADA ÚNICA</text>''', 5))

# 3. PLAY
lista.append(sticker('play', '<circle cx="256" cy="256" r="186"/>', f'''
<circle cx="256" cy="256" r="186" fill="{G}" {T}/>
<path d="M256 70 a186 186 0 0 1 0 372 a150 186 0 0 0 0-372z" fill="url(#ht)" transform="rotate(35 256 256)"/>
<path d="M206 166 L362 256 L206 346 Z" fill="{W}" {T}/>''', 0))

# 4. LVX: o monograma oficial
lista.append(sticker('lvx', '<circle cx="256" cy="256" r="196"/>', f'''
<circle cx="256" cy="256" r="196" fill="{K}"/>
<circle cx="256" cy="256" r="172" fill="{C}" {T}/>
<path d="M256 84 a172 172 0 0 1 0 344 a130 172 0 0 0 0-344z" fill="url(#ht)" transform="rotate(25 256 256)"/>
<g transform="translate(256 262) scale(0.62) translate(-224 -219)"><path d="{lvx}" fill="{G}" stroke="#000" stroke-width="20" stroke-linejoin="round"/></g>''', -8))

# 5. CLAQUETE
lista.append(sticker('claquete', '<path d="M92 214 L420 214 L420 418 L92 418 Z M84 150 L398 78 L414 146 L100 218 Z"/>', f'''
<rect x="92" y="214" width="328" height="204" rx="10" fill="{K}"/>
<g transform="rotate(-13 92 214)">
<rect x="92" y="150" width="324" height="64" fill="{W}" {T}/>
<path d="M120 150 L168 150 L140 214 L92 214 Z M220 150 L268 150 L240 214 L192 214 Z M320 150 L368 150 L340 214 L292 214 Z" fill="{K}"/>
</g>
<rect x="92" y="226" width="328" height="56" fill="{W}"/>
<path d="M92 226 L132 226 L112 282 L92 282 Z M172 226 L212 226 L192 282 L152 282 Z M252 226 L292 226 L272 282 L232 282 Z M332 226 L372 226 L352 282 L312 282 Z" fill="{K}"/>
<text x="118" y="342" font-family="Bebas Neue" font-size="44" fill="{C}" letter-spacing="3">TOMADA</text>
<text x="118" y="398" font-family="Bebas Neue" font-size="44" fill="{C}" letter-spacing="3">LEOVOX</text>
<text x="290" y="400" font-family="Anton" font-size="118" fill="{G}">01</text>''', 4))

# 6. NO AR: placa com antena de TV
lista.append(sticker('no-ar', '<rect x="62" y="196" width="388" height="180" rx="30"/><path d="M256 196 L176 86 M256 196 L336 86" stroke-width="60"/><circle cx="176" cy="86" r="24"/><circle cx="336" cy="86" r="24"/>', f'''
<path d="M256 200 L176 86 M256 200 L336 86" stroke="#000" stroke-width="12" stroke-linecap="round"/>
<circle cx="176" cy="86" r="20" fill="{G}" {T}/>
<circle cx="336" cy="86" r="20" fill="{G}" {T}/>
<rect x="62" y="196" width="388" height="180" rx="30" fill="{G}" {T}/>
<rect x="62" y="318" width="388" height="58" rx="0" fill="url(#ht)" clip-path="inset(0 round 30px)"/>
<text x="256" y="336" text-anchor="middle" font-family="Anton" font-size="138" fill="{K}" letter-spacing="6">NO AR</text>''', -4))

# 7. RECIFE 81: carimbo
lista.append(sticker('recife', '<circle cx="256" cy="256" r="196"/>', f'''
<circle cx="256" cy="256" r="196" fill="{K}"/>
<circle cx="256" cy="256" r="134" fill="none" stroke="{C}" stroke-width="6"/>
<path id="arco" d="M256 256 m-160 0 a160 160 0 1 1 320 0 a160 160 0 1 1 -320 0" fill="none"/>
<text font-family="Bebas Neue" font-size="42" fill="{C}" letter-spacing="9"><textPath href="#arco" startOffset="0">RECIFE · PERNAMBUCO · BRASIL · </textPath></text>
<text x="256" y="318" text-anchor="middle" font-family="Anton" font-size="170" fill="{G}">81</text>''', 6))

# 8. DESENVOLVA SEUS SONHOS: faixa
lista.append(sticker('sonhos', '<path d="M40 210 L96 196 L96 340 L40 354 L68 282 Z M472 170 L416 156 L416 300 L472 314 L444 242 Z M72 190 L440 136 L440 300 L72 354 Z"/>', f'''
<path d="M40 214 L106 196 L106 340 L40 358 L70 284 Z" fill="{G}" {T}/>
<path d="M472 170 L406 152 L406 296 L472 314 L442 240 Z" fill="{G}" {T}/>
<path d="M72 190 L440 136 L440 300 L72 354 Z" fill="{K}" {T}/>
<g transform="rotate(-8.3 256 245)">
<text x="256" y="228" text-anchor="middle" font-family="Bebas Neue" font-size="58" fill="{C}" letter-spacing="7">DESENVOLVA</text>
<text x="256" y="314" text-anchor="middle" font-family="Anton" font-size="68" fill="{G}">SEUS SONHOS</text>
</g>''', 0))

F = 'file:///C:/Design/Leovox/leovox-portfolio/public/fonts'
html = f'''<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{{font-family:Anton;src:url("{F}/Anton/Anton-Regular.ttf")}}
@font-face{{font-family:"Bebas Neue";src:url("{F}/Bebas Neue/BebasNeue-Regular.ttf")}}
html,body{{margin:0;background:transparent}} div{{width:512px;height:512px}}
</style></head><body>''' + ''.join(f'<div id="{n}">{s}</div>' for n, s in lista) + '</body></html>'
open(sys.argv[1], 'w', encoding='utf-8').write(html)
print(' '.join(n for n, _ in lista))
