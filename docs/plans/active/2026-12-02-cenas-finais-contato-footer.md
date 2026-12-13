# Cenas finais · Contato e Footer

## Objetivo

Encerrar o portfólio com um convite claro para conversar com a Leovox e uma despedida com identidade própria. Primeira rodada de direção em desktop, a partir do final da cena Sobre que já roda no localhost.

## Ponto de partida

- O Sobre já fecha com os créditos e a frase “A próxima cena é a sua.”. Essa frase abre a passagem para Contato.
- O pipeline prevê que “Desenvolva seus sonhos.” vire o CTA, que o mascote volte e que o Footer termine com “Obrigado.”.
- O manual de marca registra `contato@leovox.com.br` como e-mail oficial. WhatsApp e Instagram aparecem no roteiro e precisam dos destinos definitivos para entrar na interface.
- A proposta de novembro para a Cena 8 foi reprovada. A composição abaixo é uma nova rodada de direção.

## Contato · A próxima cena é a sua

| Quadro | Composição | Movimento |
| --- | --- | --- |
| Passagem desde Sobre | Os créditos sobem no papel. Um filete verde começa sob “sua.” e segue até o limite da folha. | O scroll revela o filete e a borda do papel. O estado volta pelo mesmo caminho no reverso. |
| Convite | A base passa para carvão. À esquerda, “DESENVOLVA / SEUS SONHOS.” ocupa o campo. À direita, o mascote volta em um recorte P&B em meia-tinta, olhando para dentro da composição. | Título e recorte entram em planos diferentes. O convite fica legível antes de o mascote assentar. |
| Ação | “Conta o que você tá construindo.” abre caminho para um link verde com o nome do canal. O endereço de e-mail fica visível. | A área inteira do link recebe clique e foco. A ação aparece no quadro junto com o texto. |

### Conteúdo e navegação

- Proposta inicial de botão: **Escrever para a Leovox**. Abre `mailto:contato@leovox.com.br` com assunto “Vamos desenvolver um projeto?”. O endereço também fica disponível como texto selecionável.
- Se WhatsApp for o canal principal, o CTA abre o link oficial em um clique e o e-mail vira o caminho secundário. Instagram entra como rede, se houver destino aprovado.
- O botão Contato do header passa a navegar até a cena com o registro de destinos existente. O endereço `#contato` vira âncora válida para acesso direto.
- A primeira versão é de contato direto e pode ser prototipada com o e-mail do manual.

## Footer · Obrigado.

| Área | Composição | Movimento |
| --- | --- | --- |
| Faixa de serviço | Na mesma base escura do Contato, uma divisão fina abre a contracapa. Faixa compacta com e-mail, redes aprovadas e “Voltar ao início”. | Os links permanecem disponíveis durante a chegada e no fim da página. |
| Despedida | “OBRIGADO.” em off-white, de margem a margem. A borda inferior corta uma parte das letras como em cartaz impresso. Assinatura do estúdio e ano em escala menor. | O lettering sobe por máscara conforme o Footer entra em quadro. |
| Surpresa | O monograma no canto é um botão discreto. Ao ativar, o mascote espia pelo lado em uma pose diferente da cena de Contato. | O gesto acontece uma vez por ativação, em tempo real. Funciona com mouse e teclado. Em movimento reduzido, a pose aparece de forma estática. |

## Ordem de execução proposta

1. Montar três quadros de desktop para aprovar direção: passagem desde Sobre, Contato com o CTA e contracapa com o mascote revelado.
2. Construir Contato e Footer em fluxo, com os canais aprovados e a navegação real pelo header, pelos links e pelo botão de retorno.
3. Conectar as transições ao scroll. A posição da folha e das máscaras depende do progresso. A surpresa do mascote responde à ativação.
4. Verificar em Chromium desktop o scroll de ida e volta, salto pelo header, navegação por teclado, acesso por âncora, movimento reduzido e links externos. Repetir o salto direto ao fim para conservar os estados da cena Sobre quando ela deixar de ser a última.

## Decisões em aberto

- Canal principal: e-mail oficial ou WhatsApp com número aprovado.
- Direção do mascote: recorte P&B no convite e aparição lateral ao apertar o monograma, sujeitos à aprovação no protótipo.
- Tipografia: usar o lettering do Hero como referência visual. A fonte final para publicação depende da licença.

## Rodada de protótipo visual

Prévia desktop separada em `http://localhost:5173/.wrangler/cenas-finais/index.html`. O seletor alterna as três direções e os atalhos levam ao Contato ou ao Footer.

| Direção | Contato | Footer |
| --- | --- | --- |
| Contracapa | Carvão, retrato em papel inclinado e pixo sobre a fotografia | “OBRIGADO.” off-white em escala de cartaz, com textura escura |
| Cartaz de rua | Verde chapado, lettering inclinado e fotografia montada como lambe | Papel claro e despedida preta inclinada |
| Créditos finais | Off-white, enquadramento P&B reto e filete verde | Carvão, faixa de serviço linear e despedida em verde |

O mesmo e-mail e as mesmas ações aparecem nas três opções para permitir comparação visual. O monograma abre e fecha a aparição do mascote. É possível revisar as duas composições separadamente e aprovar uma combinação entre direções.

## Evidências e estado

- `npm run agents:route` executado com os diretórios de Contato e Footer.
- `npm run validate` passou com 41 testes e build.
- A rodada visual passou em `npm run check:fast`, `npm run validate` e no Chromium desktop. O navegador verificou os seis quadros, o seletor, os atalhos, o e-mail, o monograma por teclado, o link direto e movimento reduzido. O comparativo está em `.wrangler/cenas-finais-preview/comparativo.png` na raiz compartilhada.
- Fontes consultadas: `docs/PIPELINE.md`, `docs/BRIEFING-CENA-7-SOBRE.md`, proposta de novembro na branch de estudo, roteiro Sem Corte e Brand Manual v2.3.
- Plano aberto para escolher a direção de cada cena e aprovar os canais. A integração ao fluxo principal vem após essa aprovação.
