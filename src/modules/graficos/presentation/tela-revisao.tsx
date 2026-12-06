import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Link } from 'react-router'
import {
  ArrowDownRightIcon,
  ArrowUpRightIcon,
  ChartColumnIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  EqualIcon,
} from 'lucide-react'
import {
  formatarQuantidade,
  IconeGrupo,
  lerRevisao,
  textoDoResumo,
  useAssinaturasPlanilha,
  usePlanilha,
  type Campo,
} from '@/modules/planilha'
import { Button, CASCATA, FILHO_DA_CASCATA, NumeroAnimado, Skeleton } from '@/shared/design-system'
import { formatarDia, hoje as hojeSP, inicioDaSemana, somarDias } from '@/shared/lib/datas'
import { useConsulta } from '@/shared/lib/use-consulta'

function tituloDaSemana(de: string) {
  const ate = somarDias(de, 6)
  return de.slice(0, 7) === ate.slice(0, 7)
    ? `${formatarDia(de, 'd')} a ${formatarDia(ate, "d 'de' MMM")}`
    : `${formatarDia(de, "d 'de' MMM")} a ${formatarDia(ate, "d 'de' MMM")}`
}

function Comparacao({
  agora,
  antes,
  formatar,
}: {
  agora: number
  antes: number
  formatar: (n: number) => string
}) {
  const dif = agora - antes
  if (!antes && !agora) return null
  const Icone = dif > 0 ? ArrowUpRightIcon : dif < 0 ? ArrowDownRightIcon : EqualIcon
  return (
    <span className="flex items-center gap-1 text-[12px] text-texto-3">
      <Icone className="size-3.5" aria-hidden />
      {dif === 0
        ? 'igual à semana anterior'
        : `${formatar(Math.abs(dif))} ${dif > 0 ? 'a mais' : 'a menos'} que a semana anterior`}
    </span>
  )
}

function Bloco({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <motion.section
      variants={FILHO_DA_CASCATA}
      aria-label={titulo}
      className="flex flex-col gap-3 rounded-xl border border-linha bg-cartao p-4"
    >
      <h2 className="text-[15px]">{titulo}</h2>
      {children}
    </motion.section>
  )
}

