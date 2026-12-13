# models

Modelos 3D pro canvas WebGL (R3F).

- `megafone.glb`: o megafone do Contato. Não edite à mão: ele sai de
  `scripts/blender/megafone.py`. Pra gerar de novo, na raiz do projeto:
  `blender -b --factory-startup -P scripts/blender/megafone.py -- public/models/megafone.glb`.
  Os nomes dos materiais dizem ao shader que tinta usar (`src/canvas`).
