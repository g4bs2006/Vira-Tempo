import { useState } from 'react'
import { motion } from 'motion/react'
import { CartaoDeGrafico, Dica, escalaComZero, useLargura } from '@/modules/graficos'
import { classeDaCor, type Grupo } from '@/modules/planilha'
import { cn } from '@/shared/lib/cn'
import {
  formatarReais,
  formatarReaisCurto,
  formatarSaldo,
  type Mes,
  type MesProjetado,
} from '../domain/financas'
import { nomeCurtoDoMes, nomeDoMes } from './comum'

const ALTURA = 170
const EIXO_Y = 58
const MARGEM_D = 8
const EIXO_X = 24

function Chave({ classe, clara, linha, children }: {
  classe?: string
  clara?: boolean
  linha?: boolean
  children: string
}) {
  return (
    <span className="flex items-center gap-1.5">
      <svg width="14" height="10" aria-hidden className={cn('shrink-0', classe)}>
        {linha ? (
          <line x1="1" x2="13" y1="5" y2="5" strokeWidth="2" strokeLinecap="round" className="stroke-texto" />
        ) : (
          <rect x="2" y="0" width="10" height="10" rx="2" className={cn('fill-grupo-marca', clara && 'opacity-35')} />
        )}
      </svg>
      {children}
    </span>
  )
}

/**
 * Os próximos meses: receitas × gastos (feito cheio, planejado claro) e o
 * saldo acumulado em linha. Tocar num mês abre ele em cima.
 */
