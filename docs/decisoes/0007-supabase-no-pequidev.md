# 0007 — Servidor: Supabase, no schema `vira_tempo` do projeto PequiDev

**Data:** 06/12/2026 · **Situação:** aceita (decisão do Gabriel: "vamos colocar para rodar agora mesmo")

## Contexto

O plano deixava a escolha do servidor para a fase 3, depois de pesquisa. Com a
leva 1 do protótipo pronta, o Gabriel quer o app rodando de verdade já, usando
o Supabase que ele tem: o projeto **PequiDev**, que já hospeda outros apps
(o blog/portfólio no `public` e o Gênesis no schema `genesis`).

## Decisão

- O Vira-Tempo ganha um **schema próprio, `vira_tempo`**, no projeto PequiDev,
  seguindo o padrão do `genesis` (nomes em português, RLS em tudo, migração
  comentada em `supabase/migrations/`).
- Tabelas espelham o plano (seção 7): `espacos`, `grupos`, `campos`,
  `periodos`, `metas`, `folgas`, `entradas`, `tarefas`, `eventos`.
  **Não há tabela de saldo** (0002).
- Todo dado aponta para um espaço (0004). Só `authenticated` tem acesso, e o
  RLS deixa cada pessoa ver e mexer só no seu espaço. `anon` não entra no schema.
- O espaço pessoal é criado pela função `vira_tempo.meu_espaco()` na primeira
  vez que a pessoa usa o app, e **não** por gatilho em `auth.users`, porque o
  projeto é compartilhado com outros apps.
- Preparado para o local-first (0001): ids `uuid` que o aparelho pode gerar,
  lápide (`excluida`) em vez de apagar, `atualizado_em` mantido por gatilho.
- Períodos nomeados não se sobrepõem: conferido por gatilho, para não instalar
  a extensão `btree_gist` num projeto compartilhado.
- Valores das entradas, configuração de campos, alvos e política de metas
  ficam em `jsonb`, no mesmo formato dos tipos do domínio (`src/modules/planilha/domain/tipos.ts`).

## Alternativas descartadas

- **Projeto Supabase novo só para o Vira-Tempo:** mais isolado, mas o Gabriel
  pediu o PequiDev; um projeto a mais custa e é mais um painel para cuidar.
- **Tabelas no `public`:** misturaria com o blog e a Lixeira.

## Consequências

- O local-first (0001) continua valendo: o app lê e grava no banco local e
  sincroniza com o Supabase. A sincronização por campo ainda precisa ser feita.
- Para o app falar com o schema pela API, `vira_tempo` precisa estar na lista
  de **Exposed schemas** (painel do Supabase → Project Settings → Data API).
- O projeto PequiDev tem login anônimo ligado: uma conta anônima também
  ganharia um espaço próprio, isolado dos outros.
- Login (fase 3) passa a ser necessário antes de usar dados reais.
