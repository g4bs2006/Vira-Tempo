import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  CloudOffIcon,
  CalendarDaysIcon,
  EllipsisIcon,
  ListTodoIcon,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
  PlusIcon,
  SunMediumIcon,
  TableIcon,
  WalletIcon,
  type LucideIcon,
} from 'lucide-react'
import { NavLink, useLocation } from 'react-router'
import {
  Ampulheta,
  Button,
  MOLA,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/shared/design-system'
import { cn } from '@/shared/lib/cn'
import { useEstadoDaSincronizacao } from '@/shared/infra/sincronizacao'
import { SeletorDeEspaco } from '@/modules/espacos'
import { useCronometro, useRegistrar } from '@/modules/planilha'

interface Item {
  para: string
  rotulo: string
  icone: LucideIcon
  ativo: (caminho: string) => boolean
  /** Só na barra lateral; no celular fica em Mais. */
  soComputador?: boolean
}

export const ITENS: Item[] = [
  { para: '/', rotulo: 'Hoje', icone: SunMediumIcon, ativo: (c) => c === '/' },
  // O Dia pertence à Agenda: clicar no dia da agenda abre a planilha dele.
  {
    para: '/agenda',
    rotulo: 'Agenda',
    icone: CalendarDaysIcon,
    ativo: (c) => c.startsWith('/agenda') || c.startsWith('/dia'),
  },
  {
    para: '/financas',
    rotulo: 'Finanças',
    icone: WalletIcon,
    ativo: (c) => c.startsWith('/financas'),
  },
  {
    para: '/planilhas',
    rotulo: 'Planilhas',
    icone: TableIcon,
    ativo: (c) => c.startsWith('/planilhas'),
    soComputador: true,
  },
  {
    para: '/tarefas',
    rotulo: 'Tarefas',
    icone: ListTodoIcon,
    ativo: (c) => c.startsWith('/tarefas'),
  },
  { para: '/mais', rotulo: 'Mais', icone: EllipsisIcon, ativo: (c) => c.startsWith('/mais') },
]

const CHAVE_RECOLHIDA = 'vira-tempo:barra-recolhida'

function lerRecolhida() {
  try {
    return localStorage.getItem(CHAVE_RECOLHIDA) === '1'
  } catch {
    return false
  }
}

const ATALHO =
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘B' : 'Ctrl+B'

/** Com a barra recolhida, o nome aparece ao passar o mouse. */
function Dica({
  ligada,
  texto,
  children,
}: {
  ligada: boolean
  texto: string
  children: React.ReactElement
}) {
  if (!ligada) return children
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="right">{texto}</TooltipContent>
    </Tooltip>
  )
}

/** Barra lateral do computador. Ctrl+B (⌘B no Mac) recolhe e abre. */
export function BarraLateral() {
  const { pathname } = useLocation()
  const registrar = useRegistrar()
  const [recolhida, setRecolhida] = useState(lerRecolhida)
  const alternar = useCallback(() => {
    setRecolhida((r) => {
      try {
        localStorage.setItem(CHAVE_RECOLHIDA, r ? '0' : '1')
      } catch {
        /* sem armazenamento: vale só nesta visita */
      }
      return !r
    })
  }, [])
  useEffect(() => {
    const aoTeclar = (ev: KeyboardEvent) => {
      if (!(ev.ctrlKey || ev.metaKey) || ev.altKey || ev.shiftKey || ev.key.toLowerCase() !== 'b')
        return
      // texto rico usa Ctrl+B para negrito
      if ((ev.target as HTMLElement | null)?.isContentEditable) return
      ev.preventDefault()
      alternar()
    }
    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
  }, [alternar])
  return (
    <motion.aside
      data-recolhida={recolhida}
      initial={false}
      animate={{ width: recolhida ? 64 : 232 }}
      transition={MOLA}
      className="sticky top-0 hidden h-dvh shrink-0 flex-col gap-6 overflow-hidden border-r border-linha bg-painel px-3 py-4 md:flex"
    >
      <div className={cn('flex items-center gap-2.5 pt-1', recolhida ? 'flex-col px-0' : 'px-2.5')}>
        <Ampulheta className="size-5 shrink-0 text-acao" />
        {!recolhida && (
          <span className="flex-1 truncate text-[15px] font-medium tracking-tight">Vira-Tempo</span>
        )}
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={alternar}
              aria-label={
                recolhida
                  ? `Abrir a barra lateral (${ATALHO})`
                  : `Recolher a barra lateral (${ATALHO})`
              }
              aria-expanded={!recolhida}
              className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-md text-texto-4 transition-colors hover:bg-hover hover:text-texto-2"
            >
              {recolhida ? (
                <PanelLeftOpenIcon className="size-4" />
              ) : (
                <PanelLeftCloseIcon className="size-4" />
              )}
            </button>
          </TooltipTrigger>
          <TooltipContent side="right">
            {recolhida ? 'Abrir' : 'Recolher'} · {ATALHO}
          </TooltipContent>
        </Tooltip>
      </div>
      <SeletorDeEspaco compacto={recolhida} />
      <nav aria-label="Principal" className="-mt-3 flex flex-col gap-0.5">
        {ITENS.map((item) => {
          const ativo = item.ativo(pathname)
          return (
            <Dica key={item.para} ligada={recolhida} texto={item.rotulo}>
              <NavLink
                to={item.para}
                aria-label={recolhida ? item.rotulo : undefined}
                className={cn(
                  'relative flex h-9 items-center gap-2.5 rounded-md px-2.5 text-sm transition-colors duration-150',
                  ativo
                    ? 'text-acao-suave-texto'
                    : 'text-texto-3 hover:bg-hover hover:text-texto-2',
                )}
              >
                {ativo && (
                  <motion.span
                    layoutId="nav-lateral"
                    transition={MOLA}
                    className="absolute inset-0 rounded-md bg-acao-suave"
                  />
                )}
                <item.icone className="relative size-4 shrink-0" />
                {!recolhida && <span className="relative truncate">{item.rotulo}</span>}
              </NavLink>
            </Dica>
          )
        })}
      </nav>
      <div className="mt-auto flex flex-col gap-3">
        {!recolhida && <IndicadorDeSincronizacao />}
        <Dica ligada={recolhida} texto="Registrar">
          <Button
            onClick={() => registrar()}
            aria-label={recolhida ? 'Registrar' : undefined}
            className={cn('w-full gap-2', recolhida ? 'justify-center px-0' : 'justify-start')}
          >
            <PlusIcon />
            {!recolhida && 'Registrar'}
          </Button>
        </Dica>
      </div>
    </motion.aside>
  )
}

