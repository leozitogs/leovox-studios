# Leovox Studios · Pipeline de Produção

> Desenvolva seus sonhos. Isso é Leovox.

Este é o roteiro do portfólio. O site é tratado como um filme em
plano-sequência: a home é uma tomada contínua, cada seção é uma cena
com mecânica própria, e nenhuma transição parece reload. Este documento
é vivo: cada briefing fechado atualiza a cena correspondente.

## Estado da produção

| # | Cena | Papel em uma linha | Status |
| --- | --- | --- | --- |
| 1 | Hero · A primeira tomada | Abre já em movimento, sem loading | Entregue |
| 2 | Manifesto · A recusa em 4 atos | O coração verbal, a luz se apagando | Entregue |
| A | Abertura · LVX vira LEOVOX | Loader com progresso real e folha de entrada | Em revisão |
| 3 | Pilares · A tira | Os trabalhos das 3 frentes numa tira só | Em produção (v4, placeholders) |
| 4 | Selected Projects · O trailer | Absorvida pela tira dos Pilares (v4) | Fundida na cena 3 |
| 5 | Case Index · O acervo | Lista completa com filtros | Em revisão (ver nota) |
| 6 | Case Study · O close-up | Página dedicada de cada projeto | Roteirizada |
| 7 | Sobre · O making-of | A história como prova viva da tese | Construída com placeholders |
| 8 | Contato | As provas caem do varal e o papel fica verde aos poucos até o cartaz | Entregue |
| 9 | 404 · Fora do roteiro | Erro tratado como cena | Roteirizada |
| + | Footer · Obrigado. | A faixa preta da mesma tela | Entregue |

## Cena 1 · Hero · A primeira tomada · ENTREGUE

O site não abre com loading, abre com uma cena já em movimento. Prédio
brutalista P&B com papel amassado e muro limpo, e o
mascote vivo em vídeo com alpha, rodando em loop. A headline DESENVOLVA
SEUS SONHOS vive como fantasma no céu, com varredura de luz ocasional e
revelação que segue o cursor.

No repouso, uma faixa irregular de verde chapado contorna o topo dos
prédios; a foto segue em preto e branco. O contorno some do meio pras
pontas enquanto a frase cai.

No scroll, a frase cai em duas partes. Quando assenta, a mão escreve o
pixo verde por cima de DESENVOLVA, e a última
palavra passa a trocar no lugar (SONHOS., PROJETOS., PLANOS.), com a
varredura de glifos, sempre em branco e na Extenda. Os prédios da frente
passam por cima da frase e do pixo, que ficam pintados no muro. A assinatura
some pelo mesmo traço na volta. No último ato, a cena recua como um recorte
de foto com margem amassada e irregular. Duas fitas verdes enrugadas
assentam em bordas opostas, prendendo a foto ao papel off-white. O header
nasce de uma bola com a isologo que desce e se
expande em nav pill, com barra de progresso interna e comportamento
inteligente por direção de scroll.

Atualização de 2026-12-14: a pill escondida só volta pelo cursor quando ele
descansa uns 280 ms na faixa dela no alto da tela, e não mais com qualquer
ida do cursor ao topo. A folga da foto no último ato deixou de animar
(`--photo-edge` fixo e a folga feita com `scale`), o que tirou cerca de 2 s
de rasterização da GPU na passagem. O globo do canto virou a porta pros
projetos: "portfólio" à mão, em arco acompanhando o topo do globo, e o
clique leva ao primeiro trabalho dos Pilares.

O que essa cena estabeleceu pro resto do filme: vídeo com alpha via
chroma key no ffmpeg (VP8, regras no README de public/animation),
opacidades como função pura do progresso de scroll, entradas de cena em
CSS puro, e QA de animação com reprodução em browser antes de qualquer
correção.

## Cena 2 · Manifesto · A recusa em 4 atos · ENTREGUE

O coração verbal do site. Depois do impacto visual do hero, a Leovox
fala. Estrutura fixa de 4 atos, tipografia protagonista, e a
mecânica-assinatura da inversão de luz, agora partindo de onde o hero
parou: o manifesto começa no palco off-white e escurece ato a ato. A
transição entre atos é a lâmina de verde chapado cruzando a tela.

Direção visual travada em briefing: continuação direta do palco do
hero; fundo minimamente interativo (linhas finas que reagem ao cursor);
mistura criativa de fontes dentro da mesma frase (peso Anton com
acentos em Lost in South, kickers em Bebas, anotações em Schoolbell);
estética streetwear com sensibilidade de composição Y2K (sem as
texturas Y2K banidas); microinterações em tudo que o olho toca.
Referências de régua: landonorris.com (cadeia de textos simples muito
bem feita, fundo vivo discreto, assinatura sobre o conteúdo) e
niccolomiranda.com (capítulos com mudança de clima).

