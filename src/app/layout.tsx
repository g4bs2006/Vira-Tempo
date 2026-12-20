import { AnimatePresence, motion } from 'motion/react'
import { useLocation, useNavigate, useOutlet } from 'react-router'
import { useEffect, useState } from 'react'
import { BarraDoCronometro, usePlanilha } from '@/modules/planilha'
import {
  BarraInferior,
  BarraLateral,
  BotaoFlutuanteRegistrar,
  IndicadorDeSincronizacao,
} from './navegacao'

/** Congela a rota que está saindo durante a animação de saída. */
function RotaCongelada() {
  const outlet = useOutlet()
  const [congelado] = useState(outlet)
  return congelado
}

/** Chave da animação entre telas. Os dias compartilham a mesma tela (a troca de dia anima por dentro). */
function secao(caminho: string) {
  if (caminho.startsWith('/dia')) return '/dia'
  // trocar de mês nas finanças anima por dentro da tela
  if (caminho.startsWith('/financas')) return '/financas'
  return caminho
}

/** Espaço vazio (conta nova): vai para as boas-vindas. */
function useBoasVindasNaPrimeiraVez(pathname: string) {
  const r = usePlanilha()
  const navegar = useNavigate()
  useEffect(() => {
    if (pathname === '/boas-vindas' || pathname.startsWith('/convite')) return
    let vivo = true
    void r.biblioteca.grupos().then((g) => {
      if (vivo && g.length === 0) navegar('/boas-vindas', { replace: true })
    })
    return () => {
      vivo = false
    }
    // só ao abrir o app
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [r])
}

export function Layout() {
  const { pathname } = useLocation()
  useBoasVindasNaPrimeiraVez(pathname)
  const chave = secao(pathname)
  const comRegistrar = chave === '/' || chave === '/dia'
  return (
    <div className="flex min-h-dvh bg-pagina">
      <BarraLateral />
      <main className="min-w-0 flex-1 pt-seguro pb-[calc(96px+env(safe-area-inset-bottom))] md:pb-10">
        <div className="mx-auto w-full max-w-[1240px] px-4 pt-5 md:px-8 md:pt-8">
          <IndicadorDeSincronizacao className="mb-4 md:hidden" />
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={chave}
              // troca de tela: só um esmaecer curto; o movimento fica com o conteúdo
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { duration: 0.16 } }}
              exit={{ opacity: 0, transition: { duration: 0.07 } }}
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