/** Revisão da semana: o que foi cumprido, as horas por grupo e as médias das fichas. */
export function TelaRevisao() {
  const r = usePlanilha()
  const assinaturas = useAssinaturasPlanilha()
  const hoje = hojeSP()
  const [semana, setSemana] = useState(() => inicioDaSemana(hoje))
  const { dados, carregando } = useConsulta(
    () => lerRevisao(r, semana, hoje),
    [semana, hoje],
    assinaturas,
  )
  const ehAtual = semana === inicioDaSemana(hoje)
  const cumpridas = dados?.metas.reduce((s, m) => s + m.cumpridas, 0) ?? 0
  const ocorrencias = dados?.metas.reduce((s, m) => s + m.ocorrencias, 0) ?? 0
  const fmt =
    (campo: Campo, agregacao: 'soma' | 'contagem' = 'soma') =>
    (n: number) =>
      formatarQuantidade(campo, n, agregacao)

  return (
    <motion.div
      variants={CASCATA}
      initial="initial"
      animate="animate"
      className="flex max-w-3xl flex-col gap-5"
    >
      <header className="flex flex-wrap items-end gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <p className="text-[13px] text-texto-4">{ehAtual ? 'Esta semana' : 'Semana'}</p>
          <h1 className="text-2xl leading-tight md:text-[28px]">{tituloDaSemana(semana)}</h1>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="size-10"
            aria-label="Semana anterior"
            onClick={() => setSemana((s) => somarDias(s, -7))}
          >
            <ChevronLeftIcon />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="size-10"
            aria-label="Próxima semana"
            disabled={ehAtual}
            onClick={() => setSemana((s) => somarDias(s, 7))}
          >
            <ChevronRightIcon />
          </Button>
          <Link
            to="/graficos"
            className="flex h-10 items-center gap-1.5 rounded-lg px-3 text-sm text-texto-2 hover:bg-painel"
          >
            <ChartColumnIcon className="size-4" /> Gráficos
          </Link>
        </div>
      </header>

      {carregando && !dados ? (
        <div aria-busy className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <Skeleton className="h-24 rounded-xl" />
            <Skeleton className="h-24 rounded-xl" />
          </div>
          <Skeleton className="h-48 rounded-xl" />
        </div>
      ) : dados ? (
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={semana}
            variants={CASCATA}
            initial="initial"
            animate="animate"
            exit={{ opacity: 0 }}
            className="flex flex-col gap-4"
          >
            {/* números grandes: o resumo da semana em duas leituras */}
            <div className="grid grid-cols-2 gap-3">
              <motion.div
                variants={FILHO_DA_CASCATA}
                className="flex flex-col gap-1 rounded-xl border border-linha bg-cartao p-4"
              >
                <p className="text-[13px] text-texto-3">Metas cumpridas</p>
                <p className="text-[32px] leading-none">
                  <NumeroAnimado valor={cumpridas} />
                  <span className="text-lg text-texto-4"> de {ocorrencias}</span>
                </p>
              </motion.div>
              <motion.div
                variants={FILHO_DA_CASCATA}
                className="flex flex-col gap-1 rounded-xl border border-linha bg-cartao p-4"
              >
                <p className="text-[13px] text-texto-3">Dias com registro</p>
                <p className="text-[32px] leading-none">
                  <NumeroAnimado valor={dados.diasComRegistro} />
                  <span className="text-lg text-texto-4"> de 7</span>
                </p>
              </motion.div>
            </div>

            {dados.metas.length > 0 && (
              <Bloco titulo="Metas">
                <ul className="flex flex-col">
                  {dados.metas.map((m) => {
                    const parte = m.pedido ? Math.min(1, m.feito / m.pedido) : 0
                    return (
                      <li
                        key={m.meta.id}
                        className="flex flex-col gap-1.5 border-t border-linha py-3 first:border-t-0 first:pt-0 last:pb-0"
                      >
                        <div className="flex items-baseline gap-2">
                          <span className="min-w-0 flex-1 truncate">{m.meta.nome}</span>
                          <span className="text-sm text-texto-2">
                            {m.ocorrencias === 0
                              ? 'ainda não valeu'
                              : `${m.cumpridas} de ${m.ocorrencias} ${m.meta.frequencia === 'semana' ? (m.ocorrencias === 1 ? 'semana' : 'semanas') : m.ocorrencias === 1 ? 'dia' : 'dias'}`}
                          </span>
                        </div>
                        <div
                          className="h-1.5 overflow-hidden rounded-full bg-painel"
                          role="progressbar"
                          aria-label={`${m.meta.nome}: feito do pedido`}
                          aria-valuenow={Math.round(parte * 100)}
                          aria-valuemin={0}
                          aria-valuemax={100}
                        >
                          <motion.div
                            className="h-full rounded-full bg-texto-2"
                            initial={{ width: 0 }}
                            animate={{ width: `${parte * 100}%` }}
                            transition={{ type: 'spring', stiffness: 120, damping: 20 }}
                          />
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </Bloco>
            )}

            {dados.grupos.length > 0 && (
              <Bloco titulo="Por grupo">
                <ul className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                  {dados.grupos.map((g) => (
                    <li key={g.grupo.id} className="flex items-start gap-3">
                      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-painel text-texto-2">
                        <IconeGrupo icone={g.grupo.icone} className="size-4" />
                      </span>
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <p className="text-[13px] text-texto-3">
                          {g.grupo.nome} · {g.campo.nome.toLowerCase()}
                        </p>
                        <p className="text-xl leading-tight">{fmt(g.campo)(g.total)}</p>
                        <Comparacao agora={g.total} antes={g.totalAntes} formatar={fmt(g.campo)} />
                      </div>
                    </li>
                  ))}
                </ul>
              </Bloco>
            )}

            {dados.fichas.length > 0 && (
              <Bloco titulo="Fichas">
                <ul className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
                  {dados.fichas.map((f) => (
                    <li key={`${f.grupo.id}:${f.campo.id}`} className="flex flex-col gap-0.5">
                      <p className="text-[13px] text-texto-3">
                        {f.grupo.nome} · {f.campo.nome.toLowerCase()}
                      </p>
                      <p className="text-[15px]">{textoDoResumo(f.campo, f.resumo) || '—'}</p>
                    </li>
                  ))}
                </ul>
              </Bloco>
            )}

            {!dados.metas.length && !dados.grupos.length && !dados.fichas.length && (
              <motion.p
                variants={FILHO_DA_CASCATA}
                className="rounded-xl border border-dashed border-linha-2 px-6 py-12 text-center text-sm text-texto-3"
              >
                Nada registrado nesta semana.
              </motion.p>
            )}
          </motion.div>
        </AnimatePresence>
      ) : null}
    </motion.div>
  )
}