Texto canônico (zero paráfrase, revisado em briefing):

> Ato 1 · Recusa
> A LEOVOX NASCEU DE UMA RECUSA.
> stack: A recusa de se encaixar. / A recusa de escolher entre criativo
> ou técnico. / A recusa de achar que marca boa é só logo bonito.

> Ato 2 · Diagnóstico
> O MERCADO ERROU FEIO.

> Ato 3 · Solução (DIVISÃO circulada, amplificar em destaque)
> A LEOVOX É O QUE ACONTECE QUANDO VOCÊ IGNORA ESSA DIVISÃO.
> EM VEZ DE SE ADEQUAR, A GENTE DECIDIU AMPLIFICAR.

> Ato 4 · Assinatura (peso máximo)
> AQUI SE FAZ COM INTENÇÃO, COM TÉCNICA E COM AUTENTICIDADE.
> DESENVOLVA SEUS SONHOS. / ISSO É LEOVOX.

A atribuição de luz por ato sai do protótipo aprovado, não do roteiro
antigo. Mecânica de scroll e participação do mascote idem.

Atualização de 2026-08-15: o fio verde que costurava a página (a
serpentina de 2026-07-27) saiu de cena por direção do PO, junto com a
matemática dele. A página segue como caderno longo de scroll natural,
com as entradas por ato intactas.

Atualização de 2026-12-13: a página virou caderno de verdade, com a
estética de muro pichado de uma referência do PO trazida pra paleta da
Leovox (o azul vira o verde da marca, o preto vira a segunda lata). A
folha é uma só com o palco do Hero: a foto do fim do Hero fica colada
numa folha pautada (a pauta comum mora em src/components/Pauta) e a
mesma pauta, o mesmo papel e o mesmo grão continuam no Manifesto sem
emenda; a textura do topo do Manifesto é a do palco espelhada, então a
linha de baixo de um é a de cima do outro. A pauta é tinta preta de
opacidade baixa, sem margem nem espiral (pedido do PO), e cede ao
cursor. O texto sai do centro e se alinha à esquerda, com um cabeçalho
de página por ato (ATO 01 · RECUSA), e cada linha de título nasce de uma
máscara, direto na pauta, com respiro entre as linhas. "recusa." e
"feio." ficam em Lost in South verde, carimbados, com um contorno de
tinta preta de borda irregular por trás (a mesma palavra deslocada por
um filtro, como tinta que vazou da tela), sem spray por cima. "recusa."
sobe um pouco sobre a linha de cima; "feio." fica na caixa de ERROU, na
mesma altura de versal e na mesma linha de base (1,3em, medido no
canvas). O pixo como letra das palavras foi testado e descartado pelo
PO. O Ato 3 fecha com o 081 de Recife em retícula, mais baixo e torto,
ao lado da tese: o número escrito a mão em Schoolbell reconstruído só com
pontos verdes de serigrafia numa grade hexagonal (canvas,
Reticula081.tsx), mais cheio embaixo, com "Recife, PE" anotado a mão
por baixo; na entrada do ato um carimbo varre a grade e cada
ponto estoura no lugar, e com o ato em cena os pontos perto do cursor
incham até fechar em chapado. O spray em pixo (verde, depois pixo reto e
tipografia de cartaz) foi testado e reprovado pelo PO, e o motor de
spray saiu do projeto. Ao lado do wordmark, um bilhete a lápis (ei,
psiu! / encosta nas letras aí) se escreve e a seta faz uma volta até
DESENVOLVA; no respiro embaixo dele, ao lado de SONHOS., o selo ISSO É
LEOVOX. em Lost in South, virado, com LEOVOX. em verde. A assinatura
pichada saiu do Manifesto (pedido do PO). Os chips viraram marca-texto. Stickers
sem fita: claquete ao lado da frase do Ato 1, La Ursa e um estouro
pequeno nas recusas, rec e a exclamação do tamanho da frase no Ato 2;
o Ato 3 fica sem sticker. O respiro à direita do título do Ato 1 ganhou
o hang loose e a paz (2026-12-14). Rolando rápido, o ato que entra pula a
coreografia lenta e aparece em 0,3 s, pra não passar em branco.
Reduced motion mostra a folha, o 081 impresso (sem lente) e o selo.

## Cena 3 · Pilares · As 3 frentes · EM PRODUÇÃO

