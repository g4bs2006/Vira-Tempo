# Vira-Tempo — Plano mestre

> Escrito em 06/12/2026, a partir do brainstorm entre o Gabriel e o Claude.
> As decisões grandes estão em `docs/decisoes/`; este arquivo conta o todo.

---

## 1. O que é

Uma agenda em que **cada dia é uma planilha**. Você define o que quer
acompanhar (estudos, treino, dieta, sono...), planeja quanto e quando, e
registra o que de fato fez. O app compara **planejado × realizado** e, se você
quiser, faz o que faltou **voltar** na próxima vez: estudou 3h de 4h, a próxima
meta é 5h. É daí que vem o nome.

Ícone: uma **ampulheta** simples, de traço, numa cor só.

## 2. Como vamos construir: de trás para frente

O projeto começa pela **experiência**, não pelo banco. A ordem é:

1. Descrever as jornadas do usuário (seção 4) e as telas (seção 5).
2. Construir um **protótipo navegável com dados de exemplo**, sem servidor.
3. Usar, mudar, validar. Só depois ligar sincronização e contas.

A regra para decidir qualquer coisa: **se é difícil para o usuário mudar ou
acrescentar algo, o desenho está errado**, não o usuário.

## 3. Princípios de experiência

1. **Registrar é mais rápido que esquecer.** Fechar um bloco planejado é um
   toque. Registrar algo novo é no máximo três.
2. **Editar onde se vê.** Renomear uma coluna, mudar uma meta, acrescentar um
   campo: tudo a partir da própria tela, sem página de configurações para o
   uso comum. Configurações existem, mas para o que é raro.
3. **Ninguém começa do zero.** Onboarding e "adicionar" partem de **receitas**
   prontas (seção 6) que o usuário ajusta.
4. **Tudo se desfaz.** Excluir não pede confirmação: some e mostra **Desfazer**.
   Mudar um período não apaga dados (decisão 0003).
5. **Falar a língua do usuário.** "O que você quer acompanhar?", não "criar
   campo do tipo duração no grupo".
6. **Funciona sem internet, sempre.** Nenhuma ação espera o servidor
   (decisão 0001).
7. **Celular para registrar, computador para planejar.** A mesma informação, em
   visões diferentes para cada tela.
8. **A dívida não pode desanimar.** Saldo com teto, folga e anistia (decisão 0002).
9. **Visual sóbrio:** Notion + Lightfield (seção 9). Cor só onde informa.
10. **Rico em animação** (decisão 0006): skeleton em todo carregamento,
    transição entre telas, grupos que abrem e fecham animados, itens que
    entram e saem da lista, confirmação de "Feito" com resposta visual.

## 4. Jornadas

### 4.1 Primeira vez (onboarding)

Meta: **chegar à tela Hoje com algo útil em menos de 2 minutos.**

1. **Boas-vindas:** uma frase sobre o app e a ampulheta virando.
2. **"O que você quer acompanhar?"** Cartões de receitas para marcar: Estudos,
   Treino, Leitura, Dieta, Sono, Água, Humor, Tarefas de casa... e "outra coisa"
   (abre o assistente).
3. **"Quanto?"** Para cada receita marcada, a meta sugerida em linguagem
   natural, ajustável ali mesmo: "Estudar **4h** por dia, **seg a sex**".
4. **"E se faltar?"** Explica o saldo com um exemplo de uma linha e oferece
   ligar ou não ("o que faltar volta no dia seguinte, até 2h a mais por dia").
5. **"É um período especial?"** Opcional: "Férias, de 15/12 a 28/02". Se pular,
   tudo vai para o período padrão.
6. **Pronto:** cai na tela Hoje, com uma dica do que fazer primeiro.

Tudo o que foi escolhido aqui pode ser mudado depois do mesmo jeito.

### 4.2 Um dia comum (celular)

- Abre o app → **Hoje**: progresso de cada meta (já com a dívida), próximo
  bloco, checklist do dia.
