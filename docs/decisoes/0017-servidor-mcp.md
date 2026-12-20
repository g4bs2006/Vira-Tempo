# 0017 — Servidor MCP para o Claude usar o app (começando pelos gastos)

**Data:** 19/12/2026 · **Situação:** aceita (pedida pelo Gabriel em 19/12/2026)

## Contexto

O Gabriel quer pedir ao Claude "anota R$ 32 de mercado" e "quanto gastei este
mês?" sem abrir o app. O Claude fala com outros sistemas por MCP; o Vira-Tempo
só tinha o Supabase (PostgREST) por trás do app.

## Decisão

- Um **servidor MCP remoto** em `api/mcp.ts`, função **Edge da Vercel** no mesmo
  deploy do app (`/api/mcp`). Sem dependência nova: o protocolo (JSON-RPC,
  Streamable HTTP sem estado) e as chamadas ao Supabase são feitos com `fetch`.
- **Gastos** (pedido primeiro): `ver_categorias`, `registrar_gasto`,
  `listar_gastos` e `resumo_do_mes`. O grupo, o campo de valor (número em R$),
  a categoria (seleção) e a descrição (texto, se houver) são achados pela
  estrutura do grupo, não por id fixo.
- **O app todo** (pedido em seguida, no mesmo dia): `ver_estrutura`;
  `listar_entradas`, `registrar_entrada`, `atualizar_entrada`,
  `excluir_entrada`; `listar_tarefas`, `criar_tarefa`, `concluir_tarefa`,
  `excluir_tarefa`; `listar_eventos`, `criar_evento`, `excluir_evento`;
  `listar_metas` (só leitura; o saldo continua calculado no app, 0002).
- **Receitas e planejamento** (20/12/2026, pedido do Gabriel): `criar_grupo`
  cria um grupo com colunas e o liga em todos os períodos, como uma receita
  "para sempre" do app. Com ele nasceu o grupo **Receitas** (Valor em R$,
  Categoria, Origem). `resumo_do_mes` passa a trazer o planejamento do mês
  (gastos feitos e planejados, receitas esperadas e recebidas, saldo até agora
  e previsto) e `listar_gastos` aceita `incluirPlanejados`.
  Valores vão por **nome de campo e de opção**, como na tela; duração aceita
  "1h30"; horário é HH:MM. Num grupo do tipo ficha, registrar junta na linha
  do dia.
- **Edições usam `vira_tempo.sincronizar`** (0010): só o que mudou, mesclado
  campo a campo, igual ao app.
- **Excluir é lápide** (`excluida = true`), como o Desfazer do app, e só com
  `confirmar: true`. Não há ferramenta de apagar de vez nem de limpar tudo.
- **Grava como o próprio usuário:** o servidor entra com e-mail e senha
  (`VIRA_TEMPO_EMAIL`, `VIRA_TEMPO_SENHA`) e usa o token da sessão, então o RLS
  vale. Nada de chave de serviço num projeto compartilhado (0007).
- **Endpoint fechado:** só responde a quem mandar `VIRA_TEMPO_MCP_TOKEN` (no
  `Authorization: Bearer` ou em `?chave=` na URL). Sem a variável, recusa tudo.
- O gasto entra como entrada **realizada**, com id gerado no servidor. O app
  recebe pelo tempo real (0010); o saldo continua calculado (0002).
- A reescrita de SPA do `vercel.json` deixa `/api/` de fora.

## Alternativas descartadas

- **Edge Function do Supabase:** precisaria de deploy à parte pela CLI; na
  Vercel o push na `main` já põe no ar.
- **SDK oficial do MCP:** mais uma dependência para quatro ferramentas.
- **Chave de serviço:** passaria por cima do RLS de todos os apps do PequiDev.

## Consequências

- Gastos com outra estrutura (sem número em R$, sem seleção) ainda funcionam
  em parte; quando os gastos ficarem mais robustos no app, as ferramentas
  acompanham.
- Períodos, folgas, modelos e a criação de grupos e campos continuam só no app.
