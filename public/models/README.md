# models

Modelos 3D pro canvas WebGL (R3F).

- `megafone.glb`: o megafone do Contato. Não edite à mão: ele sai de
  `scripts/blender/megafone.py`. Pra gerar de novo, na raiz do projeto:
  `blender -b --factory-startup -P scripts/blender/megafone.py -- public/models/megafone.glb`.
  Os nomes dos materiais dizem ao shader que tinta usar (`src/canvas`).
- `tv.glb`: a TV de tubo do retrato do fundador (Sobre). Sai de
  `scripts/blender/tv.py`, do mesmo jeito:
  `blender -b --factory-startup -P scripts/blender/tv.py -- public/models/tv.glb`.
  A grade e a marca moram em `public/textures/tv/` e saem de
  `scripts/blender/tv-texturas.py`. A tela é `public/textures/tv/fundador.webp`,
  a foto do fundador recortada na proporção da tela (1,375), que o shader
  `src/canvas/telaMaterial.ts` transforma em retícula e onda de cor.
