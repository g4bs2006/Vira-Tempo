# 0002 — Saldo de metas calculado a partir do histórico

**Data:** 06/12/2026 · **Situação:** aceita

## Contexto

O Gabriel quer que o que faltou de uma meta volte na próxima vez ("estudei 3h
de 4h, a próxima é 5h"), e que isso funcione para qualquer atividade, não só
estudo.

## Decisão

- A meta é genérica: `grupo + campo + filtro opcional + agregação (soma ou
  contagem) + alvo + quando vale + vigência + política de saldo`.
- O saldo **não é guardado**: é recalculado percorrendo as ocorrências da meta
  em ordem. `saldo = saldo anterior + (realizado − meta base)`, limitado pelos tetos.
- Políticas: sem saldo, só dívida, banco de horas.
- Limites: teto por ocorrência, dívida máxima, quando zera, folga.
- Padrão: só dívida, teto +2h, zera ao mudar de período (aprovado pelo Gabriel).
- O dia corrente só conta depois de terminar.

## Alternativas descartadas

- **Guardar o saldo:** corrigir um dia antigo deixaria os saldos seguintes
  errados, e dois aparelhos poderiam discordar (ver 0001).
- **Dívida sem limite:** três dias esquecidos virariam uma meta de 16h; o
  usuário desiste.

## Consequências

- Corrigir o passado corrige o saldo sozinho.
- O cálculo é uma função pura, testável sem navegador.
- Se ficar lento, dá para guardar o resultado em cache; o histórico continua
  sendo a fonte da verdade.
