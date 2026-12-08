import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Link } from 'react-router'
import { ChevronRightIcon } from 'lucide-react'
import {
  formatarQuantidade,
  classeDaCor,
  IconeGrupo,
  lerSeries,
  useAssinaturasPlanilha,
  usePlanilha,
  type MetaComSerie,
} from '@/modules/planilha'
import {
  CASCATA,
  FILHO_DA_CASCATA,
  Skeleton,
  ToggleGroup,
  ToggleGroupItem,
} from '@/shared/design-system'
import { hoje as hojeSP, inicioDaSemana, somarDias } from '@/shared/lib/datas'
import { useConsulta } from '@/shared/lib/use-consulta'
import { cn } from '@/shared/lib/cn'
import { GraficoPlanejadoRealizado } from './grafico-planejado-realizado'
import { GraficoSaldo } from './grafico-saldo'

const ALCANCES = [
  { valor: '14', rotulo: '2 semanas', dias: 14 },
  { valor: '56', rotulo: '8 semanas', dias: 56 },
  { valor: '182', rotulo: '6 meses', dias: 182 },
] as const

function chaveDe(m: MetaComSerie) {
  return `${m.meta.nome}:${m.meta.campoId}`
}

/** Gráficos: planejado × realizado e o saldo no tempo, uma meta por vez. */
export function TelaGraficos() {
  const r = usePlanilha()
  const assinaturas = useAssinaturasPlanilha()
  const hoje = hojeSP()
  const [alcance, setAlcance] = useState<(typeof ALCANCES)[number]['valor']>('14')
  const dias = ALCANCES.find((a) => a.valor === alcance)!.dias
  const ate = somarDias(inicioDaSemana(hoje), 6)
  const de = somarDias(ate, -dias + 1)
  const { dados, carregando } = useConsulta(
    () => lerSeries(r, de, ate, hoje),
    [de, ate, hoje],
    assinaturas,
  )
  const [escolhida, setEscolhida] = useState<string | null>(null)
  const metas = useMemo(() => dados ?? [], [dados])
  const atual = metas.find((m) => chaveDe(m) === escolhida) ?? metas[0]

  return (
    <motion.div
      variants={CASCATA}
      initial="initial"
      animate="animate"
      className="flex max-w-5xl flex-col gap-5"
    >
      <header className="flex flex-wrap items-end gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <p className="text-[13px] text-texto-4">Como está indo</p>
          <h1 className="text-2xl leading-tight md:text-[28px]">Gráficos</h1>
        </div>
        <Link
          to="/revisao"
          className="flex h-10 items-center gap-1 rounded-lg px-3 text-sm text-texto-2 hover:bg-painel"
        >
          Revisão da semana <ChevronRightIcon className="size-4" />
        </Link>
      </header>

      {/* filtros: uma linha acima dos gráficos */}
      <motion.div variants={FILHO_DA_CASCATA} className="flex flex-wrap items-center gap-2">
        <div
          role="radiogroup"
          aria-label="Meta"
          className="-mx-4 flex w-full min-w-0 barra-rolagem-fina gap-1.5 overflow-x-auto px-4 md:mx-0 md:w-auto md:flex-1 md:px-0"
        >
          {carregando && !dados
            ? [0, 1, 2].map((i) => <Skeleton key={i} className="h-10 w-28 shrink-0 rounded-full" />)
            : metas.map((m) => {
                const ativa = atual && chaveDe(m) === chaveDe(atual)
                return (
                  <button
                    key={chaveDe(m)}
                    role="radio"
                    aria-checked={!!ativa}
                    onClick={() => setEscolhida(chaveDe(m))}
                    className={cn(
                      classeDaCor(m.grupo),
                      'flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm transition-colors',
                      ativa
                        ? 'border-grupo-marca bg-grupo-fundo text-grupo-texto'
                        : 'border-linha-2 text-texto-2 hover:bg-painel',
                    )}
                  >
                    <IconeGrupo icone={m.grupo.icone} className="size-4 text-current" />
                    {m.meta.nome}
                  </button>
                )
              })}
        </div>
        <ToggleGroup
          type="single"
          value={alcance}
          onValueChange={(v) => v && setAlcance(v as typeof alcance)}
          aria-label="Intervalo"
          className="shrink-0"
        >
          {ALCANCES.map((a) => (
            <ToggleGroupItem key={a.valor} value={a.valor} className="h-10 px-3 text-[13px]">
              {a.rotulo}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </motion.div>

      {carregando && !dados ? (
        <div aria-busy className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-[290px] rounded-xl" />
          <Skeleton className="h-[260px] rounded-xl" />
        </div>
      ) : !atual ? (
        <motion.div
          variants={FILHO_DA_CASCATA}
          className="rounded-xl border border-dashed border-linha-2 px-6 py-12 text-center"
        >
          <p className="text-[15px]">Ainda não há metas para mostrar.</p>
          <p className="mt-1 text-sm text-texto-3">
            Crie uma meta no Hoje e os gráficos aparecem aqui.
          </p>
        </motion.div>
      ) : (
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${chaveDe(atual)}:${alcance}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            // celular: um gráfico por vez, deslizando; computador: lado a lado
            className={cn(
              classeDaCor(atual.grupo),
              '-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 lg:mx-0 lg:grid lg:grid-cols-2 lg:gap-4 lg:overflow-visible lg:px-0',
            )}
          >
            <GraficoPlanejadoRealizado
              className="w-[calc(100vw-2.5rem)] shrink-0 snap-center lg:w-auto"
              titulo={`${atual.meta.nome}: planejado × feito`}
              pontos={atual.serie}
              semanal={atual.meta.frequencia === 'semana'}
              limite={atual.meta.sentido === 'maximo'}
              formatar={(n) => formatarQuantidade(atual.campo, n, atual.meta.agregacao)}
            />
            <GraficoSaldo
              className="w-[calc(100vw-2.5rem)] shrink-0 snap-center lg:w-auto"
              titulo={`${atual.meta.nome}: saldo`}
              pontos={atual.serie}
              formatar={(n) => formatarQuantidade(atual.campo, n, atual.meta.agregacao)}
            />
          </motion.div>
        </AnimatePresence>
      )}
    </motion.div>
  )
}
