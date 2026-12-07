# Vira-Tempo — regras do repositório

Agenda em que cada dia é uma planilha, com planejado × realizado e saldo de
metas. PWA, funciona sem internet. Plano completo em `docs/plano.md`; decisões
em `docs/decisoes/`. **Leia os dois antes de qualquer trabalho.**

## Como trabalhamos

- **Experiência primeiro** (decisão 0005). Antes de codar uma tela, saiba qual
  jornada do plano (seção 4) ela atende. Se algo ficar difícil de mudar ou
  acrescentar para o usuário, o desenho está errado.
- Conversa, código de domínio, commits e documentação em português.
- Commits no padrão Conventional Commits, em português (`feat: tela hoje`).
- Terminou uma modificação e os testes passam: commit e push direto na `main`
  (vai ao ar pela Vercel), sem esperar pedido.
- Decisão nova ou mudança de rumo: um arquivo novo em `docs/decisoes/NNNN-*.md`.

## Regras que não mudam sem conversar

- **Local-first** (0001): nenhuma ação do usuário espera o servidor.
- **Saldo calculado, nunca guardado** (0002).
- **Campos na biblioteca, períodos escolhem** (0003).
- **Todo dado pertence a um espaço** (0004).
- **Telas falam com interfaces de repositório**, nunca com a fonte de dados
  direto. Hoje a fonte é de exemplo, em memória (0006).
- Excluir não pede confirmação: some e mostra **Desfazer**.

## Interface

- Visual Notion com a marca em **lavanda** e **uma cor pastel por grupo**
  (decisão 0012): blocos, ícones e gráficos na cor do grupo; estados sempre com
  texto ou ícone além da cor. Peso 400. Claro e escuro.
- Cores só por token. Nada de hex solto em componente.
- Nenhum controle nativo do navegador para data, horário, número ou lista.
  Componentes só do **shadcn/ui**; a agenda é construída sobre ele (0006).
- **Rico em animação** com Motion: skeleton em todo carregamento, transições,
  listas e grupos animados. Respeitar `prefers-reduced-motion` (0006).
- Celular: alvo de toque ≥ 40px, respeitar `safe-area`, formulário em folha de baixo.
- A planilha é a visão do computador; no celular, o dia vira cartões.

## Datas

Fuso `America/Sao_Paulo`; dia sem hora é `AAAA-MM-DD`; semana começa no
domingo. Nunca `new Date('AAAA-MM-DD')`.
