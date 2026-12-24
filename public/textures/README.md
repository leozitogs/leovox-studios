# textures

Texturas de sobreposição das cenas. Os `.png` são os masters (fora do
caminho do site); o site serve as versões comprimidas.

- `texture-paper.png`: master do papel amassado, sujeira escura com
  transparência (4K).
- `texture-paper.jpg`: o mesmo papel achatado sobre branco, opaco, em JPEG
  4K (de 6 MB pra 0,9 MB). Toda camada que usa ele multiplica
  (`mix-blend-mode` ou `background-blend-mode: multiply`): multiplicar o
  papel achatado dá o mesmo resultado que a versão translúcida. Camada
  nova com esse papel tem que multiplicar, senão cobre a cena de branco.
- `texture-paper.avif` e `texture-paper-celular.avif` (2560 px): o mesmo papel
  achatado, bem mais leve. É o que a maioria dos navegadores baixa; o JPEG
  ficou de reserva.
- `texture-paper-two.png`, `.avif` e `.webp`: o segundo papel, com transparência
  (usado sem multiplicar e com filtro de brilho).

O CSS usa `var(--papel)` e `var(--papel-dois)`, nunca o arquivo direto
(`src/styles/tokens.css`). Para refazer tudo, menos o JPEG, a partir dos originais:

```
node scripts/imagens/leves.mjs
```

O noise leve do estado final do hero não tem asset: sai por CSS/SVG
direto no código. Halftone e serigrafia são as heranças visuais
permitidas e incentivadas pela marca.

## Tela de manutenção (Rebobinando)

- `papel-amassado-preto.webp` (1920 px) e `papel-amassado-claro.webp` (1600 px): versões leves de `texture-paper.png` e `texture-paper.jpg`, em cinza, com o contraste do preto aberto.

## Abertura (Solta o som?)

- `selo-disco.webp` (1024 px): o selo do vinil, uma capa de disco em colagem (jornal, spray verde, papel rasgado) com o mascote no meio. Base gerada no Codex a partir do mascote oficial; o logotipo é o arquivo da marca e o texto da borda é Bebas. O furo do disco cai no cabelo dele.

## Trabalhos dos Pilares

- `vinco-papel.webp`: dobras do papel em preto e branco transparentes, por cima dos trabalhos dos Pilares. Gerado por `node scripts/imagens/vinco.mjs`.
