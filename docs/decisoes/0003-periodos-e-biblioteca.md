# 0003 — Biblioteca de campos e períodos

**Data:** 06/12/2026 · **Situação:** aceita

## Contexto

O Gabriel quer que cada período (férias, semestre) tenha as suas próprias
colunas, mas sem perder a comparação entre períodos.

## Decisão

- Os grupos e campos moram numa **biblioteca** do espaço, com identidade estável.
- Um **período** escolhe quais grupos e campos da biblioteca valem nele, e
  define as suas metas.
- Existe sempre um **período padrão** (decisão do Gabriel) que cobre os dias sem
  período nomeado. Períodos nomeados não se sobrepõem.
- Criar um período é duplicar o atual e ajustar.
- Tirar um campo de um período só o esconde; os dados ficam.

## Alternativas descartadas

- **Campos criados por período:** o "Tempo de estudo" de dezembro e o de janeiro
  seriam coisas diferentes, e os gráficos não comparariam os dois.
- **Um conjunto único de colunas para sempre:** não atende ao pedido.

## Consequências

- Gráficos entre períodos funcionam pela identidade do campo.
- O saldo zera ao trocar de período (0002); no padrão, que não tem fim, zera ao
  entrar ou sair de um período nomeado.
