import { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowRightIcon, CheckIcon, ChevronLeftIcon, ChevronRightIcon, XIcon } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import {
  Ampulheta,
  Button,
  Label,
  SeletorData,
  Skeleton,
  DURACAO,
  SUAVE,
} from '@/shared/design-system'
import { cn } from '@/shared/lib/cn'
import {
  ehDia,
  formatarDia,
  hoje as hojeSP,
  minutosAgora,
  primeiraMaiuscula,
  somarDias,
  type Dia,
} from '@/shared/lib/datas'
import { useConsulta } from '@/shared/lib/use-consulta'
import {
  BotoesFecharBloco,
  EditorDeCampo,
  IconeGrupo,
  IconeTipoCampo,
  editarValor,
  formatarQuantidade,
  lerDia,
  lerMetasDoDia,
  textoHorario,
  useAssinaturasPlanilha,
  usePlanilha,
  type Campo,
  type MetaDoDia,
} from '@/modules/planilha'

const PASSOS = ['Blocos do dia', 'Ficha do dia', 'Resumo', 'Amanhã'] as const

/** Virar a ampulheta (jornada 4.3): a revisão curta da noite. */
export function TelaVirar() {
  const r = usePlanilha()
  const assinaturas = useAssinaturasPlanilha()
  const navegar = useNavigate()
  const hojeDeVerdade = hojeSP()
  const [busca] = useSearchParams()
  // de madrugada, o dia a fechar ainda é o de ontem
  const [hoje, setDia] = useState<Dia>(() => {
    const pedido = busca.get('dia')
    if (pedido && ehDia(pedido) && pedido <= hojeDeVerdade) return pedido
    return minutosAgora() < 5 * 60 ? somarDias(hojeDeVerdade, -1) : hojeDeVerdade
  })
  const amanha = somarDias(hoje, 1)
  const trocarDia = (d: Dia) => {
    setDia(d)
    setPasso(0)
  }
  const [passo, setPasso] = useState(0)
  const [direcao, setDirecao] = useState(1)
  const [virando, setVirando] = useState(false)
  const reduzir = useReducedMotion()

  const { dados } = useConsulta(
    async () => {
      const [dia, metas, diaAmanha, metasAmanha] = await Promise.all([
        lerDia(r, hoje),
        lerMetasDoDia(r, hoje, hoje),
        lerDia(r, amanha),
        // com "hoje" = amanhã, o dia de hoje já conta como terminado: é o saldo que passa
        lerMetasDoDia(r, amanha, amanha),
      ])
      return { dia, metas, diaAmanha, metasAmanha }
    },
    [hoje, 'virar'],
    assinaturas,
  )

  const ir = (n: number) => {
    setDirecao(n > passo ? 1 : -1)
    setPasso(n)
  }

  function concluir() {
    setVirando(true)
    setTimeout(
      () => {
        toast('Ampulheta virada. Boa noite!')
        navegar('/')
      },
      reduzir ? 200 : 1100,
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-pagina pt-seguro pb-seguro md:grid md:place-items-center md:bg-sobreposicao md:p-6">
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1, transition: SUAVE }}
        className="flex min-h-0 flex-1 flex-col md:max-h-[86vh] md:w-full md:max-w-lg md:flex-none md:rounded-xl md:border md:border-linha-2 md:bg-cartao md:shadow-[0_24px_60px_-12px_rgb(0_0_0/0.35)]"
      >
        <header className="flex items-center gap-3 px-4 pt-4 pb-3 md:px-6 md:pt-5">
          <Ampulheta className="size-5 text-texto-2" />
          <div className="flex min-w-0 flex-1 flex-col">
            <h1 className="text-[17px]">Virar a ampulheta</h1>
            <div className="-ml-2 flex items-center">
              <Button
                variant="ghost"
                size="icon"
                className="size-8 text-texto-3"
                aria-label="Dia anterior"
                onClick={() => trocarDia(somarDias(hoje, -1))}
              >
                <ChevronLeftIcon />
              </Button>
              <SeletorData valor={hoje} aoMudar={(d) => d && d <= hojeDeVerdade && trocarDia(d)}>
                <button
                  type="button"
                  aria-label="Escolher o dia"
                  className="h-8 cursor-pointer rounded-md px-1.5 text-[13px] text-texto-2 transition-colors hover:bg-hover"
                >
                  {hoje === hojeDeVerdade
                    ? `Hoje, ${formatarDia(hoje, "d 'de' MMMM")}`
                    : primeiraMaiuscula(formatarDia(hoje, "EEEE, d 'de' MMMM"))}
                </button>
              </SeletorData>
              <Button
                variant="ghost"
                size="icon"
                className="size-8 text-texto-3"
                aria-label="Dia seguinte"
                disabled={hoje >= hojeDeVerdade}
                onClick={() => trocarDia(somarDias(hoje, 1))}
              >
                <ChevronRightIcon />
              </Button>
            </div>
          </div>
          <Button variant="ghost" size="icon" asChild aria-label="Fechar">
            <Link to="/">
              <XIcon />
            </Link>
          </Button>
        </header>
        <nav aria-label="Passos" className="flex gap-1.5 px-4 pb-4 md:px-6">
          {PASSOS.map((p, i) => (
            <button
              key={p}
              type="button"
              aria-label={p}
              aria-current={i === passo ? 'step' : undefined}
              onClick={() => ir(i)}
              className="relative h-1.5 flex-1 cursor-pointer overflow-hidden rounded-full bg-linha-2"
            >
              <motion.span
                className="absolute inset-y-0 left-0 rounded-full bg-acao"
                initial={false}
                animate={{ width: i <= passo ? '100%' : '0%' }}
                transition={SUAVE}
              />
            </button>
          ))}
        </nav>

        <div className="relative min-h-0 flex-1 barra-rolagem-fina overflow-x-hidden overflow-y-auto px-4 md:px-6">
          {!dados ? (
            <div className="flex flex-col gap-3 pb-4">
              <Skeleton className="h-6 w-40" />
              <Skeleton className="h-24" />
              <Skeleton className="h-24" />
            </div>
          ) : (
            <AnimatePresence mode="popLayout" initial={false} custom={direcao}>
              <motion.section
                key={passo}
                aria-label={PASSOS[passo]}
                initial={{ opacity: 0, x: 32 * direcao }}
                animate={{ opacity: 1, x: 0, transition: SUAVE }}
                exit={{ opacity: 0, x: -32 * direcao, transition: { duration: DURACAO.saida } }}
                className="flex flex-col gap-4 pb-4"
              >
                <h2 className="text-xl">{PASSOS[passo]}</h2>
                {passo === 0 && <PassoBlocos dia={dados.dia} />}
                {passo === 1 && <PassoFicha dia={dados.dia} />}
                {passo === 2 && <PassoResumo metas={dados.metas} metasAmanha={dados.metasAmanha} />}
                {passo === 3 && <PassoAmanha dia={dados.diaAmanha} amanha={amanha} />}
              </motion.section>
            </AnimatePresence>
          )}
        </div>

        <footer className="flex gap-2 border-t border-linha p-4 md:px-6">
          {passo > 0 && (
            <Button variant="outline" onClick={() => ir(passo - 1)} className="flex-1 md:flex-none">
              Voltar
            </Button>
          )}
          {passo < PASSOS.length - 1 ? (
            <Button onClick={() => ir(passo + 1)} className="flex-1 gap-1.5">
              Continuar
              <ArrowRightIcon />
            </Button>
          ) : (
            <Button onClick={concluir} disabled={virando} className="flex-1 gap-2">
              <motion.span
                animate={virando && !reduzir ? { rotate: 180 } : { rotate: 0 }}
                transition={{ duration: 0.9, ease: [0.65, 0, 0.35, 1] }}
                className="grid place-items-center"
              >
                <Ampulheta className="size-4" />
              </motion.span>
              Virar a ampulheta
            </Button>
          )}
        </footer>
      </motion.div>
    </div>
  )
}

