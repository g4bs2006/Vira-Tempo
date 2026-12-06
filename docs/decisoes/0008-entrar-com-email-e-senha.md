# 0008 — Entrar com e-mail e senha; nuvem com cópia local e fila

**Data:** 06/12/2026 · **Situação:** aceita (decisão do Gabriel: "por enquanto sem o Google")

## Contexto

Com o schema `vira_tempo` no ar (0007), o app passa a usar dados reais. Login
com Google pede configurar um cliente OAuth no Google Cloud; o Gabriel quer
deixar isso para depois.

## Decisão

- **Login com e-mail e senha** pelo Supabase Auth (módulo `conta`). O Google
  entra depois, como mais uma forma de entrar na mesma conta.
- **Local-first (0001) do jeito mais simples que funciona:** ao entrar, o app
  baixa o espaço inteiro para uma cópia no aparelho (`localStorage`). Toda
  ação grava na cópia na hora e entra numa **fila** que sobe para o Supabase em
  segundo plano, em ordem, e tenta de novo quando falha ou quando a internet
  volta. A fila sobrevive a recarregar a página. Abrir o app sem internet usa a
  cópia guardada.
- Conflito, por enquanto, é **por linha, vence a última gravação**. A
  resolução por campo (0001) fica para a sincronização de verdade (fase 3).
- **Primeiro uso:** o espaço recebe as receitas do plano (seção 6) com as
  metas sugeridas, num período padrão, sem dados inventados. Até existir o
  onboarding (fase 2), é isso que o usuário ajusta.
- **Modo de exemplo** continua existindo (`VITE_DADOS=exemplo`): sem login, com
  os dados de exemplo em memória. É o que os testes e as capturas usam.
- Sair da conta apaga a cópia do aparelho, a não ser que ainda haja mudanças
  na fila (aí elas esperam a próxima entrada).

## Alternativas descartadas

- **Ler direto do Supabase:** mais simples, mas toda ação esperaria a rede,
  contra a 0001.
- **IndexedDB/Dexie já:** mais robusto para muitos dados; para um espaço
  pessoal o `localStorage` basta por enquanto. Trocar é mexer só em
  `src/shared/infra`.
- **Login anônimo:** zero configuração, mas os dados ficariam presos a um
  navegador.

## Consequências

- No painel do Supabase: deixar `http://localhost:5173/**` (e o endereço
  publicado) em Authentication → URL Configuration → Redirect URLs, para o
  link de confirmação de e-mail voltar ao app. Ou desligar "Confirm email".
- O `localStorage` tem limite de alguns MB; anos de uso pedem IndexedDB.
- Duas abas abertas não se avisam das mudanças uma da outra (cada uma tem a
  sua cópia) até recarregar.