/** Barra inferior do celular. */
export function BarraInferior() {
  const { pathname } = useLocation()
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-linha bg-painel/90 pb-seguro backdrop-blur-xl md:hidden"
    >
      <div className="mx-auto flex h-16 max-w-md items-stretch px-2">
        {ITENS.filter((i) => !i.soComputador).map((item) => {
          const ativo = item.ativo(pathname)
          return (
            <NavLink
              key={item.para}
              to={item.para}
              className={cn(
                'relative flex flex-1 flex-col items-center justify-center gap-1 text-[11px] transition-colors',
                ativo ? 'text-texto' : 'text-texto-4',
              )}
            >
              <span className="relative grid h-7 w-14 place-items-center">
                {ativo && (
                  <motion.span
                    layoutId="nav-inferior"
                    transition={MOLA}
                    className="absolute inset-0 rounded-full bg-selecao"
                  />
                )}
                <item.icone className="relative size-[18px]" />
              </span>
              {item.rotulo}
            </NavLink>
          )
        })}
      </div>
    </nav>
  )
}

/** "+ Registrar" flutuante no celular. */
export function BotaoFlutuanteRegistrar() {
  const registrar = useRegistrar()
  const { pathname } = useLocation()
  // com o cronômetro rodando, o botão sobe para não cobrir a barra dele
  const rodando = !!useCronometro().rodando
  const dia = pathname.startsWith('/dia/') ? pathname.slice(5) : undefined
  return (
    <motion.div
      initial={{ scale: 0.6, opacity: 0 }}
      animate={{
        scale: 1,
        opacity: 1,
        transition: { type: 'spring', stiffness: 400, damping: 26, delay: 0.1 },
      }}
      exit={{ scale: 0.6, opacity: 0, transition: { duration: 0.15 } }}
      className={cn(
        'fixed right-4 z-30 transition-[bottom] duration-300 md:hidden',
        rodando
          ? 'bottom-[calc(144px+env(safe-area-inset-bottom))]'
          : 'bottom-[calc(76px+env(safe-area-inset-bottom))]',
      )}
    >
      <Button
        size="lg"
        onClick={() => registrar({ dia })}
        className="h-14 rounded-full px-5 shadow-[0_10px_30px_-8px_rgb(0_0_0/0.45)]"
      >
        <PlusIcon />
        Registrar
      </Button>
    </motion.div>
  )
}

/**
 * Aparece só quando importa: sem internet ou com mudanças que não conseguiram
 * subir. Tudo continua funcionando; é só um aviso (decisão 0001).
 */
export function IndicadorDeSincronizacao({ className }: { className?: string }) {
  const { estado, pendentes } = useEstadoDaSincronizacao()
  const visivel = estado === 'sem-internet' || estado === 'com-erro'
  return (
    <AnimatePresence>
      {visivel && (
        <motion.div
          role="status"
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          className={cn(
            'flex items-center gap-2 rounded-lg bg-atencao/15 px-3 py-2 text-[13px] text-texto-2',
            className,
          )}
        >
          <CloudOffIcon className="size-4 shrink-0 text-atencao" />
          <span>
            {estado === 'sem-internet' ? 'Sem internet' : 'Não deu para salvar na nuvem'}
            {pendentes > 0 &&
              ` · ${pendentes} ${pendentes === 1 ? 'mudança guardada' : 'mudanças guardadas'} no aparelho`}
          </span>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
