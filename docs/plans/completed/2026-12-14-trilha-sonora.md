# Trilha contínua e opções de megafone

## Objetivo

Substituir a repetição curta por uma trilha contínua do Hero ao Contato. Disfarçar a primeira volta do mascote com uma virada musical. Oferecer três disparos CC0 para escolha.

## Implementação

- A edição de [Skill Test](https://freemusicarchive.org/music/holiznacc0/after-dark/skill-test/) recepciona o loop visual de 5,042 s a cerca de 142,8 BPM. Três batidas fantasma de caixa e uma cauda invertida, tiradas da própria música, cruzam a primeira emenda. O instrumental segue até o fade final, com duração de 2 min e 20 s.
- Um player persistente no App começa sob demanda pelo botão Trilha. A música passa pelas cenas na mesma posição, permite pausa e retoma no mesmo ponto. O primeiro acionamento leva em conta a fase do vídeo, e o mascote se alinha à posição da faixa quando volta a tocar. O áudio fica optativo também em movimento reduzido.
- O MP3 é carregado sob demanda, tem cerca de 2,25 MB e mediu -15,1 LUFS integrados, com pico verdadeiro de -2,8 dBFS. A autoria e a licença estão no README do asset.
- As prévias do megafone usam [Larsen #1](https://bigsoundbank.com/megaphone-larsen-1-s3139.html), [Radio Interference #3](https://bigsoundbank.com/radio-interference-3-s2512.html) e [Walkie talkie: Start](https://bigsoundbank.com/walkie-talkie-start-s0589.html), gravações de Joseph Sardin dedicadas ao domínio público sob CC0. O som escolhido será integrado ao clique do megafone em outra alteração.

## Evidências e trabalho restante

- `npm run agents:route` cobriu frontend, direção de assets, marca, acessibilidade e desempenho. A implementação está no worktree `codex/trilha-sonora`, separado do checkout de deploy.
- FFmpeg decodificou a prévia com a virada e os três recortes, e confirmou continuidade de sinal na primeira emenda. A avaliação de timbre final cabe ao Product Owner pelas prévias.
- `npm run check:fast` e `npm run validate` executados. A verificação da trilha passou em Chromium desktop, compacto, mobile e movimento reduzido. Cobriu teclado, passagem do primeiro loop visual, chegada ao Contato, pausa e retomada. O primeiro ensaio com seek artificial ficou preso no buffer em três perfis. A repetição verificou a reprodução contínua sem seek. Os relatórios foram movidos para a pasta de visualizações para que o HTML gerado pelo Playwright ficasse fora da checagem de texto.
- Pendente a escolha do efeito de megafone e a publicação desta edição.
