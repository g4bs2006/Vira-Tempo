# 0014 — Meta de limite ("no máximo")

**Data:** 08/12/2026 · **Situação:** aceita (pedida pelo Gabriel em 08/12/2026) ·
**Estende:** 0002 (saldo calculado)

## Contexto

Toda meta era "pelo menos": estudar 4h, treinar 5x. Mas parte do que se quer
acompanhar é o contrário: vícios (fumar, tela, doce) e gastos. Nesses, o bom é
ficar **abaixo** de um número, às vezes zero.

## Decisão

- A meta ganha um **sentido**: `minimo` ("pelo menos", o padrão de sempre) ou
  `maximo` ("no máximo"). Coluna `metas.sentido`, padrão `minimo`; metas
  antigas não mudam.
- **Cumprir** um limite é `feito ≤ limite`. Limite zero vale ("nenhum cigarro").
- **Saldo invertido**, ainda calculado (0002): o saldo é o que sobrou do limite.
  - *Esquece*: cada vez começa do zero.
  - *Desconta depois* (dívida): o que passou sai do limite da próxima vez;
    ficar abaixo não vira crédito.
  - *Sobra acumula* (banco): o que passou sai, e o que sobrou soma na próxima
    vez — um orçamento semanal de gastos que rola a sobra.
  - O teto ("levar no máximo") limita quanto passa de uma vez para outra. O
    limite do dia nunca fica negativo.
- **Na tela:** o cartão mostra "X de no máximo Y"; passou fica em vermelho com
  ícone e "passou N do limite"; dentro mostra a sequência ("5 dias seguidos
  dentro", "12 dias limpos" quando o limite é zero, "3 semanas seguidas dentro").
- Limite **não entra no checklist** do dia nem na **cobertura do planejamento**:
  não é algo a fazer nem a encaixar na agenda.
- Gráficos: o subtítulo conta "dias dentro do limite".

## Consequências

- Gastos viram orçamento com uma meta "no máximo R$ X por semana" na coluna
  Valor (soma), de preferência com *Sobra acumula*.
- Orçamento **mensal** não existe ainda: a frequência continua dia ou semana.
  Fica para quando a meta ganhar "por mês".