- Vai estudar → toca **Começar** no bloco ou no grupo → **cronômetro** roda.
- Termina → **Parar** → entrada realizada criada, com matéria já preenchida.
- Algo que não estava planejado → **+ Registrar** → escolhe o grupo → preenche.

### 4.3 Virar a ampulheta (revisão da noite)

Um fluxo curto, sugerido por lembrete à noite:

1. Blocos de hoje ainda abertos: **Feito / Ajustar / Não fiz** em cada um.
2. Ficha do dia: as perguntas de uma vez por dia (dormiu bem? cumpriu a dieta?).
3. Resumo: metas cumpridas, saldo que passa para amanhã.
4. Opcional: dar uma olhada no plano de amanhã.

### 4.4 Adicionar algo novo (o assistente)

De qualquer lugar ("+ Coluna" na planilha, "+" no Hoje, Configurações):

1. **"O que você quer acompanhar?"** Campo de texto livre + receitas sugeridas.
2. O assistente propõe em linguagem natural: *"Vou criar o grupo **Leitura**
   com **Páginas** (número) e **Livro** (seleção), meta de **30 páginas por dia**."*
3. O usuário ajusta o que quiser na própria proposta e confirma.
4. Pergunta só o necessário: "Vale só para as Férias ou para sempre?"

Sem internet, o assistente funciona com o catálogo de receitas e busca por
palavras. Com internet, pode usar IA para entender pedidos livres (fase futura).

### 4.5 Planejar a semana (computador)

- Visão **semana** da agenda. Arrasta blocos a partir dos grupos para a grade.
- Aviso quando os blocos não cobrem a meta: "meta 5h, agendado 2h".
- Aplica um **modelo de semana** ("semana de estudo") em um clique.

### 4.6 Começar um período novo

"Novo período" → nome e datas → **duplica o atual** → liga e desliga grupos,
ajusta metas. Nenhum dado de período anterior é apagado.

## 5. Telas

| Tela | Celular | Computador |
|---|---|---|
| **Hoje** | tela inicial: metas, próximo bloco, checklist, + Registrar | painel lateral ou visão do dia |
| **Agenda** | dia e 4 dias (avaliar 3); mês como mapa de calor | dia, 4 dias, semana, mês |
| **Dia** | ficha e grupos em **cartões**, "+ sessão" em cada grupo | **planilha** com grupos colapsáveis |
| **Tabela do período** | lista de dias com resumo | dias nas linhas, grupos colapsáveis nas colunas |
| **Tarefas** | lista com atrasadas no topo | lista ou quadro |
| **Gráficos** | um por vez, deslizando | painel |
| **Virar a ampulheta** | fluxo de passos em tela cheia | diálogo |
| **Assistente** | folha de baixo | diálogo |
| **Configurações** | períodos, biblioteca de campos, conta | idem |

Agenda em três camadas: **eventos**, **blocos** (planejado com contorno,
realizado preenchido) e uma faixa de **dia inteiro** com as tarefas. Clicar no
dia abre a planilha dele.

O **checklist do dia** não é um dado: é uma visão que junta tarefas do dia e
atrasadas, blocos planejados e metas do dia.

## 6. Receitas

Uma receita é um pacote pronto de **grupo + campos + meta sugerida**, usado pelo
onboarding e pelo assistente. Exemplos iniciais:

| Receita | Grupo | Campos | Meta sugerida |
|---|---|---|---|
| Estudos | repetível | Tempo (duração), Matéria (seleção), Conteúdo (texto) | 4h/dia, seg–sex, saldo ligado |
| Treino | repetível | Tempo (duração), Tipo (seleção), Intensidade (avaliação) | 3×/semana |
| Leitura | repetível | Páginas (número), Livro (seleção) | 30 páginas/dia |
| Dieta | ficha | Cumpriu? (sim/não) | 6 de 7 dias/semana |
| Sono | ficha | Dormi (horário), Acordei (horário), Qualidade (avaliação) | — |
| Água | ficha | Copos (número) | 8/dia |
| Humor | ficha | Humor (avaliação), Nota (texto) | — |

## 7. Modelo de dados (conceitos)

