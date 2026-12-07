import { AnimatePresence, motion } from 'motion/react'
import { CheckIcon, PencilIcon, XIcon, RotateCcwIcon } from 'lucide-react'
import { Button, Tooltip, TooltipContent, TooltipTrigger, RAPIDO } from '@/shared/design-system'
import { cn } from '@/shared/lib/cn'
import { useEhCelular } from '@/shared/lib/use-eh-celular'
import type { Entrada, EstadoEntrada } from '../domain/tipos'
import { useFecharBloco } from './fechar-bloco'
import { BotaoComecar } from './cronometro'

/** Planejada: contorno. Realizada: preenchida. Não feita: riscada. */
export function MarcadorEstado({
  estado,
  className,
}: {
  estado: EstadoEntrada
  className?: string
}) {
  return (
    <span
      className={cn(
        'relative grid size-[18px] shrink-0 place-items-center rounded-full transition-colors duration-200',
        estado === 'planejada' && 'border-[1.5px] border-dashed border-texto-4',
        estado === 'realizada' && 'bg-acao text-acao-texto',
        estado === 'naofeita' && 'border-[1.5px] border-linha-2 text-texto-4',
        className,
      )}
      aria-label={
        estado === 'planejada' ? 'Planejada' : estado === 'realizada' ? 'Feita' : 'Não feita'
      }
      role="img"
    >
      <AnimatePresence initial={false}>
        {estado === 'realizada' && (
          <motion.span
            key="ok"
            initial={{ scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.4, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 600, damping: 26 }}
          >
            <CheckIcon className="size-3" strokeWidth={3} />
          </motion.span>
        )}
        {estado === 'naofeita' && (
          <motion.span
            key="x"
            initial={{ scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={RAPIDO}
          >
            <XIcon className="size-3" strokeWidth={2.5} />
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  )
}

/** Feito, Ajustar e Não fiz de uma entrada planejada. */
export function BotoesFecharBloco({
  entrada,
  variante = 'texto',
  className,
}: {
  entrada: Entrada
  variante?: 'texto' | 'icone'
  className?: string
}) {
  const { feito, ajustar, naoFiz, reabrir } = useFecharBloco()
  const celular = useEhCelular()
  // fechado por engano: um toque volta a ser planejado
  if (entrada.estado !== 'planejada') {
    if (variante === 'icone')
      return (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Reabrir"
              onClick={() => reabrir(entrada)}
              className={cn(
                'size-7 text-texto-4 opacity-0 transition-opacity group-hover/linha:opacity-100 focus-visible:opacity-100',
                className,
              )}
            >
              <RotateCcwIcon />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Reabrir (voltar a planejado)</TooltipContent>
        </Tooltip>
      )
    return (
      <Button
        variant="ghost"
        size="sm"
        onClick={() => reabrir(entrada)}
        className={cn('w-fit gap-1.5 px-2 text-texto-3', className)}
      >
        <RotateCcwIcon />
        Reabrir
      </Button>
    )
  }
  if (variante === 'icone') {
    const botao = (rotulo: string, icone: React.ReactNode, f: () => void, destaque?: boolean) => (
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={rotulo}
            onClick={f}
            className={cn('size-7', destaque && 'text-texto hover:bg-acao hover:text-acao-texto')}
          >
            {icone}
          </Button>
        </TooltipTrigger>
        <TooltipContent>{rotulo}</TooltipContent>
      </Tooltip>
    )
    if (entrada.cronometroDesde)
      return (
        <div className={cn('flex items-center', className)}>
          <BotaoComecar alvo={{ entrada }} variante="icone" />
        </div>
      )
    return (
      <div className={cn('flex items-center gap-0.5', className)}>
        <BotaoComecar alvo={{ entrada }} variante="icone" />
        {botao('Feito', <CheckIcon />, () => feito(entrada), true)}
        {botao('Ajustar', <PencilIcon />, () => ajustar(entrada))}
        {botao('Não fiz', <XIcon />, () => naoFiz(entrada))}
      </div>
    )
  }
  // Rodando: o que importa é parar (o tempo vira o realizado).
  if (entrada.cronometroDesde) return <BotaoComecar alvo={{ entrada }} className={className} />
  return (
    <div className={cn('flex flex-wrap items-center gap-1.5', className)}>
      <BotaoComecar alvo={{ entrada }} variante={celular ? 'compacto' : 'texto'} />
      <Button size="sm" onClick={() => feito(entrada)} className="h-9 gap-1.5 px-3.5 md:h-8">
        <CheckIcon />
        Feito
      </Button>
      <Button size="sm" variant="outline" onClick={() => ajustar(entrada)} className="h-9 md:h-8">
        Ajustar
      </Button>
      <Button size="sm" variant="ghost" onClick={() => naoFiz(entrada)} className="h-9 md:h-8">
        Não fiz
      </Button>
    </div>
  )
}