export function GraficoMeses({
  meses,
  selecionado,
  aoEscolher,
  gastos,
  receitas,
  acao,
  className,
}: {
  meses: MesProjetado[]
  selecionado: Mes
  aoEscolher: (mes: Mes) => void
  gastos: Grupo
  receitas: Grupo | null
  acao?: React.ReactNode
  className?: string
}) {
  const { ref, largura } = useLargura<HTMLDivElement>()
  const [foco, setFoco] = useState<number | null>(null)
  const valores = meses.flatMap((m) => [m.receitas, m.gastos, m.acumulado])
  const { min, max, marcas } = escalaComZero(Math.min(0, ...valores), Math.max(0, ...valores))
  const larguraPlot = Math.max(0, largura - EIXO_Y - MARGEM_D)
  const passo = meses.length ? larguraPlot / meses.length : 0
  const barra = Math.max(4, Math.min(16, passo * 0.28))
  const centro = (i: number) => EIXO_Y + passo * i + passo / 2
  const y = (v: number) => ((max - v) / (max - min || 1)) * ALTURA
  const zero = y(0)
  const linha = meses.map((m, i) => `${i ? 'L' : 'M'}${centro(i)},${y(m.acumulado)}`).join(' ')
  const pular = passo < 30 ? 2 : 1
  const ultimo = meses.at(-1)
  const emFoco = foco === null ? null : meses[foco]

  /** Uma coluna: parte feita (cheia) embaixo, planejada (clara) em cima. */
  const coluna = (x: number, feito: number, total: number, i: number) => {
    const yTotal = y(total)
    const yFeito = y(feito)
    return (
      <>
        {total > feito && (
          <motion.rect
            x={x}
            width={barra}
            rx={2}
            className="fill-grupo-marca opacity-35"
            initial={{ y: zero, height: 0 }}
            animate={{ y: yTotal, height: Math.max(0, yFeito - yTotal) }}
            transition={{ type: 'spring', stiffness: 160, damping: 24, delay: i * 0.02 }}
          />
        )}
        {feito > 0 && (
          <motion.rect
            x={x}
            width={barra}
            rx={2}
            className="fill-grupo-marca"
            initial={{ y: zero, height: 0 }}
            animate={{ y: yFeito, height: Math.max(0, zero - yFeito) }}
            transition={{ type: 'spring', stiffness: 160, damping: 24, delay: i * 0.02 }}
          />
        )}
      </>
    )
  }

  return (
    <CartaoDeGrafico
      className={className}
      titulo="Próximos meses"
      subtitulo={
        ultimo
          ? `Saldo acumulado até ${nomeCurtoDoMes(ultimo.mes, true)}: ${formatarSaldo(ultimo.acumulado)}`
          : undefined
      }
      legenda={
        <>
          {receitas && (
            <span className={classeDaCor(receitas)}>
              <Chave>Receitas</Chave>
            </span>
          )}
          <span className={classeDaCor(gastos)}>
            <Chave>Gastos</Chave>
          </span>
          <span className={classeDaCor(gastos)}>
            <Chave clara>Planejado</Chave>
          </span>
          <Chave linha>Saldo acumulado</Chave>
          {acao}
        </>
      }
      tabela={
        <table className="w-full text-[13px]">
          <thead>
            <tr className="text-left text-texto-3">
              <th className="py-1 font-normal">Mês</th>
              <th className="py-1 text-right font-normal">Receitas</th>
              <th className="py-1 text-right font-normal">Gastos</th>
              <th className="py-1 text-right font-normal">Saldo</th>
              <th className="hidden py-1 text-right font-normal sm:table-cell">Acumulado</th>
            </tr>
          </thead>
          <tbody>
            {meses.map((m) => (
              <tr key={m.mes} className="border-t border-linha">
                <td className="py-1.5">{nomeCurtoDoMes(m.mes, true)}</td>
                <td className="py-1.5 text-right numeros">{formatarReais(m.receitas)}</td>
                <td className="py-1.5 text-right numeros">{formatarReais(m.gastos)}</td>
                <td className="py-1.5 text-right numeros">{formatarSaldo(m.saldo)}</td>
                <td className="hidden py-1.5 text-right numeros sm:table-cell">
                  {formatarSaldo(m.acumulado)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      }
    >
      <div ref={ref} className="relative w-full" onPointerLeave={() => setFoco(null)}>
        {largura > 0 && (
          <svg
            width={largura}
            height={ALTURA + EIXO_X}
            role="img"
            aria-label={`Receitas, gastos e saldo acumulado de ${nomeDoMes(meses[0]?.mes ?? selecionado)} em diante`}
            className="block overflow-visible"
          >
            {marcas.map((v) => (
              <g key={v}>
                <line
                  x1={EIXO_Y}
                  x2={largura - MARGEM_D}
                  y1={y(v)}
                  y2={y(v)}
                  className={v === 0 ? 'stroke-linha-2' : 'stroke-linha'}
                />
                <text
                  x={EIXO_Y - 8}
                  y={y(v)}
                  textAnchor="end"
                  dominantBaseline="middle"
                  className="fill-texto-4 text-[11px] numeros"
                >
                  {formatarReaisCurto(v)}
                </text>
              </g>
            ))}
            {meses.map((m, i) => {
              const ativo = m.mes === selecionado
              const x0 = EIXO_Y + passo * i
              return (
                <g key={m.mes}>
                  {(ativo || foco === i) && (
                    <rect
                      x={x0 + 1}
                      y={0}
                      width={Math.max(0, passo - 2)}
                      height={ALTURA}
                      rx={6}
                      className={ativo ? 'fill-selecao' : 'fill-hover'}
                    />
                  )}
                  {receitas && (
                    <g className={classeDaCor(receitas)}>
                      {coluna(centro(i) - barra - 1, m.receitasRecebidas, m.receitas, i)}
                    </g>
                  )}
                  <g className={classeDaCor(gastos)}>
                    {coluna(centro(i) + (receitas ? 1 : -barra / 2), m.gastosFeitos, m.gastos, i)}
                  </g>
                  {i % pular === 0 && (
                    <text
                      x={centro(i)}
                      y={ALTURA + 16}
                      textAnchor="middle"
                      className={cn('text-[11px]', ativo ? 'fill-texto' : 'fill-texto-4')}
                    >
                      {nomeCurtoDoMes(m.mes, m.mes.endsWith('-01') || i === 0)}
                    </text>
                  )}
                </g>
              )
            })}
            <motion.path
              d={linha}
              fill="none"
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
              className="stroke-texto"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            />
            {meses.map((m, i) => (
              <circle
                key={m.mes}
                cx={centro(i)}
                cy={y(m.acumulado)}
                r={foco === i ? 4.5 : 3}
                className={cn('stroke-cartao', m.acumulado < 0 ? 'fill-risco' : 'fill-texto')}
                strokeWidth={1.5}
              />
            ))}
            {/* alvos de toque: a coluna inteira de cada mês */}
            {meses.map((m, i) => (
              <rect
                key={m.mes}
                x={EIXO_Y + passo * i}
                y={0}
                width={passo}
                height={ALTURA + EIXO_X}
                fill="transparent"
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                aria-label={`Abrir ${nomeDoMes(m.mes)}`}
                onPointerEnter={(ev) => ev.pointerType === 'mouse' && setFoco(i)}
                onFocus={() => setFoco(i)}
                onBlur={() => setFoco(null)}
                onClick={() => {
                  setFoco(i)
                  aoEscolher(m.mes)
                }}
                onKeyDown={(ev) => {
                  if (ev.key === 'Enter' || ev.key === ' ') {
                    ev.preventDefault()
                    aoEscolher(m.mes)
                  }
                }}
              />
            ))}
          </svg>
        )}
        {emFoco && foco !== null && (
          <Dica
            x={centro(foco)}
            y={Math.min(y(emFoco.receitas), y(emFoco.gastos), y(emFoco.acumulado))}
            largura={largura}
            titulo={nomeDoMes(emFoco.mes)}
            linhas={[
              ...(receitas
                ? [{ chave: null, valor: formatarReais(emFoco.receitas), rotulo: 'receitas' }]
                : []),
              { chave: null, valor: formatarReais(emFoco.gastos), rotulo: 'gastos' },
              { chave: null, valor: formatarSaldo(emFoco.saldo), rotulo: 'no mês' },
              { chave: null, valor: formatarSaldo(emFoco.acumulado), rotulo: 'acumulado' },
            ]}
          />
        )}
      </div>
    </CartaoDeGrafico>
  )
}