function PassoBlocos({ dia }: { dia: Awaited<ReturnType<typeof lerDia>> }) {
  const abertos = dia.entradas.filter((e) => e.estado === 'planejada')
  const fechados = dia.entradas.filter(
    (e) =>
      e.estado !== 'planejada' &&
      dia.repetiveis.some((g) => g.id === e.grupoId) &&
      Object.keys(e.planejado).length > 0,
  )
  return (
    <>
      <p className="text-sm text-texto-3">
        {abertos.length
          ? 'O que ainda está em aberto: feito, ajustar ou não fiz.'
          : 'Nenhum bloco em aberto. Tudo fechado nesse dia.'}
      </p>
      <ul className="flex flex-col gap-2">
        <AnimatePresence initial={false}>
          {abertos.map((e) => {
            const grupo = dia.repetiveis.find((g) => g.id === e.grupoId)
            return (
              <motion.li
                key={e.id}
                layout="position"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: 40, transition: { duration: DURACAO.saida } }}
                className="flex flex-col gap-3 rounded-xl border border-dashed border-linha-2 bg-cartao p-3.5"
              >
                <div className="flex items-center gap-2.5">
                  {grupo && <IconeGrupo icone={grupo.icone} className="text-texto-2" />}
                  <span className="text-[15px]">{grupo?.nome}</span>
                  <span className="ml-auto numeros text-[13px] text-texto-3">
                    {textoHorario(e.inicio, e.fim)}
                  </span>
                </div>
                <BotoesFecharBloco entrada={e} />
              </motion.li>
            )
          })}
        </AnimatePresence>
      </ul>
      {fechados.length > 0 && (
        <p className="flex items-center gap-1.5 text-[13px] text-texto-4">
          <CheckIcon className="size-3.5" />
          {fechados.length} {fechados.length === 1 ? 'bloco fechado' : 'blocos fechados'} nesse dia
        </p>
      )}
    </>
  )
}

