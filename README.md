# Vira-Tempo

Uma agenda em que cada dia é uma planilha. Você escolhe o que acompanhar,
planeja quanto e quando, registra o que fez, e o que faltou volta na próxima vez.

- Plano: [docs/plano.md](docs/plano.md)
- Decisões: [docs/decisoes/](docs/decisoes/)
- Dúvidas em aberto: [docs/duvidas.md](docs/duvidas.md)
- Capturas de tela: [docs/telas/](docs/telas/)
- Prompts dos agentes: [docs/agentes/](docs/agentes/)

Situação: fase 1 completa (Hoje, Dia, fechar bloco, + Registrar, Tarefas,
Agenda com dia/4 dias/semana/mês, cronômetro e Virar a ampulheta) e fase 2 em
andamento (editar no lugar: grupos, colunas, opções, metas, períodos e folga),
com conta e dados de verdade no Supabase do PequiDev (schema `vira_tempo`,
decisões 0007 e 0008). Funciona sem internet: grava no aparelho e sobe depois.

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
está em `supabase/migrations/`.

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
src/modules/agenda      eventos; Agenda (em breve)
src/modules/hoje        tela Hoje (compõe planilha, tarefas e agenda)
src/modules/ajustes     tela Mais (tema, conta)
src/modules/conta       entrar e criar conta com e-mail e senha
src/shared/design-system  componentes shadcn/ui, animações e tokens
src/shared/infra        Supabase, cópia local e fila de envio
src/shared/lib          datas (fuso de São Paulo), durações, horários, números
```

Cada módulo tem `domain` (regras puras), `application` (interfaces de
repositório e casos de uso), `infrastructure` (adaptador de exemplo, em
memória) e `presentation` (telas).
