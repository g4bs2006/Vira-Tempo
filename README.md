# Vira-Tempo

Uma agenda em que cada dia é uma planilha. Você escolhe o que acompanhar,
planeja quanto e quando, registra o que fez, e o que faltou volta na próxima vez.

- Plano: [docs/plano.md](docs/plano.md)
- Decisões: [docs/decisoes/](docs/decisoes/)
- Dúvidas em aberto: [docs/duvidas.md](docs/duvidas.md)
- Capturas de tela: [docs/telas/](docs/telas/)
- Prompts dos agentes: [docs/agentes/](docs/agentes/)

Situação:

- **Fase 1** — Hoje, Dia, fechar bloco, + Registrar, Tarefas, Agenda
  (dia/3 dias/semana/mês), cronômetro e Virar a ampulheta.
- **Fase 2** — editar no lugar: grupos, colunas, opções, metas, períodos,
  folga e o assistente "Acompanhar algo novo" (receitas).
- **Fase 3** — conta com e-mail e senha no Supabase do PequiDev (schema
  `vira_tempo`), cópia local em IndexedDB e sincronização por campo entre
  aparelhos (decisões 0007, 0008 e 0010). Entrar com Google fica para depois.
- **Fase 4** — planejamento: modelos de dia e de semana, arrastar blocos na
  agenda e aviso de meta não coberta.
- **Fase 5** — gráficos (planejado × feito e saldo por meta) e revisão da
  semana.
- **Fase 6** — lembretes por push: antes de cada bloco e para virar a
  ampulheta à noite (decisão 0011).

Funciona sem internet: grava no aparelho e sobe depois.

## Como rodar

Precisa de Node 22+.

```bash
npm install
npm run dev          # http://localhost:5173 — entra com e-mail e senha
VITE_DADOS=exemplo npm run dev   # sem login, com dados de exemplo em memória
```

O app já aponta para o Supabase do PequiDev (a chave publicável fica no
código; quem protege os dados é o RLS). Para outro projeto, defina
`VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` num `.env.local`. O banco
está em `supabase/migrations/` e a função que envia os lembretes em
`supabase/functions/lembretes/`.

| Script | O que faz |
|---|---|
| `npm run dev` | servidor de desenvolvimento |
| `npm run build` | checa tipos e gera `dist/` (PWA instalável) |
| `npm run preview` | serve o `dist/` |
| `npm run typecheck` | TypeScript estrito |
| `npm run lint` | ESLint (inclui as regras: sem controle nativo, fronteira entre módulos, sem `new Date('AAAA-MM-DD')`) |
| `npm test` | Vitest: saldo, resumos, datas, durações, tarefas |
| `npm run e2e` | Playwright: a jornada do dia no computador e no celular |
| `npm run telas` | refaz as capturas em `docs/telas/` |

Na primeira vez com Playwright, se não houver navegador: `npx playwright install chromium`.

## Organização

Monolito modular: um módulo só importa outro pelo `index.ts` dele.

```
src/app                 rotas, provedores e composição (o único lugar que sabe que os dados são de exemplo)
src/modules/planilha    grupos, campos, períodos, entradas, metas, saldo; telas Dia e + Registrar
src/modules/tarefas     tarefas e subitens; tela Tarefas
src/modules/agenda      eventos; Agenda, modelos e arrastar blocos
src/modules/hoje        tela Hoje (compõe planilha, tarefas e agenda)
src/modules/ajustes     tela Mais (tema, lembretes, conta)
src/modules/graficos    gráficos das metas e revisão da semana
src/modules/lembretes   preferências de lembrete e Web Push
src/modules/boas-vindas primeira vez: escolher o que acompanhar
src/modules/conta       entrar e criar conta com e-mail e senha
src/shared/design-system  componentes shadcn/ui, animações e tokens
src/shared/infra        Supabase, cópia local e fila de envio
src/shared/lib          datas (fuso de São Paulo), durações, horários, números
```

Cada módulo tem `domain` (regras puras), `application` (interfaces de
repositório e casos de uso), `infrastructure` (adaptador de exemplo, em
memória) e `presentation` (telas).

## Gastos pelo Claude (servidor MCP)

`api/mcp.ts` é um servidor MCP remoto (decisão 0017) que deixa o Claude ler e
mexer no app: planilhas, gastos, tarefas, agenda e metas. Vai ao ar junto com o app, em
`https://<seu-domínio>/api/mcp`.

**Variáveis de ambiente na Vercel** (Project → Settings → Environment Variables,
ambiente Production; depois, um novo deploy):

| Variável | O que é |
| --- | --- |
| `VIRA_TEMPO_MCP_TOKEN` | segredo do endpoint, com 24 caracteres ou mais (`openssl rand -hex 32`) |
| `VIRA_TEMPO_EMAIL` | e-mail da sua conta no Vira-Tempo |
| `VIRA_TEMPO_SENHA` | senha dessa conta |
| `VIRA_TEMPO_GRUPO_GASTOS` | opcional: nome do grupo, padrão `Gastos` |
| `VIRA_TEMPO_GRUPO_RECEITAS` | opcional: nome do grupo de receitas, padrão `Receitas` |
| `VIRA_TEMPO_ESPACO_ID` | opcional: outro espaço que não o pessoal |

URL e chave publicável do Supabase vêm de `SUPABASE_URL` /
`SUPABASE_PUBLISHABLE_KEY` (ou das `VITE_*`), com o PequiDev como padrão.

**Conectar no Claude:** Configurações → Conectores → Adicionar conector
personalizado, com a URL `https://<seu-domínio>/api/mcp?chave=<VIRA_TEMPO_MCP_TOKEN>`.
Quem aceitar cabeçalho pode mandar `Authorization: Bearer <token>` no lugar.

Ferramentas:

- Gastos: `ver_categorias`, `registrar_gasto`, `listar_gastos`, `resumo_do_mes`
- Planilhas: `ver_estrutura`, `criar_grupo`, `listar_entradas`, `registrar_entrada`,
  `atualizar_entrada`, `excluir_entrada`
- Tarefas: `listar_tarefas`, `criar_tarefa`, `concluir_tarefa`, `excluir_tarefa`
- Agenda: `listar_eventos`, `criar_evento`, `excluir_evento`
- Metas: `listar_metas` (só leitura)

As exclusões marcam o item como excluído (como o Desfazer do app) e pedem
`confirmar: true`.
