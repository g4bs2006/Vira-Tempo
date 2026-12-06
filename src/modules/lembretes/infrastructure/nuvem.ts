import type { Fila } from '@/shared/infra/fila'
import type { ClienteNuvem, Linha } from '@/shared/infra/nuvem'
import { supabase } from '@/shared/infra/supabase'
import { criarTabelaSincronizada } from '@/shared/infra/tabela-sincronizada'
import { novoId } from '@/shared/lib/id'
import type {
  EstadoDoAparelho,
  Notificador,
  RepositorioLembretes,
} from '../application/repositorio'
import { lembretesPadrao, type Lembretes } from '../domain/lembretes'

const linhas = {
  deLinha: (l: Linha): Lembretes => ({
    id: String(l.id),
    espacoId: String(l.espaco_id),
    proximoBloco: Boolean(l.proximo_bloco),
    antecedencia: Number(l.antecedencia),
    revisaoNoite: Boolean(l.revisao_noite),
    horaRevisao: Number(l.hora_revisao),
  }),
  paraLinha: (l: Lembretes): Linha => ({
    id: l.id,
    espaco_id: l.espacoId,
    proximo_bloco: l.proximoBloco,
    antecedencia: l.antecedencia,
    revisao_noite: l.revisaoNoite,
    hora_revisao: l.horaRevisao,
  }),
}

/** Preferências na nuvem, com cópia local e fila como as outras tabelas. */
export async function criarRepositorioLembretesNuvem(
  cliente: ClienteNuvem,
  espacoId: string,
  fila: Fila,
): Promise<RepositorioLembretes> {
  const t = criarTabelaSincronizada({ tabela: 'lembretes', espacoId, cliente, fila, ...linhas })
  await t.carregar()
  // uma linha por espaço: até existir, vale o padrão (com id já escolhido)
  const padrao = lembretesPadrao(espacoId, novoId())
  const atual = () => t.todos()[0] ?? padrao
  return {
    assinar: t.assinar,
    lembretes: async () => ({ ...atual() }),
    salvar: async (l) => t.salvar({ ...l, id: atual().id, espacoId }),
  }
}

function chaveEmBytes(base64: string): Uint8Array<ArrayBuffer> {
  const b = (base64 + '='.repeat((4 - (base64.length % 4)) % 4))
    .replace(/-/g, '+')
    .replace(/_/g, '/')
  const bruto = atob(b)
  const bytes = new Uint8Array(new ArrayBuffer(bruto.length))
  for (let i = 0; i < bruto.length; i++) bytes[i] = bruto.charCodeAt(i)
  return bytes
}

function emBase64(buf: ArrayBuffer | null): string {
  if (!buf) return ''
  return btoa(String.fromCharCode(...new Uint8Array(buf)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
}

const temSuporte = () =>
  typeof window !== 'undefined' &&
  'serviceWorker' in navigator &&
  'PushManager' in window &&
  'Notification' in window

/** iPhone e iPad só recebem push com o app instalado na tela de início. */
const precisaInstalar = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) &&
  !window.matchMedia('(display-mode: standalone)').matches

async function registro(): Promise<ServiceWorkerRegistration | null> {
  const pronto = navigator.serviceWorker.ready
  const limite = new Promise<null>((r) => setTimeout(() => r(null), 4000))
  return Promise.race([pronto, limite])
}

/** Web Push: inscreve este aparelho e guarda a inscrição no servidor. */
export function criarNotificadorNuvem(espacoId: string): Notificador {
  const sb = supabase()
  async function estado(): Promise<EstadoDoAparelho> {
    if (!temSuporte()) return precisaInstalar() ? 'precisa-instalar' : 'sem-suporte'
    if (Notification.permission === 'denied') return 'negado'
    const reg = await registro()
    if (!reg) return 'sem-suporte'
    const inscricao = await reg.pushManager.getSubscription()
    return inscricao && Notification.permission === 'granted' ? 'ligado' : 'desligado'
  }
  async function chavePublica(): Promise<string | null> {
    const { data } = await sb.rpc('chave_publica_push')
    if (data) return data as string
    // primeira vez no servidor: a função de lembretes gera as chaves
    await sb.functions.invoke('lembretes', { body: {} })
    const de_novo = await sb.rpc('chave_publica_push')
    return (de_novo.data as string | null) ?? null
  }
  return {
    estado,
    async ligar() {
      if (!temSuporte()) return precisaInstalar() ? 'precisa-instalar' : 'sem-suporte'
      const permissao = await Notification.requestPermission()
      if (permissao !== 'granted') return permissao === 'denied' ? 'negado' : 'desligado'
      try {
        const reg = await registro()
        const chave = await chavePublica()
        if (!reg || !chave) return 'erro'
        const inscricao =
          (await reg.pushManager.getSubscription()) ??
          (await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: chaveEmBytes(chave),
          }))
        const { error } = await sb.from('inscricoes_push').upsert(
          {
            espaco_id: espacoId,
            endpoint: inscricao.endpoint,
            p256dh: emBase64(inscricao.getKey('p256dh')),
            auth: emBase64(inscricao.getKey('auth')),
            aparelho: navigator.userAgent.slice(0, 200),
          },
          { onConflict: 'endpoint' },
        )
        if (error) return 'erro'
        return 'ligado'
      } catch {
        return 'erro'
      }
    },
    async desligar() {
      const reg = await registro()
      const inscricao = await reg?.pushManager.getSubscription()
      if (!inscricao) return
      await sb.from('inscricoes_push').delete().eq('endpoint', inscricao.endpoint)
      await inscricao.unsubscribe()
    },
  }
}