function PassoFicha({ dia }: { dia: Awaited<ReturnType<typeof lerDia>> }) {
  const r = usePlanilha()
  if (!dia.fichas.length)
    return <p className="text-sm text-texto-3">Não há ficha do dia neste período.</p>
  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-texto-3">As perguntas de uma vez por dia.</p>
      {dia.fichas.map((g) => {
        const e = dia.entradas.find((x) => x.grupoId === g.id)
        const campos = g.campoIds.map((id) => dia.campos.get(id)).filter((c): c is Campo => !!c)
        return (
          <div key={g.id} className="flex flex-col gap-3">
            <p className="flex items-center gap-2 text-[15px]">
              <IconeGrupo icone={g.icone} className="text-texto-2" />
              {g.nome}
            </p>
            {campos.map((c) => (
              <div key={c.id} className="flex flex-col gap-2">
                <Label htmlFor={`virar-${c.id}`}>
                  <IconeTipoCampo tipo={c.config.tipo} />
                  {c.nome}
                </Label>
                <EditorDeCampo
                  id={`virar-${c.id}`}
                  campo={c}
                  valor={
                    e
                      ? e.estado === 'planejada'
                        ? e.planejado[c.id]
                        : e.realizado[c.id]
                      : undefined
                  }
                  aoMudar={(v) =>
                    void editarValor(
                      r,
                      e ? { entrada: e } : { grupoId: g.id, dia: dia.dia },
                      c.id,
                      v,
                    )
                  }
                />
              </div>
            ))}
          </div>
        )
      })}
    </div>
  )
}

function PassoResumo({ metas, metasAmanha }: { metas: MetaDoDia[]; metasAmanha: MetaDoDia[] }) {
  const cumpridas = metas.filter((m) => m.atingida).length
  const comDivida = metasAmanha.filter((m) => m.divida > 0)
  return (
    <>
      <p className="text-sm text-texto-3">
        {metas.length === 0
          ? 'Nenhuma meta valia nesse dia.'
          : `${cumpridas} de ${metas.length} ${metas.length === 1 ? 'meta cumprida' : 'metas cumpridas'}.`}
      </p>
      <ul className="flex flex-col rounded-xl border border-linha bg-cartao">
        {metas.map((m) => {
          const fmt = (n: number) => formatarQuantidade(m.campo, n, m.meta.agregacao)
          return (
            <li
              key={m.meta.id}
              className="flex items-center gap-3 border-b border-linha px-4 py-3 last:border-b-0"
            >
              <span
                className={cn(
                  'grid size-6 place-items-center rounded-full',
                  m.atingida ? 'bg-ok/15 text-ok' : 'bg-selecao text-texto-4',
                )}
              >
                {m.atingida ? (
                  <CheckIcon className="size-3.5" strokeWidth={2.5} />
                ) : (
                  <span className="size-1.5 rounded-full bg-current" />
                )}
              </span>
              <span className="flex-1 text-sm">{m.meta.nome}</span>
              <span className="numeros text-[13px] text-texto-3">
                {fmt(m.ocorrencia.feito)} de {fmt(m.ocorrencia.metaDoDia)}
              </span>
            </li>
          )
        })}
      </ul>
      <div className="flex flex-col gap-2">
        <h3 className="text-[15px]">O que passa para amanhã</h3>
        {comDivida.length === 0 ? (
          <p className="text-sm text-texto-3">Nada. Amanhã começa sem dívida.</p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {comDivida.map((m) => {
              const fmt = (n: number) => formatarQuantidade(m.campo, n, m.meta.agregacao)
              return (
                <li key={m.meta.id} className="text-sm text-texto-2">
                  {m.meta.nome}: <span className="numeros">{fmt(m.ocorrencia.metaDoDia)}</span>{' '}
                  <span className="text-texto-3">
                    ({fmt(m.ocorrencia.base)} +{' '}
                    <span className="text-atencao">{fmt(m.divida)}</span> que ficou)
                  </span>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </>
  )
}

function PassoAmanha({ dia, amanha }: { dia: Awaited<ReturnType<typeof lerDia>>; amanha: string }) {
  const blocos = dia.entradas.filter(
    (e) => e.estado === 'planejada' && dia.repetiveis.some((g) => g.id === e.grupoId),
  )
  return (
    <>
      <p className="text-sm text-texto-3">
        {blocos.length
          ? `${primeiraMaiuscula(formatarDia(amanha, 'EEEE'))} tem ${blocos.length} ${blocos.length === 1 ? 'bloco planejado' : 'blocos planejados'}.`
          : 'Nada planejado para amanhã ainda.'}
      </p>
      <ul className="flex flex-col rounded-xl border border-linha bg-cartao">
        {blocos.map((e) => {
          const g = dia.repetiveis.find((x) => x.id === e.grupoId)
          return (
            <li
              key={e.id}
              className="flex items-center gap-3 border-b border-linha px-4 py-3 last:border-b-0"
            >
              {g && <IconeGrupo icone={g.icone} />}
              <span className="flex-1 text-sm">{g?.nome}</span>
              <span className="numeros text-[13px] text-texto-3">
                {textoHorario(e.inicio, e.fim) || 'sem horário'}
              </span>
            </li>
          )
        })}
      </ul>
      <Button variant="outline" asChild className="w-fit">
        <Link to={`/dia/${amanha}`}>Abrir a planilha de amanhã</Link>
      </Button>
    </>
  )
}
