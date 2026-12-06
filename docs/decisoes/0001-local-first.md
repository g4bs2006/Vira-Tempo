# 0001 — Local-first: funciona sem internet

**Data:** 06/12/2026 · **Situação:** aceita (decisão do Gabriel: "é essencial")

## Contexto

O app é para registrar o dia no momento em que as coisas acontecem, muitas vezes
no celular e sem garantia de internet. Se registrar depender do servidor, o
registro se perde ou fica para depois, e o "realizado" deixa de ser confiável.

## Decisão

- O app sempre lê e grava num banco local no navegador (IndexedDB).
- Uma camada de sincronização troca as mudanças com o servidor em segundo plano.
- IDs (UUID) gerados no aparelho.
- Conflitos resolvidos **por campo**: duas edições em campos diferentes da mesma
  entrada sobrevivem; no mesmo campo, vence a mais recente.
- Exclusão por lápide (marca de excluído), para a exclusão chegar aos outros aparelhos.
- Valores derivados (saldo, resumos) calculados no aparelho (ver 0002).
- O cronômetro guarda a hora de início, não um contador.

## Alternativas descartadas

- **Servidor como fonte única** (como o Tesserato): mais simples, mas o app
  para sem internet.
- **Cache só de leitura sem internet:** dá para ver, mas não para registrar.

## Consequências

- O protótipo com dados de exemplo já usa o banco local de verdade.
- A escolha da ferramenta de sincronização é a maior decisão técnica que falta
  (fase 3).
- Como cada espaço tem um usuário só (0004), os conflitos são só entre
  aparelhos da mesma pessoa.
- Lembretes agendados sem internet não são confiáveis em PWA; os confiáveis
  vêm por push.
