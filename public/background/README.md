# background

Fundos de cena.

- `bg-predios.webp`: o fundo do hero. Prédios residenciais em P&B com
  halftone, céu claro. Arte do Leonardo (proposta-hero-leovox2), reduzida
  a 2560px e escurecida 20% (contraste +8%) na conversão, pro céu ficar
  cinza como na composição.
- `bg-predios.avif`: o mesmo fundo, mais leve (`scripts/imagens/leves.mjs`). O
  WebP ficou de reserva e é a fonte dele. O CSS usa `var(--predios)`.
- `bg-predios-frente.webp`: os mesmos prédios, sem halftone, sobre branco.
  Entra por cima da frase e do pixo em multiplicar (o branco some), a 50%
  no repouso. Mesmo enquadramento do fundo, então os dois casam no cover.
- `bg-buildings.png`: o fundo antigo do hero (4K, 5MB+). Fora de uso desde
  a decisão 77; fica até a limpeza de assets.
