# Disparo do megafone com som de walkie-talkie

## Objetivo

Integrar a opção 3 aprovada e comparar uma ou duas batidas no clique real do Contato. Manter um único disparo por ativação do botão.

## Evidências

- `npm run agents:route` cobriu assets, movimento, frontend e acessibilidade. O recorte deriva de [Walkie talkie: Start, de Joseph Sardin](https://bigsoundbank.com/walkie-talkie-start-s0589.html), sob CC0 1.0.
- A comparação no Chromium desktop usou o mesmo botão, alternando apenas o arquivo de áudio. O recorte de uma batida tem 0,168 s e o de duas, 0,421 s. Ambos tocaram no clique. O segundo acento do recorte longo começa perto de 0,27 s, depois da janela de 0,14 s de lançamento das cinco figurinhas. Ficou o ataque único, que acompanha o gesto do clique.
- `src/scenes/Contato/useContato.ts` reinicia o recorte somente na ativação do botão, depois do filtro de arrasto. A chegada à cena mantém o gesto visual silencioso. A ativação por teclado usa o mesmo evento do botão.
- As duas amostras e os relatórios de browser estão na pasta de visualizações da conversa. O recorte publicado no build tem 2,6 kB.

## Validação e pendências

- Comparação de uma e duas batidas aprovada no Chromium desktop. A regressão de ativação está em `harness/browser/megafone-audio.spec.ts`.
- `npm run check:fast` e `npm run validate` passaram com 68 testes. O teste de browser passou em Chromium desktop, compacto, mobile e movimento reduzido, com clique, toque, Enter, repetição e chegada silenciosa. Publicação segue pendente.
