"""Converte as fontes de public/fonts para woff2, ao lado do original.

    python scripts/fontes/woff2.py

Precisa do fontTools. O Brotli vem do Node (brotli.mjs), sem instalar nada.
Fonte de licença aberta sai só com o alfabeto latino, que é o que o site
escreve. Extenda e Lost in South mudam de formato e guardam todos os
caracteres: a licença delas não fala em versão cortada.
"""

import pathlib
import subprocess
import sys
import types

AQUI = pathlib.Path(__file__).resolve().parent
FONTES = AQUI.parents[1] / 'public' / 'fonts'


def node(modo, dados):
    return subprocess.run(
        ['node', str(AQUI / 'brotli.mjs'), modo], input=dados, stdout=subprocess.PIPE, check=True
    ).stdout


brotli = types.ModuleType('brotli')
brotli.MODE_FONT = 2
brotli.compress = lambda dados, mode=0, **_: node('c', bytes(dados))
brotli.decompress = lambda dados, **_: node('d', bytes(dados))
brotli.error = RuntimeError
sys.modules['brotli'] = brotli

from fontTools import subset  # noqa: E402
from fontTools.ttLib import TTFont  # noqa: E402

# O mesmo recorte "latin" do Google Fonts, mais as setas
LATINO = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2190-2193,U+2212,U+2215,U+FEFF,U+FFFD'

ABERTAS = [
    'Anton/Anton-Regular.ttf',
    'Bebas Neue/BebasNeue-Regular.ttf',
    'Montserrat/Montserrat-VariableFont_wght.ttf',
    'Poppins/Poppins-Regular.ttf',
    'Poppins/Poppins-Medium.ttf',
    'Poppins/Poppins-SemiBold.ttf',
    'Schoolbell/Schoolbell-Regular.ttf',
]
INTEIRAS = [
    'Extenda/extenda-30-deca.otf',
    'Extenda/Extenda-40-Hecto-trial.ttf',
    'Extenda/Extenda-80-Peta-trial.ttf',
    'Lost in South/Lost in South.otf',
]


def converter(caminho, cortar):
    origem = FONTES / caminho
    destino = origem.with_suffix('.woff2')
    opcoes = subset.Options()
    opcoes.layout_features = ['*']
    opcoes.name_IDs = ['*']
    opcoes.notdef_outline = True
    fonte = TTFont(origem)
    if cortar:
        corte = subset.Subsetter(opcoes)
        corte.populate(unicodes=subset.parse_unicodes(LATINO))
        corte.subset(fonte)
    fonte.flavor = 'woff2'
    fonte.save(destino)
    print(f'{origem.stat().st_size // 1024:>4} KB -> {destino.stat().st_size // 1024:>4} KB  {caminho}')


for f in ABERTAS:
    converter(f, True)
for f in INTEIRAS:
    converter(f, False)
