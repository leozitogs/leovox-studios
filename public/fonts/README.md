# fonts

As 7 fontes da marca, organizadas por pasta de família. O @font-face
em `src/styles/tokens.css` aponta direto pros arquivos daqui.

| Família | Arquivo em uso | Papel |
| --- | --- | --- |
| Anton | `Anton/Anton-Regular.woff2` | Display primária, headlines |
| Bebas Neue | `Bebas Neue/BebasNeue-Regular.woff2` | Numeração, kickers, labels |
| Extenda 30 Deca | `Extenda/extenda-30-deca.woff2` | Momentos-assinatura |
| Extenda 40 Hecto | `Extenda/Extenda-40-Hecto-trial.woff2` | Momentos-assinatura (headline do hero) |
| Extenda 80 Peta | `Extenda/Extenda-80-Peta-trial.woff2` | Reserva pra statements largos |
| Montserrat | `Montserrat/Montserrat-VariableFont_wght.woff2` | Corpo institucional (variável) |
| Poppins | `Poppins/Poppins-Regular.woff2` e `Poppins-Medium.woff2` | Corpo conversacional, formulário |
| Lost in South | `Lost in South/Lost in South.woff2` | Selo e frases-assinatura |
| Schoolbell | `Schoolbell/Schoolbell-Regular.woff2` | Anotação à mão |

O site usa só os `.woff2`. Os `.ttf` e `.otf` ao lado são os originais: ficam no
repositório e fora do site publicado (`public/.assetsignore`). Para refazer:

```
python -X utf8 scripts/fontes/woff2.py
```

As de licença aberta saem só com os caracteres latinos. Extenda e Lost in South
vão inteiras.

Licenças: dadas como resolvidas pelo PO (decisão 112, 2026-12-14). Os arquivos
da pasta ainda são os baixados antes: Extenda 40 e 80 em corte trial, Lost in
South na versão de uso pessoal. Se a compra trouxe arquivos novos, troque os
originais e rode o comando acima. A Brush Up não está em uso.
