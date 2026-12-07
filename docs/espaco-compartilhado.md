# Espaço compartilhado — desenho

**Situação:** aceita, em construção · decisão [0013](decisoes/0013-espaco-compartilhado.md)
· revê parte da [0004](decisoes/0004-contas-e-espacos.md)

Para quem é: uma pessoa nova que vai usar o Vira-Tempo **com outras pessoas**
(família, república, equipe). O Gabriel não participa desse espaço. Cada pessoa
continua com o seu espaço pessoal; o compartilhado é outro lugar, que ela abre
quando quer.

Exemplo que guia este documento: **Ana** cria o espaço **"Casa da Rua 7"** e
convida **Bruno** e **Carla**. Eles dividem as tarefas da casa, os gastos da
casa e acompanham, cada um, o próprio estudo.

---

## 1. Jornadas

### 1.1 Criar um espaço e convidar (Ana)

1. Mais → **Espaços** → **+ Espaço compartilhado** → nome ("Casa da Rua 7").
2. O app já abre o espaço novo, vazio, nas **boas-vindas** (as mesmas receitas
   do espaço pessoal). Ana escolhe Casa, Gastos e Estudos.
3. **Convidar**: o app mostra um **link** e um **código de 6 letras**, válidos
   por 7 dias, com botão de copiar e de compartilhar (WhatsApp etc.).
4. Quando Bruno entra, Ana vê "Bruno entrou na Casa da Rua 7".

### 1.2 Entrar por convite (Bruno)

1. Abre o link (ou Mais → Espaços → **Tenho um código**).
2. Sem conta: cria a conta (e-mail e senha) e cai direto no convite.
3. "Ana convidou você para **Casa da Rua 7**" → **Entrar**.
4. O app abre o espaço. O espaço pessoal do Bruno continua lá, intocado.

### 1.3 Trocar de espaço

- No computador, o nome do espaço fica no topo da barra lateral; clicar abre a
  lista. No celular, no topo da tela Mais (e no título do Hoje).
- Cada espaço tem a sua cor de marca na barra (ajuda a não registrar no lugar
  errado).
- O app lembra o último espaço aberto em cada aparelho.

### 1.4 Um dia comum num espaço compartilhado

- **Hoje** mostra, por padrão, **o que é meu**: minhas metas, os blocos que eu
  planejei, as tarefas em que sou responsável ou sem responsável. Um botão
  **Eu / Todos** mostra a casa inteira.
- **Agenda** mostra todos, e cada bloco ganha as **iniciais de quem é**
  (círculo pequeno no canto). Filtro por pessoa.
- **Registrar** grava com o meu nome. Dá para registrar por outra pessoa
  ("Carla lavou a louça") escolhendo quem fez.
- **Tarefas** têm **responsável** opcional; a lista filtra "Minhas".

### 1.5 Metas por pessoa e da turma

Ao criar uma meta no espaço compartilhado, a frase ganha uma escolha:

> **Ana** · **Bruno** · **Carla** · **A casa toda** — estudar **4h** por dia

- **De uma pessoa** (Bruno estuda 4h): conta só o que o Bruno registrou; a
  dívida é só dele.
- **Da turma** (a casa limpa 3 vezes na semana): conta o de todos.
- Para "cada um estuda 4h", o assistente cria uma meta por pessoa de uma vez.

### 1.6 Sair, remover, apagar

- **Sair** (qualquer membro): some da lista dele; os registros dele ficam no
  espaço com o nome dele.
- **Remover membro** (só o dono): o mesmo, iniciado pelo dono.
- **Apagar o espaço** (só o dono, digitando o nome): para todos. É a única
  exclusão que pede confirmação, porque não tem Desfazer para os outros.
- O dono não pode sair sem **passar o espaço** para outro membro.

---

## 2. O que é do espaço e o que é de cada um

| Coisa | No espaço compartilhado |
|---|---|
| Grupos, campos, opções, períodos, modelos | do espaço (todos editam) |
| Entradas (registros e blocos) | do espaço, com **autor** |
| Metas | do espaço; **de uma pessoa** ou **da turma** |
| Ficha do dia (sono, humor…) | **uma por pessoa** por dia |
| Folga | **por pessoa** (ou da turma toda) |
| Tarefas | do espaço, com **responsável** opcional |
| Eventos | do espaço (todos veem) |
| Lembretes e notificações | **de cada pessoa** (cada um liga os seus) |
| Cronômetro | de cada pessoa (só a própria entrada) |

---

## 3. Modelo de dados

### 3.1 Tabelas novas

