# Banner Saikai na folha de contato

O banner atualizado entra na tira de 2023 da cena Sobre. O WebP tem 1200 × 500 pixels e conserva a proporção de 12:5 e toda a composição. As artes de portfólio selecionadas usam a mesma moldura proporcional da folha.

- Base da entrega: `d4b21af`, confirmada na `main` remota e no Worker `leovox-studios`.
- `npm run check:fast` e `npm run validate` passaram, com 68 testes unitários.
- O cenário da folha passou nos quatro perfis Chromium. A página inicial em modo dev exibiu a arte completa em desktop e mobile.
- A integração usa os checks do PR. O build de produção deve corresponder ao commit integrado na `main`.
