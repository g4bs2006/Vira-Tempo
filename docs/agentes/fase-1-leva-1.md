# Prompt do agente — Fase 1, leva 1: protótipo visual

> Prompt entregue a um agente em outra sessão, em 06/12/2026. Fica salvo aqui
> para dar para refazer, revisar ou continuar.

---

## Objetivo

Construir a **primeira leva do protótipo visual** do Vira-Tempo: o app
navegável, com **dados de exemplo**, bonito e **rico em animação**, no celular
e no computador, nos temas claro e escuro.

Não há banco, Supabase nem login nesta fase. O objetivo é o Gabriel **ver o app
funcionando** e pedir correções visuais antes de qualquer uso real.

## Antes de começar

Leia, nesta ordem:

1. `CLAUDE.md`: as regras do repositório.
2. `docs/plano.md` inteiro, com atenção às seções 3 (princípios), 4 (jornadas),
   5 (telas), 6 (receitas), 7 (modelo), 8 (tipos de campo) e 10 (regras).
3. `docs/decisoes/`, principalmente a **0006** (shadcn, animação, protótipo só visual).

## Como decidir

- **Experiência primeiro.** Toda tela atende uma jornada da seção 4 do plano.
- **Você não decide experiência sozinho.** Se o plano não responde uma dúvida
  de fluxo ou de tela, escolha a opção mais simples, siga em frente e registre
  a dúvida em `docs/duvidas.md` (o que, onde, o que você escolheu e por quê).
  O Gabriel responde depois.
- Não mude nada em `docs/plano.md` nem em `docs/decisoes/`. Se achar que algo
  lá está errado, registre em `docs/duvidas.md`.

## Escopo desta leva

### 1. Base do projeto

- Vite + React + TypeScript estrito + Tailwind + shadcn/ui + Motion + date-fns
  (pt-BR) + lucide + sonner + Vitest + Playwright.
- PWA instalável: manifest com nome "Vira-Tempo", cor de tema e **ícone
  provisório de ampulheta** (traço simples, uma cor, com versão maskable).
- ESLint e Prettier. Scripts: `dev`, `build`, `typecheck`, `lint`, `test`, `e2e`.
- Organização em módulos, no estilo monolito modular:
  `src/app` (rotas, provedores, composição), `src/modules/<modulo>/{domain,application,infrastructure,presentation}`,
  `src/shared/{design-system,lib}`. Um módulo só importa outro pelo `index.ts` dele.

### 2. Tokens visuais (linguagem Lightfield)

Em `globals.css`, com os nomes do shadcn apontando para eles:

| Token | Claro | Escuro |
|---|---|---|
| `--pagina` | `#f5f5f5` | `#151515` |
| `--painel` | `#f9f9f9` | `#1a1a1a` |
| `--cartao` | `#ffffff` | `#202020` |
| `--texto` / `-2` / `-3` / `-4` | preto a 85 / 72 / 56 / 42% | branco a 92 / 76 / 58 / 42% |
| `--linha` / `--linha-2` | preto a 6% / 12% | branco a 7% / 12% |
| `--hover` / `--selecao` | preto a 3% / 4,5% | branco a 4% / 7% |
| `--acao` / `--acao-texto` | `#0e0e0e` / `#fff` | `#f2f2f2` / `#111` |
| `--ok` / `--atencao` / `--risco` | `#45b866` / `#e2b23b` / `#e5534b` | iguais |

- Raios de 5, 8 e 12 px. Peso 400; 500 só em títulos. Fonte Geist, e Geist
  Mono para números e horários (algarismos tabulares).
- Paleta fixa para opções de seleção (azul, verde, amarelo, roxo, rosa,
  laranja, menta, cinza), igual nos dois temas.
- Cor só onde informa. Nada de hex solto em componente.
- Tema claro, escuro e "do sistema", com seletor.

### 3. Componentes: só shadcn/ui

- **Nenhum** `<input type="date|time|number">`, `<select>` ou controle nativo
  do navegador.
- Data: `Calendar` + `Popover`. Horário: lista pesquisável (`Command`) que
  aceita "1430" ou "14h30". Número e duração: campo de texto com
  `inputMode="decimal"`; duração aceita "1h30", "90min", "1:30". Seleção e
  multisseleção: `Command`/`Popover` com chips coloridos.
- Formulário: **Folha** = `Dialog` no computador e `Drawer` no celular.
- Planilha: padrão data-table do shadcn (TanStack Table).
- Toast com **Desfazer** (sonner) para excluir; excluir nunca pede confirmação.

### 4. Animação (obrigatória, não é detalhe)

Use **Motion** e siga a decisão 0006:

- **Skeleton em todo carregamento**, com a forma do conteúdo final.
- Transição entre telas (rotas) e entre abas.
- Indicador da navegação deslizando entre itens (`layoutId`).
- Grupo da planilha **abrindo e fechando com animação de largura**; cartão do
  grupo no celular abrindo com animação de altura.
- Itens entrando, saindo e reordenando em listas (layout animado).
- "Feito" com resposta visual: a marcação aparece, a barra ou o anel da meta
  avança, o número conta até o valor novo.
- Folhas, diálogos e popovers com entrada e saída suaves.
- Durações: micro-interação 150–250 ms, transição 250–400 ms, saída mais
  rápida que a entrada. Nada bloqueia o toque.
