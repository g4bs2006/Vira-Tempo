# 0013 — Espaço compartilhado: membros, quem fez e meta por pessoa

**Data:** 07/12/2026 · **Situação:** aceita (aprovada pelo Gabriel em 07/12/2026) ·
**Revê:** a parte "sem membros, papéis, meta por pessoa nem responsável" da 0004

## Contexto

Uma pessoa nova vai começar a usar o Vira-Tempo junto com outras (família,
república, equipe). O Gabriel não participa desse espaço. Elas precisam ver e
editar a mesma agenda, as mesmas tarefas e os mesmos grupos, e saber quem fez o
quê. A 0004 já deixou tudo preso a um espaço para isto virar "convidar membros
para um espaço", sem migrar dados.

O desenho completo está em [`docs/espaco-compartilhado.md`](../espaco-compartilhado.md).

## Decisão

- **Um espaço é de quem é membro.** Além do espaço pessoal (que continua
  existindo para cada conta), uma pessoa pode criar espaços compartilhados e
  entrar em outros por convite. Tudo de um espaço (grupos, períodos, metas,
  agenda, tarefas, modelos) é de todos os membros dele. Nada passa de um espaço
  para outro.
- **Dois papéis:** **dono** (convida, remove, renomeia, apaga o espaço) e
  **membro** (usa e edita tudo). O espaço pessoal tem só o dono e não aceita
  convites.
- **Convite por link e código**, válido por 7 dias e de uso único; entrar exige
  conta (e-mail e senha, decisão 0008).
- **Quem fez importa:** cada entrada guarda o **autor**; tarefa pode ter
  **responsável**; meta pode ser **de uma pessoa** ou **da turma**; ficha do dia
  e folga são **por pessoa**. O saldo continua calculado, nunca guardado (0002):
  a meta de uma pessoa só conta o que ela fez.
- **O que é de cada um, mesmo num espaço compartilhado:** lembretes,
  cronômetro e as inscrições de notificação.
- **Permissão no banco:** a regra "é meu espaço" vira "sou membro do espaço"
  (RLS). Sair ou ser removido corta o acesso na hora; o que a pessoa registrou
  fica, com o nome dela.

## Alternativas descartadas

- **Compartilhar só alguns grupos entre espaços pessoais:** cada dado teria duas
  donas, a permissão viraria por linha e a sincronização teria que cruzar
  espaços. Mais difícil de explicar ("por que esta meta aparece aqui e aquela
  não?") e de proteger.
- **Tudo contado junto, sem autor:** não responde "quem estudou?" nem permite
  meta por pessoa, que é o caso comum numa casa.
- **Papéis finos (só leitura, administrador…):** ninguém pediu; dono e membro
  cobrem o caso. Fica fácil de acrescentar depois.

## Consequências

- Migração no banco: tabela de membros e de convites; colunas `autor_id`
  (entradas), `responsavel_id` (tarefas), `pessoa_id` (metas, folgas) e
  `usuario_id` (lembretes). Os dados atuais ganham o dono como autor.
- Conflito de sincronização passa a acontecer entre pessoas, não só entre
  aparelhos. A regra por campo (0010) continua valendo; o autor de uma entrada
  não muda depois de criada.
- O app precisa de um **espaço ativo** e de um seletor para trocar, sem misturar
  as cópias locais de um espaço com as de outro.
