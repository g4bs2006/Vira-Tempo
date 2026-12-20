# 0018 — Tela de Finanças

**Data:** 20/12/2026 · **Situação:** aceita (pedida pelo Gabriel em 20/12/2026)

## Contexto

Com o grupo **Receitas** (0017) ao lado de **Gastos**, o Gabriel quis ver o
dinheiro num lugar só: o que entra, o que sai, o que está planejado e quanto
sobra, mês a mês. Pediu "bem completo", com gastos planejados, e com cuidado
extra no celular.

## Decisão

- **Uma tela nova, `/financas/:mes?`**, com ícone próprio na navegação
  principal (barra lateral e barra de baixo do celular).
- **Nada guardado** (0002): tudo é calculado das entradas dos grupos Gastos e
  Receitas, pela mesma regra do servidor MCP (grupo chamado "Gastos" ou, sem
  ele, o que tem número em R$; receitas é o grupo que começa com "Receita";
  valor, categoria e descrição achados pelo tipo do campo).
- **Planejado × feito:** entrada `planejada` é planejado; `realizada` é feito;
  `naofeita` fica de fora. Parcelas são lidas da descrição ("X - Parcela 2/4").
- **O que a tela mostra no mês escolhido:** receitas (recebidas e a receber),
  gastos (feitos e planejados), saldo até agora e saldo previsto; uma frase com
  quanto sobra ou falta; média por dia, maior gasto e comparação com o mês
  anterior; gastos por categoria (tocar filtra a lista); movimentos do mês (a
  vir, feitos, tudo; tocar abre o dia); parcelas em andamento.
- **Próximos meses:** 6 (celular) ou 12 meses a partir do mês atual, com
  receitas × gastos e o saldo acumulado. O acumulado não sabe o saldo da conta;
  a tela diz isso.
- **Registrar sem sair:** botões abrem a folha de Registrar já no grupo Gastos
  (registrar ou planejar) ou Receitas.
- O módulo `financas` só lê a planilha pela interface pública (0006).
