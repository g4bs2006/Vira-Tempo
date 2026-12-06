# 0011 — Lembretes por Web Push, enviados pelo servidor

**Situação:** aceita · fase 6

## Contexto

O plano pede lembretes do próximo bloco e da revisão da noite, e diz que
"lembretes confiáveis vêm do servidor". Um aviso marcado só no aparelho não
dispara com o app fechado (o navegador não guarda alarmes de PWA).

## Decisão

- **Web Push padrão (VAPID)**, sem serviço de terceiros. Cada aparelho que
  aceita notificações guarda a inscrição em `vira_tempo.inscricoes_push`.
- **Preferências por espaço** em `vira_tempo.lembretes` (antes de cada bloco,
  quanto antes; virar a ampulheta, a que horas). Sincronizam como as outras
  tabelas: mudar não espera a rede.
- **Quem envia:** a função de borda `lembretes`, chamada a cada minuto pelo
  `pg_cron` (com `pg_net`). Ela pede ao banco os lembretes devidos
  (`vira_tempo_privado.lembretes_devidos`), que já os marca como enviados — o
  mesmo lembrete nunca sai duas vezes, mesmo se a função for chamada de novo.
  Inscrições que o navegador recusou (404/410) são apagadas.
- **Chaves VAPID** geradas pela própria função na primeira chamada e guardadas
  num schema que a API não expõe (`vira_tempo_privado`). Nenhum segredo no
  repositório nem nas variáveis do Vercel. A chave pública sai pela RPC
  `vira_tempo.chave_publica_push`.
- **Horários** no fuso `America/Sao_Paulo`; janela de 3 minutos para tolerar
  atraso do agendador.
- O service worker ganha `sw-lembretes.js` (push e clique abrindo o app na
  tela certa: Hoje para blocos, Virar para a noite).

## Consequências

- Sem internet no aparelho o lembrete pode não chegar; o registro nunca
  depende disso (decisão 0001).
- No iPhone, push só funciona com o app instalado na tela de início
  (iOS 16.4+); a tela de Mais explica isso.
- `pg_cron` e `pg_net` foram ligados no projeto PequiDev. O job se chama
  `vira-tempo-lembretes`; para pausar: `select cron.unschedule('vira-tempo-lembretes')`.
- A função não exige login (`verify_jwt = false`): chamá-la por fora só
  envia o que já estava devido, uma vez.
