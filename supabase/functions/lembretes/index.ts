// Lembretes do Vira-Tempo (fase 6): chamada a cada minuto pelo pg_cron.
// Manda o push do próximo bloco e da revisão da noite. Idempotente: cada
// lembrete é marcado como enviado no banco antes de sair, então chamar de
// novo (ou por fora) não repete nada.
// As chaves VAPID moram no schema privado; são geradas na primeira chamada.
import postgres from 'npm:postgres@3.4.5'
import webpush from 'npm:web-push@3.6.7'

const sql = postgres(Deno.env.get('SUPABASE_DB_URL')!, { prepare: false, max: 1 })

async function chaves() {
  const [linha] = await sql`select publica, privada from vira_tempo_privado.chaves_vapid`
  if (linha) return linha as { publica: string; privada: string }
  const novas = webpush.generateVAPIDKeys()
  await sql`insert into vira_tempo_privado.chaves_vapid (publica, privada)
            values (${novas.publicKey}, ${novas.privateKey}) on conflict do nothing`
  const [guardada] = await sql`select publica, privada from vira_tempo_privado.chaves_vapid`
  return guardada as { publica: string; privada: string }
}

Deno.serve(async () => {
  const { publica, privada } = await chaves()
  // contato exigido pelo protocolo; os serviços de push usam só em caso de abuso
  webpush.setVapidDetails(Deno.env.get('VIRA_TEMPO_CONTATO') ?? 'mailto:lembretes@example.com', publica, privada)

  const devidos = await sql`select * from vira_tempo_privado.lembretes_devidos_por_pessoa()`
  let enviados = 0
  let removidos = 0
  if (devidos.length) {
    const espacos = [...new Set(devidos.map((d) => d.espaco_id as string))]
    const inscricoes = await sql`select id, espaco_id, usuario_id, endpoint, p256dh, auth
                                 from vira_tempo.inscricoes_push where espaco_id = any(${espacos}::uuid[])`
    await Promise.all(
      devidos.flatMap((d) =>
        inscricoes
          // cada pessoa recebe só nos próprios aparelhos (decisão 0013)
          .filter((i) => i.espaco_id === d.espaco_id && (!d.usuario_id || i.usuario_id === d.usuario_id))
          .map(async (i) => {
            try {
              await webpush.sendNotification(
                { endpoint: i.endpoint, keys: { p256dh: i.p256dh, auth: i.auth } },
                JSON.stringify({ titulo: d.titulo, corpo: d.corpo, url: d.url, tag: d.chave }),
                { TTL: 600, urgency: 'high' },
              )
              enviados++
            } catch (erro) {
              const status = (erro as { statusCode?: number }).statusCode
              // o aparelho cancelou a inscrição: esquece
              if (status === 404 || status === 410) {
                await sql`delete from vira_tempo.inscricoes_push where id = ${i.id}`
                removidos++
              } else console.error('push falhou', status, (erro as Error).message)
            }
          }),
      ),
    )
  }
  if (new Date().getUTCMinutes() === 0) await sql`select vira_tempo_privado.limpar_enviados()`
  return Response.json({ devidos: devidos.length, enviados, removidos })
})
