# Assets dos previews de Pilares

Os painéis já possuem composição, interação e movimento. Preencha os caminhos em `src/scenes/Pilares/frentes.ts` quando os trabalhos reais estiverem aprovados para publicação.

## No ar

- `moto-burguer.webp`: prancha 2560 x 1600 do trabalho 01.1. Só publicar com a autorização do cliente.
- `camisa-olympus.webp`: foto 1280 x 1600 do trabalho 01.2.
- `amaranthos.mp4` e `amaranthos-poster.webp`: site gravado, 1280 x 800, laço de 17 s, trabalho 02.1. Só publicar com a autorização da cliente.
- `leovox-site.mp4` e `leovox-site-poster.webp`: este site gravado, 1280 x 800, 30 s, trabalho 02.2. Regravar quando uma cena mudar.
- `image-pipelines.mp4` e `image-pipelines-poster.webp`: animação 1280 x 800, laço de 21 s, trabalho 03.1. Usa flyers do Moto Burguer: mesma autorização do cliente.
- `analista-agentico.mp4` e `analista-agentico-poster.webp`: animação 1280 x 800, laço de 21 s, trabalho 03.2. Dados de projeto próprio sobre a base pública da Olist.

Vídeo gravado do navegador sai em bt709 (`out_color_matrix=bt709` e as marcas de cor no ffmpeg), senão o verde da marca escurece.

## 01 Identidade & Design

Pasta sugerida: `public/works/pilares/identidade/`

- `key-visual.webp`: composição principal 16:10, mínimo 2400 px no maior lado.
- `symbol.svg`: símbolo isolado e com fundo transparente.
- `application-01.webp`: aplicação vertical 4:5.
- `application-02.webp`: segunda aplicação vertical 4:5.

## 02 Presença Digital

Pasta sugerida: `public/works/pilares/digital/`

- `vertical.webm`: vídeo 9:16, sem interface de rede social, entre 6 e 12 segundos.
- `vertical-poster.webp`: poster do vídeo.
- `square.webp`: publicação 1:1.
- `landscape.webp`: thumbnail 16:9.

Produção de conteúdo e edição de vídeo permanecem como entregas de Presença Digital.

## 03 Tecnologia & Automação

Pasta sugerida: `public/works/pilares/tecnologia/`

- `desktop.webp`: captura 16:9 em resolução nativa.
- `mobile.webp`: captura 9:18.
- `recording.webm`: demonstração de 8 a 15 segundos.
- `recording-poster.webp`: poster da demonstração.

## Regras

- Não incluir dado privado, credencial ou identificação de usuário.
- Confirmar autorização pública do cliente antes de preencher `src`.
- SVG é preferido para marcas e símbolos.
- Imagens raster devem preservar margem para crops responsivos.
- Vídeos entram mudos, em loop, com poster e `preload="metadata"`.
- Cada vídeo tem uma versão `-celular.mp4`, de 800x500, servida até 767px:
  `ffmpeg -i nome.mp4 -vf "scale=800:500:flags=lanczos,format=yuv420p" -c:v libx264 -preset slow -crf 27 -profile:v high -movflags +faststart -an nome-celular.mp4`