Prova que a Leovox entrega o ecossistema inteiro, não serviços soltos.
Headline de apoio: "Um ecossistema. Três frentes integradas."

Nota de produção sobre a dúvida de texto: portfólio não é leitura, é
demonstração. A regra desta cena vai ser o teste dos 5 segundos: cada
frente precisa se provar com uma palavra-âncora e uma evidência visual,
não com parágrafo. A headline carrega o argumento inteiro; o resto é
mostrar. Texto de apoio: no máximo uma linha por frente, e se a
evidência visual for boa o suficiente, nem isso. O briefing da cena
decide o formato (painéis, cartões ou faixas), mas o princípio está
travado: explicação perde pra prova.

Atualização de produção (2026-08-15): a cena entrou em build. A
abertura é o cartaz PILARES DA LEOVOX aprovado pelo PO (palco #222222
com papel amassado, grafismos half-style sangrando pela esquerda,
lockup tipográfico e o personagem de contorno verde). Na chegada, a
luz cai do off-white em que o manifesto termina pro #222222 da tira,
scrubada pelo scroll; depois do cartaz o scroll vira travessia
horizontal por gatilho pelos 3 quadros das frentes, com navegação por
capítulos 01 a 03 (mecânica do briefing v3, "Três quadros, um
traço"). Os quadros apresentam previews editoriais de trabalhos reais,
um por pilar, com slots nomeados para key visual, aplicações, formatos
de conteúdo, vídeo e interfaces. Enquanto os materiais não chegam,
cada slot declara o asset solicitado e preserva a composição sem
fingir um case publicado. A headline
"Um ecossistema. Três frentes integradas." vive por ora como carimbo
persistente durante os quadros; o posicionamento monumental dela é
decisão pendente do PO.

Atualizacao de transicao (2026-09-14): Manifesto e Pilares compartilham
um fundo sticky de papel. A textura aparece no fechamento do ato 4,
a luz cai com o scroll. O personagem entra de baixo e da direita com
ajuste de escala e rotacao; o titulo desliza da esquerda e os grafismos
chegam pelas bordas em ritmos distintos. Os percursos sao reversiveis
e terminam no cartaz aprovado, sem fade dos elementos. O menu desaparece gradualmente e volta nos quadros. A
abertura nao assenta o scroll automaticamente; a travessia dos tres
quadros mantem sua mecanica. Reduced-motion preserva a leitura estatica.

Atualização de escopo (2026-09-14): a cena passa a apresentar somente
Identidade & Design, Presença Digital e
Tecnologia & Automação. Produção de conteúdo e edição de vídeo entram
como entregas complementares de Presença Digital, com menção breve e
sem criar uma quarta frente.

Atualização de 2026-11-12 (briefing v4, "A tira"): a seção horizontal foi
refeita do zero. Depois do cartaz, o scroll vira câmera sobre uma tira de
trabalhos: capa de cada frente em folha rasgada, os trabalhos dela em
cartões colados com fita e o fecho UM ECOSSISTEMA. em verde chapado. A
câmera é scrubada; parou, a gravidade assenta no painel mais próximo
(substitui a travessia por gatilho). Cada painel deriva parallax,
revelação e inclinação da própria distância ao centro, e um trilho fixo
mostra capítulo e trabalho. Por ora os trabalhos são placeholders
declarados; laptop primeiro, responsividade depois. Plano e evidências em
`docs/plans/completed/2026-11-12-pilares-tira.md`.

## Cena 4 · Selected Projects · O trailer · FUNDIDA NA CENA 3

Atualização de 2026-11-12: a tira dos Pilares já mostra os trabalhos por
frente, então esta cena deixou de existir como seção própria. Cada painel
da tira vira a porta do seu case study (Cena 6) quando os trabalhos reais
chegarem. O texto abaixo fica como registro do roteiro original.

Recorte curado de 3 a 4 trabalhos no fluxo da home. Cada projeto entra
como uma tomada: thumb grande, título seco, frente a que pertence, e
movimento no hover (preview em vídeo ou sequência). A função da cena é
seduzir, não catalogar. Cada item é a porta de entrada do seu case
study: a miniatura vira a própria transição de página (FLIP), mantendo
o plano-sequência mesmo na troca de rota.

## Cena 5 · Case Index · O acervo · EM REVISÃO

Roteiro original: lista completa e navegável com filtros pelas 3
frentes. Risco identificado em produção: peso, navegação confusa e
utilidade questionável; ninguém contrata depois de auditar o histórico
completo de alguém, contrata depois de ver 3 trabalhos fortes e uma
história bem contada.

Posição atual da direção: a cena sai da home. O acervo completo
sobrevive como página de arquivo discreta (texto leve, sem mídia
pesada), linkada no footer e no fim do Selected Projects pra quem
realmente quiser cavar. O fluxo principal vira: trailer (cena 4) leva
direto pro close-up (cena 6). Decisão final no briefing da cena 4.

## Cena 6 · Case Study · O close-up · ROTEIRIZADA

Continuação direta do Selected Projects: a entrada é a miniatura
expandindo em página, sem corte. Estrutura de cada case: contexto em
duas frases, processo em poucas imagens fortes, e a faixa de resultado
em destaque (número, impacto, prova). No fim, a ponte pro próximo case
mantém o usuário dentro do filme em vez de devolvê-lo ao limbo.

## Cena 7 · Sobre · O making-of · CONSTRUÍDA COM PLACEHOLDERS

Atualização de 2026-11-13: construída a partir da curadoria aprovada
(docs/CURADORIA-CENA-7-SOBRE.md). A folha off-white sobe por cima do
fecho verde dos Pilares, que fica parado atrás, com os cantos de cima
arredondados e duas fitas cruzadas na borda (o negativo e a fita do
set) correndo com a rolagem. Dentro: a folha de contato com três tiras
que se revelam do papel ao halftone e a mão que circula o take; a tese
com o sublinhado verde; o elenco como provas no varal, com a física da
folha solta, que no fim despencam do varal e passam a vez ao contato.

Atualização de 2026-12-13: o retrato do fundador virou uma TV de tubo 3D
no canvas persistente, na mesma tinta do megafone (creme com retícula e
contorno preto), com stickers da Leovox, oito deles novos. Na tela, a foto
do fundador em retícula preta sobre branco; o toque solta uma onda de
dentro do vidro que deixa a foto em cor, e o toque seguinte a devolve. Desde
2026-12-14 o cursor sobre o vidro abre uma lente que mostra o outro estado
por baixo, como convite pro toque, e o cursor vira mão de clique na tela e
de agarrar no gabinete; a legenda embaixo da TV saiu. A tese virou cartaz, com o kicker "Fundador da Leovox" na letra dos atos do Manifesto: a frase maior, as provas anotadas à
mão em Schoolbell, fora de ordem, e a TV grande com a sombra impressa em
retícula.
O varal tem o elenco: Eduardo Vinícius (com foto), Kauan e Cauã (silhueta
em retícula até as fotos chegarem). No varal, cada um é a miniatura do seu
porta-card, em preto e branco, pendurada no fio pela sua corda (sem
pregador); a cor só aparece no card aberto. No canto do varal, à mão:
"clica num card, ele vira. ninguém morde". Cada prova clicada abre o porta-card de acrílico em
3D (Sobre/card3d): chapa com espessura e furo, arte impressa nas duas faces
(pintada em canvas com as fontes da marca), reflexo de luz de borda dura
que corre com o giro e a cordinha simulada em Verlet, que não estica, passa
pelo furo e colide com a chapa. O verso é a ficha técnica com retícula,
fechada pela faixa Leovox Studios; o card não leva número nem selo. Cada um tem o seu recorte
(chanfrado, redondo, ingresso), a sua chapa (preta, verde, papel) e a sua
corda (bolinhas, cordão, trançado). As fichas estão declaradas em produção.
Atualização de 2026-12-14 (fechamento do Sobre): o texto da abertura diz
o que aconteceu, em ordem (2020 freelancer, 2023 o código, 2025 o estúdio),
e aponta a folha. A folha de contato foi redesenhada como folha de verdade:
em cada linha o ano numa coluna e a tira de negativo com a impressão da
borda (Leovox 400 e o ano) em cima, as perfurações e os números dos quadros
embaixo. Acima de cada tira fica o espaço da mão, então a anotação não bate
no cabeçalho nem na tira de cima: Schoolbell preto (verde sobre o papel não
tem contraste de texto) com a seta verde. O círculo verde fica por cima dos
quadros vizinhos.

A folha de contato recebeu seis artes revisadas em public/works/folha. O
banner do Saikai mantém a proporção original de 12:5 e as cores. As demais
artes usam quadros quadrados e aparecem em cor no take circulado ou ao
passar o cursor. Os três fotogramas provisórios continuam declarados. A
folha fica levemente inclinada, com sombra e uma retícula em duas quinas.

Letra escaneada e o resto do elenco ainda são placeholders declarados. O texto
abaixo fica como registro do roteiro original.


A história do fundador como prova viva da tese: não precisou se
encaixar pra ter espaço. Foto P&B com halftone, anotações à mão
(Schoolbell) como voz humana.

Atualização de elenco: a cena passa a incluir as duas pessoas que fazem
parte ativa da Leovox. A hierarquia narrativa se mantém: a história do
fundador carrega a tese, e a equipe entra como prova de que a Leovox é
um estúdio de verdade, não um one-man show. Formato provável: making-of
do fundador + cards de elenco com função e assinatura à mão. Nomes,
fotos e funções entram no briefing da cena.

## Cena 8 · Contato · ENTREGUE

Atualização de 2026-12-12: Contato e Footer dividem uma tela só, a partir
de uma arte de referência enviada pelo PO. No fim do Sobre,
as provas caem do varal com a folha parada; depois a página volta a
rolar por um vão de board liso, o papel fica verde aos poucos, na medida
do scroll, e o convite, o megafone e a faixa sobem com a rolagem. Na
chegada ao quadro final o megafone grita e solta as figurinhas. Textos diretos ("Fale com a Leovox.", "Iniciar um
projeto"), sem selo nem número de cena na tela. O megafone é um objeto 3D
(modelado no Blender por script, em `scripts/blender/megafone.py`) com
sombra em halftone e contorno de tinta: mira o cursor, gira na mão e
grita no clique e na chegada, com os stickers da marca. O grito soa como uma
batida de 808 de trap afinada no grave da trilha. O botão "Iniciar um
projeto" é a placa do grito (direção D, escolhida pelo PO entre seis): um
balão de fala torto e chanfrado, preto com traço de papel, sombra dura
deslocada, rabo em ponta e a seta verde chapada saindo pela borda. No hover
a placa sobe da folha (a sombra cresce) e três riscos de som saem do canto,
sem girar o texto; no clique ela bate na folha, repica e assenta. Sem canto arredondado: fora da pill, do 3D e do mascote, a Leovox
é brutalista. Os raios do grito saem na direção em que a boca
do megafone aponta e recolhem pra dentro dela quando ele vira de lado. O convite e o botão Contato
da navbar abrem o WhatsApp. O texto abaixo fica como
registro do roteiro original.


O clímax comercial. "Desenvolva seus sonhos" deixa de ser headline e
vira CTA: o botão que o filme inteiro construiu. Fecha o círculo com o
hero (o mascote reaparece, a composição ecoa a primeira tomada).
Fricção mínima: contato direto em um clique, formulário só se provar
que merece existir.

## Cena 9 · 404 · Fora do roteiro · ROTEIRIZADA

Erro tratado como cena, não como página quebrada. O mascote perdido
fora do set, uma linha de humor na voz da marca, e um caminho único e
óbvio de volta pra primeira tomada.

## Footer · Obrigado. · ENTREGUE

Atualização de 2026-12-12: o Footer é a faixa preta na base do Contato,
com a marca, o e-mail, a cidade, os direitos reservados e a volta ao
topo. O texto abaixo fica como registro do roteiro original.

Atualização de 2026-12-14: o e-mail é studiosleovox@gmail.com e abre o
Gmail já na tela de escrever, com a Leovox no destinatário (nova aba). O
megafone e o braço passam por cima da faixa: com ele em cena, o canvas 3D
fica acima de tudo do Contato e não recebe clique. A volta ao topo virou
uma placa brutalista: chapa verde de canto cortado, Anton preto, seta
chapada e sombra dura de papel; sobe no hover, encosta na sombra no clique
e fica parada com movimento reduzido. Com o PO, o Footer fica concluído.


Despedida monumental: a palavra Obrigado. em escala de cena, e o
mascote como recompensa escondida pra quem chegou até o fim. O easter
egg é o aperto de mão da marca com quem assistiu o filme inteiro.

## Como cada cena é produzida

O processo que o hero estabeleceu e que vale pra todas as cenas:

1. **Briefing**: protótipo visual + intenção de movimento, aprovados
   antes de qualquer código.
2. **Build estático**: a cena parada, com layout e assets reais.
3. **Movimento**: scroll, microinterações e transições, com a regra de
   ouro: o que é movimento de câmera é scrubado pelo scroll; o que é
   gesto de elemento roda em tempo real disparado por gatilho.
4. **QA de cena**: ida e volta de scroll em todos os ritmos, cliques em
   tudo, reduced-motion, e reprodução em browser pra qualquer bug de
   animação antes de corrigir.
5. **PR**: um por cena, com checklist de marca e CI verde.

**Leovox Studios · Pipeline de Produção · v1.0 · Junho 2026**
