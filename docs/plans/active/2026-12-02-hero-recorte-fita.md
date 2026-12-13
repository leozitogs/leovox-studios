# Hero com assinatura no disparo e foto colada

## Objetivo

Manter o muro limpo nos frames iniciais e revelar a assinatura à mão depois que DESENVOLVA assentar. Transformar o fechamento do Hero em recorte fotográfico preso ao papel por uma fita que assenta com o scroll.

## Escopo e critérios

- Prévia local a partir da main publicada, na branch `cena/hero-recorte-fita`.
- Verificar o contrato visual e de movimento do Hero no Playwright e a chegada do índice do Manifesto.
- A assinatura e a fita voltam ao estado inicial no scroll reverso. Movimento reduzido mostra a montagem completa sem pin.
- O Product Owner revisa o tratamento visual no localhost.

## Evidências

- `npm run agents:route` avaliou o ajuste de scroll, composição, marca e acessibilidade.
- `npm run check:fast` e `npm run validate` passaram, com 41 testes unitários e build.
- A validação Chromium final foi focada em desktop e movimento reduzido. Cinco testes passaram e cinco foram ignorados pelos próprios perfis. Foram cobertos a escrita e a volta do pixo, o assentamento e a remoção da fita, a troca da palavra, o índice do Manifesto e o estado sem pin.
- A rolagem com roda do mouse em desktop confirmou muro limpo no topo, assinatura completa durante o disparo, foto colada no fechamento e retorno ao estado inicial.
- Prévia em `http://localhost:5173/` e capturas desktop locais em `.wrangler/hero-preview-fita-verde/`.

## Refinamento do acabamento

- A fita passou a usar o verde da marca, com pontas rasgadas, dobras e textura de papel. A margem da foto recebeu um recorte irregular por dentro e por fora e usa a textura amassada já presente no Hero.
- A escala final passou de 88% para 81% para mostrar mais papel ao redor. O giro de 1,1 grau e a duração da animação foram preservados.
- `npm run check:fast`, `npm run validate` e a repetição visual com roda do mouse passaram após o refinamento.
- `npx playwright test` nos perfis Chromium desktop e movimento reduzido repetiu com sucesso os cinco testes direcionados. Cinco casos foram pulados pelos filtros dos próprios perfis.

## Segunda fita e barras do Manifesto

- A segunda fita prende a borda inferior à direita, com recorte e giro próprios. As duas fitas assentam em sequência e se soltam ao voltar.
- As quatro pílulas laterais viraram barras horizontais com dois segmentos por ato. O verde acompanha a posição da leitura e o destaque continua no ato corrente. Os quatro botões continuam navegáveis.
- `npm run agents:route` cobriu as duas cenas. `npm run check:fast` e `npm run validate` passaram. Cinco testes Chromium direcionados passaram nos perfis desktop e movimento reduzido, incluindo clique real e reversão do preenchimento.
- As capturas desktop da rodada ficam em `.wrangler/hero-preview-duas-fitas/`.

## Retângulos verticais do Manifesto

- O índice voltou à pilha vertical. Cada ato tem um retângulo único e o marcador ativo se alonga como as cápsulas anteriores, preenchendo em verde de cima para baixo.
- A leitura e a navegação continuam usando o progresso de cada ato e a mesma posição de referência na janela.
- `npm run check:fast`, `npm run validate` e o teste de expansão, preenchimento reversível e clique no Chromium desktop passaram. A captura da rodada fica em `.wrangler/hero-preview-progresso-vertical/manifesto.png`.

## Alinhamento com a régua de Projetos

- Como em Projetos, o marcador atual passa de 4 para 10 pixels de espessura em 350 ms. Os retângulos do Manifesto têm altura fixa e são preenchidos de cima para baixo.
- O verde é calculado pelo centro da janela, fica completo nos atos percorridos e volta a recuar quando a leitura retorna.
- `npm run check:fast`, `npm run validate` e o teste do índice no Chromium desktop passaram. A captura da rodada está em `.wrangler/hero-preview-regua-projetos/manifesto.png`.

## Riscos e trabalho restante

- O grau de desgaste do papel e a distância final da foto seguem em revisão visual.
- Em 02/12, o Product Owner direcionou a rodada para desktop. Validação de mobile, ajustes responsivos e publicação ficam fora desta rodada.
- O plano permanece ativo até a revisão visual do Product Owner.
