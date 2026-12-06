# 0006 — Tudo do shadcn/ui, rico em animação, protótipo só visual

**Data:** 06/12/2026 · **Situação:** aceita (decisões do Gabriel)

## Contexto

O Gabriel quer ver o app funcionando e corrigir o visual antes de usar de
verdade. Também quer que nada pareça "controle padrão do Chrome" e que a
experiência seja reforçada por animação.

## Decisão

1. **Protótipo só visual.** Dados de exemplo em memória, sem Supabase, sem
   banco local e sem login. As telas falam com **interfaces de repositório**;
   o adaptador de exemplo implementa essas interfaces com um atraso simulado
   (para os skeletons aparecerem). Depois, o banco local vira outro adaptador.
2. **Componentes só do shadcn/ui:** Calendar, Popover, Command, Select,
   Drawer, Dialog, Sheet, Table (padrão data-table com TanStack Table),
   Skeleton, Tabs, Tooltip, Sonner etc. Nenhum `<input type="date|time|number">`
   nem `<select>` nativo.
3. **Agenda construída por nós** (dia, 4 dias, semana, mês) com as peças e os
   tokens do shadcn. O shadcn não tem grade de agenda pronta, e uma biblioteca
   como FullCalendar traria visual próprio e limitaria as animações.
4. **Motion** (antigo Framer Motion) para animação:
   - skeleton em todo carregamento, com a forma do conteúdo final;
   - transição entre telas e entre visões da agenda;
   - grupos da planilha abrindo e fechando com animação de largura;
   - itens entrando e saindo de listas (layout animado);
   - indicador da aba ativa deslizando (`layoutId`);
   - "Feito" com resposta visual (marcação, barra de meta avançando);
   - números e anéis de progresso animando até o valor;
   - folhas e diálogos com entrada e saída suaves.
5. **Regras de animação:** micro-interações de 150–250 ms, transições de
   250–400 ms, saída mais rápida que entrada; nada bloqueia o toque;
   `prefers-reduced-motion` desliga o movimento (mantém só opacidade).

## Consequências

- Mais trabalho na agenda, em troca de controle total do visual e da animação.
- As telas não sabem de onde vêm os dados; trocar o adaptador não mexe nelas.