```
vira_tempo.membros
  espaco_id   → espacos
  usuario_id  → auth.users
  papel       'dono' | 'membro'
  nome        como aparece para os outros (ex.: "Bruno")
  cor         cor da pessoa (iniciais na agenda)
  entrou_em, saiu_em (null = ativo)
  unique (espaco_id, usuario_id)

vira_tempo.convites
  id, espaco_id, codigo (6 letras, único), criado_por
  expira_em (7 dias), usado_por, usado_em
```

`espacos` ganha `pessoal` (já existe): o pessoal não aceita convites. O
`dono_id` continua, e a migração cria uma linha em `membros` com papel `dono`
para cada espaço que já existe.

O nome das pessoas mora em `membros.nome` porque `auth.users` não é legível
pelo app; cada pessoa escolhe o próprio nome ao entrar.

### 3.2 Colunas novas

| Tabela | Coluna | Regra |
|---|---|---|
| `entradas` | `autor_id` | padrão `auth.uid()`; existentes = dono do espaço; não muda depois de criada |
| `tarefas` | `responsavel_id` | opcional |
| `metas` | `pessoa_id` | `null` = da turma (no espaço pessoal, sempre o dono) |
| `folgas` | `pessoa_id` | `null` = da turma; o índice único vira `(espaco_id, dia, pessoa_id)` |
| `lembretes` | `usuario_id` | o índice único vira `(espaco_id, usuario_id)` |
| `inscricoes_push` | `usuario_id` | cada aparelho é de uma pessoa |

Fichas: hoje "uma entrada por grupo por dia". Passa a ser **por grupo, por dia,
por autor** — a regra fica no domínio (`lerDia` filtra pelo autor), sem índice
novo no banco.

### 3.3 Saldo por pessoa (continua calculado, 0002)

`calcularSaldo` recebe as entradas já filtradas:

- meta com `pessoa_id` → só as entradas com `autor_id = pessoa_id`;
- meta da turma → todas;
- folga vale para a pessoa da meta (ou para todos, se for da turma).

Nada é guardado; trocar o autor de um registro errado (ver §8) recalcula tudo.

---

## 4. Permissões (RLS)

- `eh_meu_espaco(espaco)` passa a ser **"sou membro ativo"**:
  `exists (membros where espaco_id = … and usuario_id = auth.uid() and saiu_em is null)`.
  Todas as políticas atuais usam essa função, então a troca é num lugar só.
- `membros`: membro lê os membros do próprio espaço; só funções podem
  inserir/remover (nada de `insert` direto pelo app).
- `convites`: só o dono cria e lê os do espaço; ninguém lê convites alheios.
- Funções (`security definer`, com checagens explícitas):
  - `criar_espaco(nome)` → cria o espaço e o dono;
  - `meus_espacos()` → lista com papel e quantidade de membros;
  - `convidar(espaco)` → devolve o código (só dono, só espaço não pessoal);
  - `ver_convite(codigo)` → nome do espaço e de quem convidou (para a tela de
    entrar), sem expor mais nada;
  - `aceitar_convite(codigo, meu_nome)` → vira membro; falha se expirado,
    usado ou se já é membro;
  - `sair(espaco)`, `remover_membro(espaco, usuario)`,
    `passar_espaco(espaco, usuario)`, `apagar_espaco(espaco, nome_digitado)`.
- `autor_id` só é aceito igual a `auth.uid()` **ou** a outro membro do espaço
  (para "registrar por outra pessoa"); um gatilho impede trocar o autor numa
  atualização que não venha da função de correção.

Testes obrigatórios antes de ir ao ar: dois usuários de verdade num banco de
teste (transação desfeita), conferindo que quem não é membro não lê nem grava
nada, que convite expirado/usado falha e que quem saiu perde o acesso.

---

## 5. Sincronização e cópia local

- Já é tudo por espaço: a fila e as cópias locais usam chaves com o
  `espaco_id` (`vira-tempo:<espaco>:<tabela>`) e o tempo real filtra por
  `espaco_id`. Trocar de espaço é **recompor os repositórios** para o outro
  espaço (a composição em `src/app/composicao.ts` já recebe o espaço).
- Mudanças que ficaram na fila de um espaço continuam subindo mesmo depois de
  trocar de espaço (uma fila por espaço, todas enviadas em segundo plano).
- Conflito entre pessoas: mesma regra por campo (0010). Dois editando a mesma
  célula ao mesmo tempo → vence a última que chegou; células diferentes da
  mesma linha → as duas ficam.
- Ao sair de um espaço, o aparelho apaga as cópias locais dele.

---

## 6. Telas

