# 0012 — Lavanda e uma cor pastel por grupo

**Situação:** aceita · substitui a parte de cor da decisão 0006 e do `CLAUDE.md`
("cor só onde informa")

## Contexto

O app era quase todo cinza, preto e branco. Na agenda, os blocos eram
retângulos cinzas que não diziam o que eram nem como estavam. A pessoa pediu
cores pastéis e um design comunicativo. Comparamos três direções (Areia,
Lavanda e Sálvia) numa página de amostra; a escolhida foi **Lavanda**.

## Decisão

- **Marca em lavanda** (`--acao` #6a55d4; no escuro #a594ff) no lugar do
  preto: botões principais, Registrar, item ativo da navegação, "agora" na
  agenda. Superfícies levemente frias (`--pagina` #f6f5fb) e texto em tinta
  arroxeada com opacidade.
- **Cada grupo tem uma cor** entre oito pastéis: lavanda, azul, menta, sálvia,
  amarelo, pêssego, rosa e índigo. Cada cor tem três tons por tema (fundo,
  marca e texto), em tokens `--grupo-<cor>-*`; a classe `cor-<cor>` liga
  `bg-grupo-fundo`, `bg-grupo-marca` e `text-grupo-texto` para tudo dentro.
  As receitas trazem uma cor; dá para trocar ao criar e ao editar o grupo.
  Grupos sem cor guardada usam a que combina com o ícone.
- **Os blocos da agenda dizem o estado**: feito (cheio, ✓ e quanto), feito em
  parte (barrinha), agora (anel lavanda e o preenchimento andando com o
  relógio, "faltam 25min"), planejado (tracejado), passou sem fechar
  ("passou · fechar?") e não fiz (apagado e riscado). Eventos ficam com
  listras neutras, para não se confundirem com o que conta meta.
- **Estados com cor e texto**, nunca só cor: dívida em pêssego ("+15 pág. que
  ficou de ontem"), meta cumprida em verde ("cumprida").
- **O topo do Hoje** é um céu que muda com a hora: pêssego de manhã, azul à
  tarde, lavanda à noite.
- Opções de seleção continuam com a paleta própria (`--opcao-*`).

## Consequências

- Coluna `cor` em `vira_tempo.grupos` (migração `vira_tempo_cor_dos_grupos`).
- Cores continuam só por token; nada de hex em componente.
- Contraste: texto sempre no tom escuro (claro) ou claro (escuro) do grupo,
  nunca no tom de marca.
