# 0016 — Animações mais leves

**Data:** 08/12/2026 · **Situação:** aceita · **Revê:** as durações da 0006

## Contexto

As animações agradam, mas as transições ficaram pesadas: ao trocar de tela, a
antiga saía, a nova entrava com deslocamento, o esqueleto piscava (mesmo com os
dados locais chegando em milissegundos) e o conteúdo ainda entrava em cascata.
Eram quatro animações encadeadas, perto de um segundo.

## Decisão

- **Troca de tela:** só esmaece (entra 160 ms, sai 70 ms), sem deslocar.
- **Durações:** micro 150 ms, transição 250 ms, saída 100 ms.
- **Deslocamentos pequenos:** listas e cascatas sobem 4 px (era 6–8 px, com
  escala); trocar de dia ou de passo desliza 8–12 px (era 16–32 px).
- **Cascata:** 20 ms entre itens (era 35 ms).
- **Esqueleto atrasado:** só aparece se o carregamento passar de 150 ms e sai em
  60 ms. Com dados locais, a tela já abre pronta.
- Continua valendo: Motion em tudo, `prefers-reduced-motion` respeitado.
