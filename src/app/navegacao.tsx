import { AnimatePresence, motion } from 'motion/react'
import {
  CloudOffIcon,
  CalendarDaysIcon,
  EllipsisIcon,
  ListTodoIcon,
  PlusIcon,
  SunMediumIcon,
  type LucideIcon,
} from 'lucide-react'
import { NavLink, useLocation } from 'react-router'
import { Ampulheta, Button, MOLA } from '@/shared/design-system'
import { cn } from '@/shared/lib/cn'
import { useEstadoDaSincronizacao } from '@/shared/infra/sincronizacao'
import { useCronometro, useRegistrar } from '@/modules/planilha'

interface Item {
  para: string
  rotulo: string
  icone: LucideIcon
  ativo: (caminho: string) => boolean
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
    para: '/tarefas',
    rotulo: 'Tarefas',
    icone: ListTodoIcon,
    ativo: (c) => c.startsWith('/tarefas'),
  },
  { para: '/mais', rotulo: 'Mais', icone: EllipsisIcon, ativo: (c) => c.startsWith('/mais') },
]

/** Barra lateral do computador. */
export function BarraLateral() {
  const { pathname } = useLocation()
  const registrar = useRegistrar()
  return (
    <aside className="sticky top-0 hidden h-dvh w-[232px] shrink-0 flex-col gap-6 border-r border-linha bg-painel px-3 py-4 md:flex">
      <div className="flex items-center gap-2.5 px-2.5 pt-1">
        <Ampulheta className="size-5 text-texto" />
        <span className="text-[15px] font-medium tracking-tight">Vira-Tempo</span>
      </div>
      <nav aria-label="Principal" className="flex flex-col gap-0.5">
        {ITENS.map((item) => {
          const ativo = item.ativo(pathname)
          return (
            <NavLink
              key={item.para}
              to={item.para}
              className={cn(
                'relative flex h-9 items-center gap-2.5 rounded-md px-2.5 text-sm transition-colors duration-150',
                ativo ? 'text-texto' : 'text-texto-3 hover:bg-hover hover:text-texto-2',
              )}
            >
              {ativo && (
                <motion.span
                  layoutId="nav-lateral"
                  transition={MOLA}
                  className="absolute inset-0 rounded-md bg-selecao"
                />
              )}
              <item.icone className="relative size-4" />
              <span className="relative">{item.rotulo}</span>
            </NavLink>
          )
        })}
      </nav>
      <div className="mt-auto flex flex-col gap-3">
        <IndicadorDeSincronizacao />
        <Button onClick={() => registrar()} className="w-full justify-start gap-2">
          <PlusIcon />
          Registrar
        </Button>
      </div>
    </aside>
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
        {ITENS.map((item) => {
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
