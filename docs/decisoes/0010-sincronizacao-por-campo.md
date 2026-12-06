# 0010 — Sincronização: por campo, em tempo real, com banco local no IndexedDB

**Data:** 06/12/2026 · **Situação:** aceita (fase 3; o login com Google fica para depois, a pedido do Gabriel)

## Contexto

A 0008 ligou o app ao Supabase do jeito mais simples: cópia no
`localStorage`, fila mandando a linha inteira, vence a última gravação da
linha. A 0001 pede mais: conflito resolvido **por campo**, mudanças chegando
aos outros aparelhos e um banco local de verdade.

## Decisão

- **Banco local no IndexedDB** (`src/shared/infra/armazem.ts`): guarda a cópia
  de cada tabela e a fila. Sem IndexedDB, fica em memória. A fila antiga do
  `localStorage` é trazida na primeira abertura, para nada se perder.
- **Base + pendentes:** cada tabela guarda a versão do servidor (base); o que a
  tela vê é a base com as mudanças que ainda não subiram aplicadas por cima.
- **Só o que mudou sobe:** linha nova vai inteira (upsert); depois, só as
  colunas que mudaram, pela função `vira_tempo.sincronizar`. Nos valores de uma
  entrada (`planejado`, `realizado`), vai só o campo que mudou, e o servidor
  mescla chave a chave. Campo apagado vai como `null`.
- **Conflito:** edições em colunas (ou campos) diferentes da mesma linha
  sobrevivem; na mesma coluna, vence a que chega por último ao servidor.
- **Tempo real:** as oito tabelas estão na publicação `supabase_realtime`; cada
  aparelho ouve as mudanças do seu espaço (o RLS vale) e as junta às suas
  pendentes sem atropelá-las.
- **Aviso discreto:** sem internet, ou se o envio falhar, aparece "Sem internet
  · N mudanças guardadas no aparelho". Nada para de funcionar.

## Alternativas descartadas

- **Ferramenta pronta de sincronização** (ElectricSQL, PowerSync, Replicache):
  mais garantias, mas um serviço a mais e outro modelo de dados. Para um
  espaço por pessoa (0004), a fila por campo resolve.
- **Carimbo de tempo por campo** (vence a edição mais recente no relógio do
  aparelho): relógios de aparelhos discordam; a ordem de chegada é previsível.

## Consequências

- Duas abas no mesmo aparelho se acertam pelo tempo real (precisa de internet).
- O login com Google entra depois como mais uma forma de entrar na mesma conta.
