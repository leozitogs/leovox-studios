# Correções na cena Sobre

## Objetivo

Corrigir os estados da última cena renderizada na prévia desktop, conforme o contrato de Sobre em `docs/scene-contracts/sobre.contract.json`.

## Reprodução no Chromium desktop

- Um salto do topo direto para o fim da página deixava os três takes sem círculo e a tese sem sublinhado. No mesmo ponto, parte do varal seguia visível com o movimento parado.
- Ao perder a captura do ponteiro durante o arrasto, a prova ficava com a classe de arrasto até um novo evento de soltura.

## Correção e evidência local

- A atualização das anotações passou a acompanhar a posição da cena no scroll e nos recálculos de layout. O laço do varal permanece ativo enquanto a cena estiver visível.
- A perda da captura, o cancelamento do ponteiro e a perda de foco encerram o arrasto. A mesma rotina libera a captura no desmontar da cena.
- Repeti no localhost o salto até o limite de rolagem e a interrupção do arrasto. Os três círculos e o sublinhado foram resolvidos, a cena ficou ativa e a prova foi solta.

## Validação e escopo

- `npm run agents:route`, `npm run check:fast`, `npm run validate` e `git diff --check` executados. A validação passou com 41 testes unitários e build.
- `npx playwright test --project=chromium-desktop --project=chromium-reduced-motion harness/browser/sobre.spec.ts harness/browser/navegacao.spec.ts` passou com 13 testes. Os perfis ignoraram 11 cenários incompatíveis.
- As alterações foram verificadas na prévia local, com foco em desktop. A publicação ficou fora do escopo. Nenhuma correção desta rodada ficou pendente.