- `prefers-reduced-motion`: sem movimento, só opacidade.

### 5. Domínio e dados de exemplo

- Tipos do domínio do plano (seção 7): espaço, grupo (ficha ou repetível),
  campo (os 8 tipos da seção 8), período (inclui o padrão), entrada (planejada,
  realizada, não feita; valores planejados e realizados separados; horário
  opcional), meta, tarefa, evento, folga.
- **Função do saldo** (plano 10.1, decisão 0002) pura, em `domain`, com testes
  Vitest cobrindo: só dívida, banco de horas, sem saldo, teto por ocorrência,
  dívida máxima, folga, dia corrente não conta, meta que muda de valor no meio
  do período, metas que só valem em alguns dias da semana. Use o exemplo da
  tabela do plano como um dos testes.
- Resumo de grupo fechado por tipo de campo (seção 8), também puro e testado.
- **Interfaces de repositório** em `application`. Um **adaptador de exemplo**
  em `infrastructure` implementa todas, em memória, com **atraso simulado de
  300–800 ms** para os skeletons aparecerem. As mudanças feitas na tela
  (marcar feito, registrar, excluir) valem enquanto a página estiver aberta.
  Só o arquivo de composição em `src/app` sabe que o adaptador é o de exemplo.
- Dados de exemplo **relativos a hoje**, para o app sempre parecer vivo:
  - Período "Férias", de 14 dias atrás até 60 dias à frente; o padrão cobre o resto.
  - As receitas da seção 6 do plano: Estudos, Treino, Leitura, Dieta, Sono,
    Água, Humor, com as metas sugeridas.
  - 14 dias passados preenchidos de forma realista: dias bons, dias fracos,
    um dia esquecido (gera dívida), uma folga.
  - Hoje parcialmente feito; os próximos 7 dias com blocos planejados.
  - Algumas tarefas (uma atrasada, uma com subitens) e alguns eventos.
  - Matérias de exemplo: Cálculo, Física, Inglês, Programação.

### 6. Telas desta leva

Navegação: **barra inferior no celular** e **barra lateral no computador**,
com Hoje, Agenda, Tarefas e Mais. A Agenda nesta leva é só um espaço
reservado bonito ("em breve"), com a mesma navegação.

**Hoje** (jornada 4.2)
- Cabeçalho com a data e o período atual.
- Uma linha ou cartão por meta do dia: progresso (anel ou barra), valor feito
  e meta do dia **já com a dívida**, e a indicação discreta de quanto é dívida
  ("4h + 1h que ficou de ontem").
- Próximo bloco planejado.
- **Checklist do dia** (plano, seção 5): tarefas do dia e atrasadas, blocos
  planejados e metas, numa lista só.
- Botão **+ Registrar** (no celular, botão flutuante).

**Dia** (seção 5)
- Navegação entre dias (anterior, próximo, escolher no calendário).
- **Computador: planilha.** Ficha do dia no topo; cada grupo repetível com
  cabeçalho colapsável (▸). Fechado, mostra o resumo; aberto, mostra as
  entradas com todas as colunas. Ícone do tipo ao lado do nome de cada coluna.
  Célula editável no lugar, com o editor certo para cada tipo.
- **Celular: cartões.** Um cartão para a ficha e um por grupo, com o resumo e
  "+ sessão"; tocar no cartão abre as entradas.
- Entrada planejada aparece diferente da realizada (contorno × preenchido).

**Fechar bloco**
- Em qualquer entrada planejada: **Feito** (copia o planejado para o realizado),
  **Ajustar** (abre a Folha com os valores planejados preenchidos para editar) e
  **Não fiz**. Cada um com animação e com Desfazer no toast.

**+ Registrar**
- Folha: escolhe o grupo (lista com ícones) → formulário com os campos do
  grupo, com os valores padrão preenchidos (por exemplo, a última matéria usada).
  No máximo três toques para registrar algo comum.

**Tarefas**
- Lista com atrasadas no topo, de hoje, próximas. Marcar como feita (animado),
  subitens, excluir com Desfazer, criar tarefa numa Folha.

**Mais**
- Seletor de tema e um espaço reservado para Configurações.

### Fora do escopo desta leva

Agenda (as 4 visões), cronômetro, "virar a ampulheta", onboarding, assistente,
criar ou editar grupos, campos, metas e períodos, gráficos, banco local,
Supabase, login, sincronização, notificações.

## Pronto quando

- `npm run typecheck && npm run lint && npm test && npm run build` passam.
- Um teste e2e (Playwright) percorre: abrir Hoje → marcar um bloco como Feito →
  ver a meta avançar → abrir o Dia → abrir e fechar um grupo → registrar uma
  entrada → criar e concluir uma tarefa.
- **Capturas de tela** de Hoje, Dia (planilha no computador, cartões no celular)
  e Tarefas, no computador (1440×900) e no celular (iPhone 15), claro e
  escuro, em `docs/telas/`, com `deviceScaleFactor: 2`.
- `docs/duvidas.md` com todas as dúvidas que surgiram (ou dizendo que não houve).
- `README.md` com como rodar.

## Entrega

- Trabalhe no branch indicado na sessão, a partir do `main`.
- Commits pequenos, Conventional Commits em português (`feat: tela hoje`).
- No fim, abra um **pull request para o `main`** com: o que foi feito, as
  capturas de tela, as dúvidas registradas e como rodar. Não faça merge.
