# 0004 — Várias contas, um espaço por conta

**Data:** 06/12/2026 · **Situação:** aceita

## Contexto

O app começa para o Gabriel, mas deve aceitar outras pessoas usando, cada uma
com os seus dados. Compartilhar um espaço (casal, república) é útil, mas fica
para depois (decisão do Gabriel).

## Decisão

- Cada conta tem um **espaço pessoal**, criado no cadastro.
- Todo dado aponta para um espaço, mesmo havendo só um por pessoa.
- Sem membros, papéis, meta por pessoa nem responsável em tarefa por enquanto.

## Alternativas descartadas

- **Dados presos direto ao usuário:** compartilhar no futuro exigiria migrar
  todos os dados.
- **Compartilhamento desde já:** traz conflitos entre pessoas para a
  sincronização (0001) e telas de permissão que ninguém vai usar agora.

## Consequências

- Compartilhar no futuro vira "convidar membros para um espaço".
- Conflitos de sincronização são só entre aparelhos da mesma pessoa.
