# 0015 — Módulo Planilhas e importar a planilha que já existe

**Data:** 08/12/2026 · **Situação:** aceita (pedida pelo Gabriel em 08/12/2026)

## Contexto

O Dia mostra um dia por vez. Para ver um grupo inteiro (os estudos já
planejados da semana, os gastos do mês) era preciso abrir dia a dia. E quem já
tem uma planilha (plano de estudos no Excel ou Sheets) precisava redigitar tudo.

## Decisão

- **Módulo Planilhas** (`/planilhas/:grupoId`): um grupo como planilha, **uma
  linha por registro** (Data, estado, Horário, colunas do grupo), com intervalo
  **Semana, Mês, Período ou Tudo**. Edita no lugar: data, horário e células.
  Rodapé com o total do **feito** e do **planejado**. Na barra lateral do
  computador; no celular fica em Mais, com rolagem para o lado.
- **Importar**: colar as células do Excel/Sheets ou escolher o arquivo (.xlsx,
  .csv). O app sugere para onde vai cada coluna (Data, Horário, Início, Fim, uma
  coluna do grupo ou uma coluna nova com o tipo adivinhado); a pessoa ajusta.
  Opções de seleção que não existem (matérias, categorias) são criadas. As
  linhas entram como feito (antes de hoje) e planejado (de hoje em diante), ou
  tudo de um jeito. Desfazer apaga as linhas e as colunas criadas na hora.
  Linhas com data ilegível ficam de fora e aparecem na lista de problemas.
- Leitura de .xlsx com `read-excel-file`, carregada só quando se escolhe um
  arquivo .xlsx.
