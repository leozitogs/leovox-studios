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
- `texture-paper-two.png` e `texture-paper-two.webp`: o segundo papel, com
  transparência (usado sem multiplicar e com filtro de brilho, por isso
  fica translúcido em WebP com alfa).

Pra regenerar a partir dos masters, com o `sharp` do projeto:

```
node -e "const s=require('sharp');s('public/textures/texture-paper.png').flatten({background:'#ffffff'}).jpeg({quality:80,mozjpeg:true}).toFile('public/textures/texture-paper.jpg');s('public/textures/texture-paper-two.png').webp({quality:80,alphaQuality:85,effort:6,smartSubsample:true}).toFile('public/textures/texture-paper-two.webp')"
```

O noise leve do estado final do hero não tem asset: sai por CSS/SVG
direto no código. Halftone e serigrafia são as heranças visuais
permitidas e incentivadas pela marca.
