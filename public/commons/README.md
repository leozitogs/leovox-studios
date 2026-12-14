# commons

Assets genéricos que não pertencem a uma cena específica (ícones,
elementos repetidos, decorações).

- `pixacao-half-style.svg`, `seta-half-style.svg`,
  `star-half-style-1-green.svg` e `star-half-style-2-white.svg`:
  grafismos half-style da identidade (assinatura própria, não spray
  genérico, liberados pela regra de marca). Estreiam no cartaz de
  abertura da cena Pilares e podem se repetir em outras cenas. Os SVGs
  são os masters (cada um embute uma imagem; a seta passa de 5 MB); o
  site serve o `.webp` de mesmo nome, rasterizado no tamanho nativo do
  SVG e com alfa (a seta cai pra 260 KB).
- `stickers/`: os stickers da marca (arte do PO, recortados e em WebP
  de 512px) mais `emblema.webp`, o rosto do mascote no motor do megafone.
  Os oito novos (`rec`, `sem-corte`, `play`, `lvx`, `claquete`, `no-ar`,
  `recife`, `sonhos`) colam na TV de tubo do Sobre e saem de
  `scripts/stickers/gera.py`.
- `megafone.webp`: o megafone do Contato parado, pra quem não tem WebGL.
  Se o modelo mudar, esta imagem precisa ser refeita.
- `tv.webp`: a TV de tubo do retrato do fundador (Sobre) parada, com a
  foto em retícula, pra quem não tem WebGL e enquanto o 3D carrega. É uma
  foto do próprio 3D na pose de descanso; se o modelo, a pose ou a foto
  mudarem, refaça.