| Tela | O que tem |
|---|---|
| **Seletor de espaço** (barra lateral / Mais) | lista com Pessoal e compartilhados, quantos membros, + Espaço, Tenho um código |
| **Mais → Espaço** | nome, cor, membros (nome, papel, desde quando), Convidar, Sair / Remover / Passar / Apagar |
| **Convidar** (folha) | link, código grande, copiar, compartilhar, validade |
| **Entrar no espaço** (`/convite/:codigo`) | quem convidou, nome do espaço, "como você quer aparecer", Entrar |
| **Hoje** | Eu / Todos; metas com dono (iniciais) |
| **Agenda** | iniciais do autor no bloco; filtro por pessoa |
| **Registrar / Ajustar** | "Quem fez" (padrão: eu) |
| **Tarefas** | responsável (avatar), filtro Minhas |
| **Meta** | de quem: pessoa ou a casa toda |
| **Gráficos / Revisão** | por pessoa ou a turma |

As iniciais usam a cor da pessoa; texto sempre junto (nome no toque), nunca só
cor.

---

## 7. Etapas de construção

Cada etapa vai ao ar sozinha, com testes, sem quebrar o espaço pessoal.

1. **Banco** — membros, convites, colunas novas, migração dos dados atuais,
   `eh_meu_espaco` por membro, funções. Testes de RLS com dois usuários.
2. **Espaço ativo** — `meus_espacos`, recompor repositórios ao trocar, seletor
   na barra lateral e no Mais, lembrar o último espaço.
3. **Criar, convidar, entrar** — telas de espaço, convite (link + código),
   `/convite/:codigo` com e sem conta, sair/remover/passar/apagar.
4. **Quem fez** — autor nas entradas (registrar por outra pessoa), iniciais na
   agenda, Eu/Todos no Hoje, ficha e folga por pessoa.
5. **Meta por pessoa e responsável** — meta de pessoa/turma no saldo, assistente
   "uma meta para cada um", responsável nas tarefas, gráficos por pessoa.
6. **Lembretes por pessoa** — lembrete de bloco só para o autor; de tarefa para o
   responsável.

As etapas 1–3 já permitem a nova pessoa usar o espaço com os outros (sem "quem
fez"); 4–5 dão o "por pessoa".

---

## 8. Decidido na aprovação (07/12/2026)

As propostas abaixo foram aceitas como estão.

1. **Trocar o autor de um registro** (registrou no nome errado): qualquer membro
   pode, ou só o próprio autor e o dono? Proposta: qualquer membro, com
   Desfazer.
2. **Hoje começa em "Eu" ou em "Todos"?** Proposta: "Eu".
3. **Limite de membros?** Proposta: sem limite por enquanto (o caso é uma casa).
4. **Avisar os outros** quando alguém registra ou completa uma tarefa da casa?
   Proposta: não na primeira versão (só o "entrou no espaço").
5. **Copiar um grupo** do espaço pessoal para o compartilhado (ex.: "meus
   Estudos")? Proposta: depois; por enquanto as receitas resolvem.

---

## 9. Como ficou (construído em 07/12/2026)

As seis etapas estão no ar. Diferenças e detalhes em relação ao desenho:

- **Banco:** migrações `vira_tempo_espaco_compartilhado`, `vira_tempo_espacos_dono_le`
  (o dono sempre lê o próprio espaço: sem isso, criar o espaço pessoal de uma
  conta nova falhava) e `vira_tempo_lembretes_por_pessoa`. A RLS foi testada com
  três usuários numa transação desfeita.
- **Lembretes:** a função de envio usa `lembretes_devidos_por_pessoa` (criada ao
  lado da antiga, sem apagar nada). Lembrete de tarefa para o responsável ainda
  não existe — não há lembrete de tarefa no app.
- **App:** módulo `src/modules/espacos` (lista, membros, convites, seletor,
  telas `/mais/espaco` e `/convite/:codigo`). O espaço ativo fica no aparelho
  (`vira-tempo:espaco-ativo`); trocar remonta os repositórios do outro espaço.
- **Limitação:** a fila de envio é por espaço. Mudanças feitas sem internet num
  espaço sobem quando esse espaço é aberto de novo (não em segundo plano).
- **Modo de exemplo:** traz a "Casa da Rua 7" (Ana, Bruno, Carla) para testar
  sem servidor.

## 10. Foto de perfil

- Uma foto por pessoa, **a mesma em todos os espaços** (tabela `vira_tempo.perfis`
  e bucket privado `vira-tempo-fotos`, pasta `<usuario_id>/`).
- Quem vê: a própria pessoa e quem divide algum espaço ativo com ela
  (`vira_tempo.divide_espaco_com`). Quem troca: só ela.
- O aparelho recorta o centro em quadrado e reduz para 320px em WebP antes de
  enviar (limite do bucket: 1 MB). Cada troca usa um nome novo de arquivo e
  apaga a antiga.
- Aparece no lugar das iniciais (agenda, tarefas, metas, pessoas). Sem foto,
  ou se não carregar, voltam as iniciais na cor da pessoa.
- Onde trocar: Mais → Conta, e Pessoas e ajustes → Você neste espaço.
