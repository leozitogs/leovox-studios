# animation

Animações em vídeo do site. Por enquanto só o mascote do hero.

- `animated-404.webm`: o mascote saindo do zero da cena 404 (busto,
  maos na borda, olha pros lados, boné de mao, shrug e volta). Fonte
  mp4 verde 0x1CA40A do PO, 30fps, mesmo pipeline de chroma.
- `mascote-hero.webm`: animação do personagem no hero. VP8 com canal
  alpha, 1920x1080, 24fps, 5.04s, 1,07 MB. Autoplay em loop até o scroll;
  no estado final do hero entra o png estático de `branding/mascot/`.

## Pipeline oficial do mascote (After Effects fora do circuito)

A fonte é o mp4 com fundo verde (`Motion/hero-animation.mp4`), 1080p. O
key é feito direto no ffmpeg, sem After. O granulado da versao antiga
vinha de duas coisas somadas: ruido de compressao do VP8 com crf alto e
franja de chroma. A correcao e limpar o ruido do mp4 antes de comprimir e
verde MEDIDO do arquivo, nao o nominal, pro key fechar limpo sem comer a
borda do personagem.

```
ffmpeg -r 24 -i hero-animation.mp4 -vf "chromakey=0x14AF02:0.12:0.08,despill=type=green:mix=0.12:expand=0,format=yuva420p" -c:v ffv1 -an chave.mkv
ffmpeg -c:v ffv1 -i chave.mkv -f lavfi -i "color=0x101010:s=1920x1080:r=24:d=6" -filter_complex "[0]split[c][m];[c]hqdn3d=1.5:1.5:3:3,hue=s=0,format=yuv444p[c1];[m]alphaextract,format=gray,split[al][x];[x]lut=y='if(gt(val,0),255,0)',split=3[m1][m2][m3];[m1][m2][m3]mergeplanes=0x001020:yuv444p[mk];[1]format=yuv444p[b];[b][c1][mk]maskedmerge[cf];[cf][al]alphamerge,format=yuva420p" -c:v libvpx -deadline good -cpu-used 1 -crf 14 -b:v 1200k -qmin 0 -qmax 34 -auto-alt-ref 0 -g 121 -frames:v 121 -an mascote-hero.webm
```

- `0x14AF02` é o verde MEDIDO dos quatro cantos do frame (a media bate
  nesse valor; o nominal 0x12AD01 ficava fora e deixava franja).
- `-r 24` antes do input: o mp4 vem rotulado 60fps mas a animação é 24.
- similarity 0.12: acima disso o key come o personagem.
- blend 0.08: maior que isso o corpo inteiro fica semi-transparente,
  porque o chromakey mede distância só no plano de cor e os cinzas do
  mascote ficam "perto" do verde nessa régua.
- despill mix 0.12: tira a franja verde da borda sem avermelhar o branco.
- `hqdn3d`: tira o ruido do mp4. Era ele que pedia 4,9 MB.
- `hue=s=0`: o mascote e cinza; sem cor nao sobra tom esverdeado.
- `maskedmerge`: pinta de grafite o que e transparente, pro codec nao gastar
  bits no verde que ninguem ve. Sem isso o verde escondido pesa e suja a borda.
- nao comprimir mais que isso sem comparar quadro a quadro com o atual.

## Regras aprendidas em 10/06/2026, na ordem em que doeram

1. Browser só decodifica VP9 até Profile 0. Export 10 bits/4:4:4 vira
   Profile 3 e o vídeo é ignorado sem erro.
2. `alpha_mode=1` no container não garante alpha nos pixels. Checar com
   alphaextract: mínimo perto de 0 E máximo em 255.
3. VP9 com alpha buga no decode por hardware de algumas GPUs (flicker
   preto/azul). VP8 com alpha decodifica por software e é imune.
4. fps quebrado (24,12) causa judder. Cravar 24.
5. Vídeo com alpha se valida no browser, nunca em player comum.
6. Manter a saida em 1920x1080. Upscale do webm com alpha pra 2560x1440
   apareceu correto no ffmpeg (alphaextract 0 a 255) mas decodificou
   corrompido no browser (frames preto/azul/magenta, personagem
   invertendo). VP8 com alpha em resolucao grande nao e confiavel no
   decode por software. Nitidez no 2K se resolve no CSS, nao inflando o
   webm.
7. A fonte e o mp4 verde `hero-animation.mp4`. O `mascote-hero-mestre.mov`
   (ProRes 4444 com alpha) nao e a tomada do hero usada em producao.

## Mascote da 404

- `mascote-404.webp`: o ciclo que a cena usa. WebP animado, 624x678, 30fps,
  209 quadros (7s), com transparência também no Safari.
- `mascote-404-parado.webp`: o quadro de repouso, pra movimento reduzido.
- `animated-404.webm`: só a fonte. A cena não carrega mais este arquivo.

Como o ciclo foi feito, a partir dos quadros do webm:

1. Boca: em cada quadro a mancha da boca é achada pela posição do nariz,
   apagada com o branco da pele e trocada por um traço fechado, no ângulo
   da cabeça.
2. Limpeza: tons de cinza (a chave deixou franja roxa nas mãos), pretos e
   brancos chapados, contorno do alfa limpo.
3. Ordem dos quadros: 49 parado, piscada 48 a 38 e volta, 49 parado, 50 a
   124, 124 parado, 123 a 50. Vai e volta porque o vídeo começa e termina em
   poses diferentes.
4. `ffmpeg -framerate 30 -i %03d.png -c:v libwebp_anim -pix_fmt yuva420p
-quality 45 -compression_level 4 -loop 0 mascote-404.webp`
5. Mãos: o mp4 original corta os dedos na borda. Antes do passo 3 a tela
   ganha 40px de cada lado e cada dedo cortado é fechado com uma curva no
   mesmo traço de 5px. Nos quadros 103 a 114 os dedos voltam do mp4, porque
   saem esverdeados na fonte e a chave os apagava.

## Mascote do Hero no Safari

`mascote-hero-safari.mp4`: o mesmo mascote em H.264, 1600x1800, 24fps, com a
cor na metade de cima e a máscara na de baixo. Só o motor da Apple usa
(`src/scenes/Hero/mascoteSafari.ts`). Trocou o webm, gere este de novo:

```
ffmpeg -c:v libvpx -i mascote-hero.webm -filter_complex "[0]scale=1600:900,format=rgba,split[a][b];[b]alphaextract,format=rgb24[m];[a]format=rgb24[c];[c][m]vstack,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -crf 19 -profile:v high -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart -an mascote-hero-safari.mp4
```

## Versões do celular

Até 767px de largura o Hero pede arquivos menores (`src/scenes/Hero/index.tsx`).
Trocou o `mascote-hero.webm` ou o do Safari, gere os dois de novo:

```
ffmpeg -c:v libvpx -i mascote-hero.webm -vf "scale=1280:720:flags=lanczos,format=yuva420p" -c:v libvpx -deadline good -cpu-used 1 -crf 16 -b:v 900k -qmin 0 -qmax 38 -auto-alt-ref 0 -g 121 -an mascote-hero-celular.webm
ffmpeg -i mascote-hero-safari.mp4 -vf "scale=1280:1440:flags=lanczos,format=yuv420p" -c:v libx264 -preset slow -crf 24 -profile:v high -movflags +faststart -an mascote-hero-safari-celular.mp4
```
