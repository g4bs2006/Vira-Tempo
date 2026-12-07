import { motion } from 'motion/react'
import { Link } from 'react-router'
import { cn } from '@/shared/lib/cn'
import { formatarDia, NOMES_DIAS_CURTOS, type Dia } from '@/shared/lib/datas'
import { formatarHorario } from '@/shared/lib/horario'
import { classeDaCor } from '@/modules/planilha'
import type { DadosDaAgenda } from './grade-horas'

/** Mês: calendário com o que tem em cada dia. Tocar no dia abre a planilha dele. */
export function VisaoMes({
  dias,
  mes,
  dados,
  hoje,
  celular,
}: {
  dias: Dia[]
  mes: string
  dados: DadosDaAgenda
  hoje: Dia
  celular: boolean
}) {
  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-linha bg-cartao">
      <div className="grid grid-cols-7 border-b border-linha">
        {NOMES_DIAS_CURTOS.map((n) => (
          <span key={n} className="py-2 text-center text-[12px] text-texto-4 capitalize">
            {n}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {dias.map((d, i) => {
          const eventos = dados.eventos.filter((e) => e.dia === d)
          const blocos = dados.planilha.entradas.filter(
            (e) =>
              e.dia === d &&
              dados.planilha.grupos.find((g) => g.id === e.grupoId)?.tipo === 'repetivel',
          )
          const feitos = blocos.filter((e) => e.estado === 'realizada').length
          const planejados = blocos.filter((e) => e.estado === 'planejada').length
          // um ponto por bloco, na cor do grupo: cheio = feito, aro = planejado
          const pontos = [...blocos]
            .sort((a, b) => (a.inicio ?? 0) - (b.inicio ?? 0))
            .slice(0, celular ? 4 : 8)
            .map((e) => {
              const g = dados.planilha.grupos.find((x) => x.id === e.grupoId)!
              return (
                <span
                  key={e.id}
                  title={`${g.nome}: ${e.estado === 'realizada' ? 'feito' : e.estado === 'naofeita' ? 'não fiz' : 'planejado'}`}
                  className={cn(
                    classeDaCor(g),
                    'size-2 shrink-0 rounded-full',
                    e.estado === 'realizada' && 'bg-grupo-marca',
                    e.estado === 'planejada' && 'border-[1.5px] border-grupo-marca',
                    e.estado === 'naofeita' && 'bg-linha-2',
                  )}
                />
              )
            })
          const tarefas = dados.tarefas.filter(
            (t) => !t.excluida && t.prazo === d && !t.feitaEm,
          ).length
          const folga = dados.planilha.folgas.some((f) => f.dia === d)
          const doMes = d.startsWith(mes)
          return (
            <motion.div
              key={d}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { delay: Math.min(i * 0.008, 0.25) } }}
            >
              <Link
                to={`/dia/${d}`}
                aria-label={formatarDia(d, "EEEE, d 'de' MMMM")}
                data-dia={d}
                className={cn(
                  'flex h-full flex-col gap-1 border-r border-b border-linha p-1.5 transition-colors hover:bg-hover',
                  celular ? 'min-h-16' : 'min-h-28',
                  i % 7 === 6 && 'border-r-0',
                  !doMes && 'bg-painel/60',
                )}
              >
                <span
                  className={cn(
                    'grid size-6 place-items-center rounded-full numeros text-[12px]',
                    d === hoje
                      ? 'bg-acao text-acao-texto'
                      : doMes
                        ? 'text-texto-2'
                        : 'text-texto-4',
                  )}
                >
                  {formatarDia(d, 'd')}
                </span>
                {celular ? (
                  <span className="flex flex-wrap gap-0.5 px-0.5">
                    {pontos}
                    {eventos.length > 0 && <span className="size-2 rounded-full bg-texto-4" />}
                    {tarefas > 0 && <span className="size-2 rounded-full bg-risco" />}
                  </span>
                ) : (
                  <span className="flex min-w-0 flex-col gap-0.5">
                    {eventos.slice(0, 2).map((e) => (
                      <span
                        key={e.id}
                        className="flex min-w-0 items-center gap-1 text-[11px] text-texto-2"
                      >
                        <span className="size-1.5 shrink-0 rounded-full bg-texto-4" />
                        <span className="shrink-0 numeros text-texto-4">
                          {formatarHorario(e.inicio)}
                        </span>
                        <span className="truncate">{e.titulo}</span>
                      </span>
                    ))}
                    {eventos.length > 2 && (
                      <span className="text-[11px] text-texto-4">
                        +{eventos.length - 2} eventos
                      </span>
                    )}
                    {pontos.length > 0 && (
                      <span className="flex flex-wrap gap-1 py-0.5">{pontos}</span>
                    )}
                    {(feitos > 0 || planejados > 0) && (
                      <span className="text-[11px] text-texto-3 tabular-nums">
                        {feitos > 0 && `${feitos} ${feitos === 1 ? 'feito' : 'feitos'}`}
                        {feitos > 0 && planejados > 0 && ' · '}
                        {planejados > 0 &&
                          `${planejados} ${planejados === 1 ? 'planejado' : 'planejados'}`}
                      </span>
                    )}
                    {tarefas > 0 && (
                      <span className="text-[11px] text-risco tabular-nums">
                        {tarefas} {tarefas === 1 ? 'tarefa' : 'tarefas'}
                      </span>
                    )}
                    {folga && <span className="text-[11px] text-atencao">folga</span>}
                  </span>
                )}
              </Link>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}