| Conceito | O que é |
|---|---|
| **Usuário** | uma conta. Cada usuário vê só os seus dados. |
| **Espaço** | onde os dados moram. Hoje: um espaço pessoal por usuário, criado no cadastro. Existe no modelo para permitir compartilhar no futuro (decisão 0004). |
| **Biblioteca de campos** | todos os grupos e campos que já existiram no espaço. |
| **Grupo** | conjunto de campos. **Ficha** (uma entrada por dia) ou **repetível** (várias). |
| **Campo** | tipo + configuração (seção 8). Identidade estável entre períodos. |
| **Período** | intervalo de datas que escolhe grupos, campos e metas. Há sempre um **período padrão** que cobre os dias sem período nomeado. Nomeados não se sobrepõem. |
| **Entrada** | uma linha de um grupo num dia. Estado: **planejada → realizada / não feita**. Guarda valores planejados e realizados separados. Pode ter horário (vira **bloco** na agenda). |
| **Meta** | grupo + campo + filtro opcional + agregação + alvo + quando vale + política de saldo. Tem vigência (a partir de quando vale). |
| **Tarefa** | algo a fazer, único ou repetido, com prazo. **Persegue**: passa para o dia seguinte até ser feita. Pode ter subitens (lista). |
| **Evento** | compromisso com horário. Não tem "feito". |
| **Folga** | marca num dia: as metas não valem e não geram dívida. |
| **Modelo** | conjunto de blocos para aplicar num dia ou numa semana. |

**Tarefa ou campo sim/não?** A pergunta é *"se eu não fizer, isso precisa me
perseguir?"* Sim: tarefa (pagar a conta). Não: campo (cumpriu a dieta?).

## 8. Tipos de campo

| Tipo | Configuração | Resumo (grupo fechado) | Meta com saldo |
|---|---|---|---|
| Sim/Não | — | contagem de sim, % | sim (contagem) |
| Número | mínimo, máximo, casas, unidade | soma, média, mín., máx. | sim (soma) |
| Duração | aceita "1h30", "90min", "1:30" | soma, média | sim (soma) |
| Seleção | opções com cor | contagem por opção | não; serve de filtro de meta |
| Multisseleção | opções com cor | contagem por opção | não; serve de filtro |
| Texto | curto ou longo | quantos preenchidos | não |
| Avaliação | escala (1–5, 1–10), ícone | média | não |
| Horário | — | horário médio | não |

Todo campo tem **obrigatório?** e **valor padrão** (por exemplo, a última opção
usada). "Natural" é Número com mínimo 0.

Ideias futuras: campo **calculado** (sono = acordei − dormi), **foto/anexo**, **data**.

## 9. Visual

- Base Notion: tabela com ícone do tipo ao lado do nome da coluna, setinha ▸
  para abrir grupo, barra lateral discreta, "+ Coluna" no fim do cabeçalho.
- Linguagem Lightfield (como no Tesserato, decisão 0005 de lá): três cinzas de
  superfície, texto em preto com opacidade, peso 400, cor só onde informa.
- Temas claro e escuro desde o protótipo.
- Nenhum controle nativo do navegador para data, horário ou lista. Todos os
  componentes vêm do **shadcn/ui** (decisão 0006). A agenda (dia, 4 dias,
  semana, mês) é construída sobre ele, sem biblioteca de calendário pronta.
- Animações com Motion (decisão 0006).
- Celular: alvo de toque ≥ 40px, respeitar `safe-area`, formulários em folha
  de baixo.

## 10. Regras de negócio

### 10.1 Saldo (o "vira-tempo")

Decisão 0002. Resumo:

- O saldo é **calculado a partir do histórico**, nunca guardado.
- `saldo = saldo anterior + (realizado − meta base)`, limitado pelos tetos.
- `meta do dia = meta base + o quanto da dívida o teto deixa cobrar`.
- Passa de uma **ocorrência** da meta para a próxima (dia em que ela vale, ou
  semana para metas semanais).
