import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { BellIcon, BellOffIcon, ShareIcon } from 'lucide-react'
import { toast } from 'sonner'
import {
  Button,
  FILHO_DA_CASCATA,
  SeletorHorario,
  Skeleton,
  Switch,
  ToggleGroup,
  ToggleGroupItem,
} from '@/shared/design-system'
import { formatarHorario } from '@/shared/lib/horario'
import { useConsulta } from '@/shared/lib/use-consulta'
import type { EstadoDoAparelho } from '../application/repositorio'
import { ANTECEDENCIAS, textoDaAntecedencia, type Lembretes } from '../domain/lembretes'
import { useLembretes } from './contexto'

const TEXTO_DO_APARELHO: Record<EstadoDoAparelho, string> = {
  ligado: 'Este aparelho recebe os lembretes.',
  desligado: 'As notificações estão desligadas neste aparelho.',
  negado: 'O navegador bloqueou as notificações. Libere nas permissões do site e volte aqui.',
  'precisa-instalar':
    'No iPhone, adicione o Vira-Tempo à tela de início (Compartilhar → Adicionar à Tela de Início) e ligue por lá.',
  'sem-suporte': 'Este navegador não recebe notificações.',
}

/** Lembretes: push do próximo bloco e da revisão da noite (fase 6). */
export function SecaoLembretes() {
  const { repositorio, notificador } = useLembretes()
  const { dados } = useConsulta(() => repositorio.lembretes(), [], repositorio.assinar)
  const [aparelho, setAparelho] = useState<EstadoDoAparelho | null>(null)
  const [ligando, setLigando] = useState(false)

  useEffect(() => {
    let vivo = true
    void notificador.estado().then((e) => vivo && setAparelho(e))
    return () => {
      vivo = false
    }
  }, [notificador])

  const ligarAparelho = useCallback(async () => {
    setLigando(true)
    const r = await notificador.ligar()
    setLigando(false)
    if (r === 'erro') {
      toast('Não deu para ligar as notificações agora. Confira a internet.')
      return false
    }
    setAparelho(r)
    return r === 'ligado'
  }, [notificador])

  const mudar = async (parte: Partial<Lembretes>) => {
    if (!dados) return
    await repositorio.salvar({ ...dados, ...parte })
    // ligou um lembrete com o aparelho desligado: já pede a permissão
    const ligouAlgo = parte.proximoBloco === true || parte.revisaoNoite === true
    if (ligouAlgo && aparelho === 'desligado') await ligarAparelho()
  }

  return (
    <motion.section
      variants={FILHO_DA_CASCATA}
      aria-labelledby="titulo-lembretes"
      className="flex flex-col gap-4 rounded-xl border border-linha bg-cartao p-4"
    >
      <div className="flex flex-col gap-0.5">
        <h2 id="titulo-lembretes" className="text-[15px]">
          Lembretes
        </h2>
        <p className="text-[13px] text-texto-3">Avisos no aparelho, mesmo com o app fechado.</p>
      </div>

      {!dados || !aparelho ? (
        <div aria-busy className="flex flex-col gap-3">
          <Skeleton className="h-10" />
          <Skeleton className="h-10" />
        </div>
      ) : (
        <>
          <div className="flex items-center gap-3 rounded-lg bg-painel px-3 py-2.5">
            {aparelho === 'ligado' ? (
              <BellIcon className="size-4 shrink-0 text-texto-3" />
            ) : aparelho === 'precisa-instalar' ? (
              <ShareIcon className="size-4 shrink-0 text-texto-3" />
            ) : (
              <BellOffIcon className="size-4 shrink-0 text-texto-3" />
            )}
            <p className="flex-1 text-[13px] text-texto-2" data-testid="estado-aparelho">
              {TEXTO_DO_APARELHO[aparelho]}
            </p>
            {aparelho === 'desligado' && (
              <Button size="sm" onClick={() => void ligarAparelho()} disabled={ligando}>
                {ligando ? 'Ligando…' : 'Ligar'}
              </Button>
            )}
            {aparelho === 'ligado' && (
              <Button
                size="sm"
                variant="ghost"
                onClick={async () => {
                  await notificador.desligar()
                  setAparelho(await notificador.estado())
                }}
              >
                Desligar
              </Button>
            )}
          </div>

          <div className="flex flex-col gap-3">
            <label className="flex min-h-10 items-center gap-3">
              <span className="flex flex-1 flex-col">
                <span className="text-sm">Antes de cada bloco</span>
                <span className="text-[13px] text-texto-3">
                  {dados.proximoBloco
                    ? `O que vem a seguir, ${textoDaAntecedencia(dados.antecedencia)}`
                    : 'O que vem a seguir na agenda de hoje'}
                </span>
              </span>
              <Switch
                checked={dados.proximoBloco}
                onCheckedChange={(v) => void mudar({ proximoBloco: v })}
                aria-label="Lembrar antes de cada bloco"
              />
            </label>
            <AnimatePresence initial={false}>
              {dados.proximoBloco && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <ToggleGroup
                    type="single"
                    value={String(dados.antecedencia)}
                    onValueChange={(v) => v && void mudar({ antecedencia: Number(v) })}
                    aria-label="Quanto antes"
                    className="w-full sm:w-fit"
                  >
                    {ANTECEDENCIAS.map((m) => (
                      <ToggleGroupItem
                        key={m}
                        value={String(m)}
                        className="h-10 flex-1 px-1.5 text-[13px] whitespace-nowrap data-[state=on]:bg-cartao data-[state=on]:shadow-[0_1px_2px_rgb(0_0_0/0.08),0_0_0_1px_var(--linha)] sm:flex-none sm:px-3"
                      >
                        {m === 0 ? 'Na hora' : `${m} min`}
                      </ToggleGroupItem>
                    ))}
                  </ToggleGroup>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="flex min-h-10 items-center gap-3">
              <label htmlFor="lembrete-noite" className="flex flex-1 flex-col">
                <span className="text-sm">Virar a ampulheta</span>
                <span className="text-[13px] text-texto-3">
                  {dados.revisaoNoite
                    ? `Todo dia às ${formatarHorario(dados.horaRevisao)}`
                    : 'Um convite à noite para fechar o dia'}
                </span>
              </label>
              {dados.revisaoNoite && (
                <SeletorHorario
                  valor={dados.horaRevisao}
                  aoMudar={(m) => m != null && void mudar({ horaRevisao: m })}
                  className="w-24"
                />
              )}
              <Switch
                id="lembrete-noite"
                checked={dados.revisaoNoite}
                onCheckedChange={(v) => void mudar({ revisaoNoite: v })}
                aria-label="Lembrar de virar a ampulheta"
              />
            </div>
          </div>
        </>
      )}
    </motion.section>
  )
}
