import { AnimatePresence, motion } from 'motion/react'
import { useLocation, useOutlet } from 'react-router'
import { useState } from 'react'
import { DURACAO, SUAVE } from '@/shared/design-system'
import { BarraDoCronometro } from '@/modules/planilha'
import { BarraInferior, BarraLateral, BotaoFlutuanteRegistrar } from './navegacao'

/** Congela a rota que está saindo durante a animação de saída. */
function RotaCongelada() {
  const outlet = useOutlet()
  const [congelado] = useState(outlet)
  return congelado
}

/** Chave da animação entre telas. Os dias compartilham a mesma tela (a troca de dia anima por dentro). */
function secao(caminho: string) {
  return caminho.startsWith('/dia') ? '/dia' : caminho
}

export function Layout() {
  const { pathname } = useLocation()
  const chave = secao(pathname)
  const comRegistrar = chave === '/' || chave === '/dia'
  return (
    <div className="flex min-h-dvh bg-pagina">
      <BarraLateral />
      <main className="min-w-0 flex-1 pt-seguro pb-[calc(96px+env(safe-area-inset-bottom))] md:pb-10">
        <div className="mx-auto w-full max-w-[1240px] px-4 pt-5 md:px-8 md:pt-8">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={chave}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0, transition: SUAVE }}
              exit={{ opacity: 0, y: -4, transition: { duration: DURACAO.saida } }}
            >
              <RotaCongelada />
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
      <AnimatePresence>{comRegistrar && <BotaoFlutuanteRegistrar key="fab" />}</AnimatePresence>
      <BarraDoCronometro />
      <BarraInferior />
    </div>
  )
}