- Políticas: sem saldo, só dívida, banco de horas (dívida + crédito).
- Limites: teto por ocorrência, dívida máxima, quando zera, folga.
- **Padrão:** só dívida, teto +2h, zera ao mudar de período.
- No período padrão (sem fim), zera ao entrar ou sair de um período nomeado,
  e pode zerar por semana ou mês.
- O dia de hoje só gera dívida depois que termina.

Exemplo (4h seg–sex, só dívida, teto +2h):

| Dia | Meta do dia | Fez | Saldo depois |
|---|---|---|---|
| Seg | 4h | 3h | −1h |
| Ter | 5h | 5h | 0 |
| Qua | 4h | 0h | −4h |
| Qui | 6h (teto) | 6h | −2h |

### 10.2 Datas

Dia é texto `AAAA-MM-DD`, fuso `America/Sao_Paulo`, semana começa no domingo
(mesmo padrão do Tesserato).

### 10.3 Exclusão

Lápide (marca de excluído) em vez de apagar, por causa da sincronização. A
interface mostra Desfazer.

## 11. Arquitetura

Decisão 0001: **local-first**.

- O app lê e grava num banco local (IndexedDB). Nunca espera o servidor.
- Uma camada de **sincronização** troca mudanças com o servidor quando há
  internet. Conflito resolvido **por campo**, vence a edição mais recente.
- IDs gerados no aparelho (UUID).
- Saldo e resumos calculados no aparelho a partir dos dados locais.
- Cronômetro guarda a hora de início.
- Lembretes confiáveis vêm do servidor (push). Sem internet podem falhar; o
  registro nunca.

O protótipo (fase 1) é **só visual**: dados de exemplo em memória, atrás das
mesmas interfaces de repositório que o banco local vai implementar depois.
Trocar os dados de exemplo pelo banco é escrever um adaptador novo, sem mexer
nas telas (decisão 0006).

**Stack (confirmada pelo Gabriel):** a mesma do Tesserato (Vite, React,
TypeScript, Tailwind, shadcn/ui, date-fns, lucide, sonner, Vitest, Playwright)
mais **Motion** para animações. Banco local no navegador (por exemplo, Dexie
sobre IndexedDB) entra quando começarmos a usar de verdade. A ferramenta de
sincronização e o servidor serão escolhidos na fase 3, depois de pesquisa.

## 12. Fases

| Fase | O que entrega | Pronto quando |
|---|---|---|
| **1. Protótipo visual** | construção visual com dados de exemplo, sem banco nem login. Leva 1: base, navegação, Hoje, Dia (cartões e planilha), fechar bloco, + Registrar, Tarefas. Leva 2: Agenda (4 visões), cronômetro, Virar a ampulheta. Prompt do agente em `docs/agentes/` | o Gabriel vê o app funcionando, no celular e no computador, e as correções visuais estão feitas |
| **1b. Uso real** | banco local (IndexedDB) no lugar dos dados de exemplo | o Gabriel usa no dia a dia |
| **2. Edição e assistente** | criar e editar grupos, campos e metas na própria tela; assistente com receitas; onboarding; períodos | um usuário novo monta o seu espaço sem ajuda |
| **3. Contas e sincronização** | login, servidor, sincronização, PWA instalável | os mesmos dados no celular e no computador, inclusive depois de ficar sem internet |
| **4. Planejamento** | modelos de dia/semana, arrastar blocos, aviso de meta não coberta | planejar a semana leva poucos minutos |
| **5. Gráficos e revisões** | planejado × realizado, saldo no tempo, mapa de calor, revisão da semana | — |
| **6. Lembretes** | push do próximo bloco e da revisão da noite | — |

Cada fase: validar a experiência no protótipo antes de considerar pronta.

## 13. Ideias guardadas

- **Espaço compartilhado** (casal, república): membros, papéis, meta por
  pessoa, responsável em tarefa.
- **Assistente com IA** para pedidos em texto livre.
- Campo calculado, foto/anexo.
- Integração com Google Agenda.

## 14. Em aberto

- Agenda de 4 dias no celular: manter 4 ou usar 3?
- Stack e banco local: confirmar.
- Ferramenta de sincronização: pesquisar na fase 3.
