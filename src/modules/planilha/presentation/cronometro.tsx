import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { PlayIcon, SquareIcon, XIcon } from 'lucide-react'
import { toast } from 'sonner'
import { Button, Tooltip, TooltipContent, TooltipTrigger, MOLA } from '@/shared/design-system'
import { cn } from '@/shared/lib/cn'
import { useConsulta } from '@/shared/lib/use-consulta'
import {
  comecarCronometro,
  descartarCronometro,
  lerCronometro,
  pararCronometro,
  type CronometroRodando,
} from '../application/cronometro'
import { voltarEntrada } from '../application/casos'
import { textoDoCronometro } from '../domain/cronometro'
import type { Entrada, Id } from '../domain/tipos'
import { useAssinaturasPlanilha, usePlanilha } from './contexto'
import { IconeGrupo } from './icones'

interface ValorCronometro {
  rodando: CronometroRodando | null
  comecar: (alvo: { entrada: Entrada } | { grupoId: Id }) => void
  parar: () => void
  descartar: () => void
}

const Contexto = createContext<ValorCronometro | null>(null)

export function useCronometro(): ValorCronometro {
  const v = useContext(Contexto)
  if (!v) throw new Error('useCronometro fora do CronometroProvider')
  return v
}

/** Relógio que anda a cada segundo enquanto `ligado`. */
function useAgora(ligado: boolean) {
  const [agora, setAgora] = useState(() => Date.now())
  useEffect(() => {
    if (!ligado) return
    const t = setInterval(() => setAgora(Date.now()), 1000)
    return () => clearInterval(t)
  }, [ligado])
  return agora
}

export function CronometroProvider({ children }: { children: ReactNode }) {
  const r = usePlanilha()
  const assinaturas = useAssinaturasPlanilha()
  const { dados } = useConsulta(() => lerCronometro(r), ['cronometro'], assinaturas)
  const rodando = dados ?? null
  const valor = useMemo<ValorCronometro>(
    () => ({
      rodando,
      comecar: (alvo) => void comecarCronometro(r, alvo),
      parar: () => {
        if (!rodando) return
        void pararCronometro(r, rodando.entrada).then((anterior) =>
          toast(`${rodando.grupo.nome} registrado`, {
            action: { label: 'Desfazer', onClick: () => void voltarEntrada(r, anterior) },
          }),
        )
      },
      descartar: () => {
        if (!rodando) return
        const e = rodando.entrada
        void descartarCronometro(r, e).then(() =>
          toast('Cronômetro descartado', {
            action: {
              label: 'Desfazer',
              onClick: () => void voltarEntrada(r, { ...e, excluida: false }),
            },
          }),
        )
      },
    }),
    [r, rodando],
  )
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}

/** A barra que acompanha o tempo em todas as telas enquanto o cronômetro roda. */
export function BarraDoCronometro() {
  const { rodando, parar, descartar } = useCronometro()
  const agora = useAgora(!!rodando)
  return (
    <AnimatePresence>
      {rodando && (
        <motion.div
          key="cronometro"
          role="timer"
          aria-label={`Cronômetro de ${rodando.grupo.nome}`}
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1, transition: MOLA }}
          exit={{ opacity: 0, y: 16, transition: { duration: 0.16 } }}
          className="fixed inset-x-4 bottom-[calc(76px+env(safe-area-inset-bottom))] z-40 flex items-center gap-3 rounded-2xl bg-acao py-2 pr-2 pl-4 text-acao-texto shadow-[0_12px_36px_-10px_rgb(0_0_0/0.5)] md:inset-x-auto md:right-6 md:bottom-6 md:w-[360px]"
        >
          <span className="relative grid size-2.5 place-items-center" aria-hidden>
            <motion.span
              className="absolute size-2.5 rounded-full bg-ok"
              animate={{ scale: [1, 1.9, 1], opacity: [0.7, 0, 0.7] }}
              transition={{ duration: 1.6, repeat: Infinity, ease: 'easeOut' }}
            />
            <span className="size-2 rounded-full bg-ok" />
          </span>
          <IconeGrupo icone={rodando.grupo.icone} className="text-acao-texto/70" />
          <span className="min-w-0 flex-1 truncate text-sm">{rodando.grupo.nome}</span>
          <span className="numeros text-lg tabular-nums">
            {textoDoCronometro(rodando.entrada.cronometroDesde ?? agora, agora)}
          </span>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Descartar"
                onClick={descartar}
                className="text-acao-texto/60 hover:bg-acao-texto/10 hover:text-acao-texto"
              >
                <XIcon />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Descartar</TooltipContent>
          </Tooltip>
          <Button
            onClick={parar}
            className="h-10 gap-1.5 bg-acao-texto px-4 text-acao hover:bg-acao-texto/90"
          >
            <SquareIcon className="size-3.5 fill-current" />
            Parar
          </Button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/** "Começar" num bloco ou num grupo; vira o tempo correndo se é este que está rodando. */
export function BotaoComecar({
  alvo,
  variante = 'texto',
  className,
  rotulo = 'Começar',
}: {
  rotulo?: string
  alvo: { entrada: Entrada } | { grupoId: Id }
  /** icone: discreto (planilha); compacto: ícone com contorno, do tamanho dos outros botões (celular). */
  variante?: 'texto' | 'icone' | 'compacto'
  className?: string
}) {
  const { rodando, comecar, parar } = useCronometro()
  const esteRodando = !!rodando && 'entrada' in alvo && rodando.entrada.id === alvo.entrada.id
  const agora = useAgora(esteRodando)
  if (esteRodando) {
    return (
      <Button
        size="sm"
        onClick={parar}
        className={cn('h-9 gap-1.5 md:h-8', variante === 'icone' && 'h-7 px-2', className)}
        aria-label="Parar o cronômetro"
      >
        <SquareIcon className="size-3 fill-current" />
        <span className="numeros tabular-nums">
          {textoDoCronometro(rodando.entrada.cronometroDesde ?? agora, agora)}
        </span>
      </Button>
    )
  }
  if (variante === 'compacto')
    return (
      <Button
        variant="outline"
        size="icon"
        aria-label={rotulo}
        onClick={() => comecar(alvo)}
        className={cn('size-9', className)}
      >
        <PlayIcon className="size-3.5 fill-current" />
      </Button>
    )
  if (variante === 'icone')
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={rotulo}
            onClick={() => comecar(alvo)}
            className={cn('size-7', className)}
          >
            <PlayIcon />
          </Button>
        </TooltipTrigger>
        <TooltipContent>{rotulo}</TooltipContent>
      </Tooltip>
    )
  return (
    <Button
      size="sm"
      variant="outline"
      aria-label={rotulo}
      onClick={() => comecar(alvo)}
      className={cn('h-9 gap-1.5 md:h-8', className)}
    >
      <PlayIcon className="size-3.5 fill-current" />
      Começar
    </Button>
  )
}
