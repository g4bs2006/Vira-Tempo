import { useState } from 'react'
import { motion } from 'motion/react'
import { formatarDia } from '@/shared/lib/datas'
import type { PontoDaMeta } from '@/modules/planilha'
import { CartaoDeGrafico, ChaveDaLegenda, Dica, escalaComZero, useLargura } from './base'

const ALTURA = 150
const EIXO_X = 22
const TOPO = 10
const EIXO_Y = 44
const MARGEM_D = 52

/** O saldo depois de cada ocorrência: abaixo de zero é dívida (o que volta). */
export function GraficoSaldo({
  pontos,
  formatar,
  titulo,
  className,
}: {
  className?: string
  pontos: PontoDaMeta[]
  formatar: (n: number) => string
  titulo: string
}) {
  const { ref, largura } = useLargura<HTMLDivElement>()
  const [foco, setFoco] = useState<number | null>(null)
  const terminadas = pontos.filter((p) => p.terminada)
  const { min, max, marcas } = escalaComZero(
    Math.min(0, ...terminadas.map((p) => p.saldo)),
    Math.max(0, ...terminadas.map((p) => p.saldo)),
  )
  const larguraPlot = Math.max(0, largura - EIXO_Y - MARGEM_D)
  const passo = terminadas.length > 1 ? larguraPlot / (terminadas.length - 1) : 0
  const x = (i: number) => EIXO_Y + passo * i
  const y = (v: number) => ((max - v) / (max - min || 1)) * ALTURA
  const linha = terminadas.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.saldo)}`).join(' ')
  const area = terminadas.length
    ? `M${x(0)},${y(0)} ${terminadas.map((p, i) => `L${x(i)},${y(Math.min(0, p.saldo))}`).join(' ')} L${x(terminadas.length - 1)},${y(0)} Z`
    : ''
  const ultimo = terminadas.at(-1)

  return (
    <CartaoDeGrafico
      className={className}
      titulo={titulo}
      subtitulo={
        ultimo
          ? ultimo.saldo < 0
            ? `Agora: ${formatar(-ultimo.saldo)} de dívida`
            : ultimo.saldo > 0
              ? `Agora: ${formatar(ultimo.saldo)} de crédito`
              : 'Agora: em dia'
          : 'Ainda não há dias terminados'
      }
      legenda={
        <>
          <ChaveDaLegenda tipo="linha">Saldo</ChaveDaLegenda>
          <ChaveDaLegenda tipo="divida">Dívida (o que volta)</ChaveDaLegenda>
        </>
      }
      tabela={
        <table className="w-full text-[13px]">
          <thead>
            <tr className="text-left text-texto-3">
              <th className="py-1 font-normal">Até</th>
              <th className="py-1 text-right font-normal">Saldo</th>
            </tr>
          </thead>
          <tbody>
            {terminadas.map((p) => (
              <tr key={p.inicio} className="border-t border-linha">
                <td className="py-1.5">{formatarDia(p.fim, "EEE, d 'de' MMM")}</td>
                <td className="py-1.5 text-right numeros">
                  {p.saldo === 0
                    ? '0'
                    : p.saldo < 0
                      ? `−${formatar(-p.saldo)}`
                      : `+${formatar(p.saldo)}`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      }
    >
      <div ref={ref} className="relative" onMouseLeave={() => setFoco(null)}>
        {largura > 0 && terminadas.length > 0 && (
          <svg
            width={largura}
            height={ALTURA + EIXO_X + TOPO}
            role="img"
            aria-label={`${titulo}: saldo ao fim de cada dia`}
            onMouseMove={(ev) => {
              const caixa = ev.currentTarget.getBoundingClientRect()
              const i = passo ? Math.round((ev.clientX - caixa.left - EIXO_Y) / passo) : 0
              setFoco(Math.max(0, Math.min(terminadas.length - 1, i)))
            }}
          >
            <g transform={`translate(0,${TOPO})`}>
              {marcas.map((m) => (
                <g key={m}>
                  <line
                    x1={EIXO_Y}
                    x2={largura - MARGEM_D + 8}
                    y1={y(m)}
                    y2={y(m)}
                    strokeWidth={1}
                    className={m === 0 ? 'stroke-texto-4' : 'stroke-linha-2'}
                  />
                  <text
                    x={EIXO_Y - 6}
                    y={y(m)}
                    dy="0.32em"
                    textAnchor="end"
                    className="fill-texto-4 numeros text-[10px]"
                  >
                    {m === 0 ? '0' : m < 0 ? `−${formatar(-m)}` : `+${formatar(m)}`}
                  </text>
                </g>
              ))}
              <motion.path
                d={area}
                className="fill-atencao/15"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.4 }}
              />
              <motion.path
                d={linha}
                fill="none"
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
                className="stroke-texto"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.7, ease: 'easeOut' }}
              />
              {foco != null && (
                <line
                  x1={x(foco)}
                  x2={x(foco)}
                  y1={0}
                  y2={ALTURA}
                  strokeWidth={1}
                  className="stroke-linha-2"
                />
              )}
              {ultimo && (
                <>
                  <circle
                    cx={x(terminadas.length - 1)}
                    cy={y(ultimo.saldo)}
                    r={6}
                    className="fill-cartao"
                  />
                  <circle
                    cx={x(terminadas.length - 1)}
                    cy={y(ultimo.saldo)}
                    r={4}
                    className="fill-texto"
                  />
                  <text
                    x={x(terminadas.length - 1) + 10}
                    y={y(ultimo.saldo)}
                    dy="0.32em"
                    className="fill-texto-2 numeros text-[11px]"
                  >
                    {ultimo.saldo === 0
                      ? '0'
                      : ultimo.saldo < 0
                        ? `−${formatar(-ultimo.saldo)}`
                        : `+${formatar(ultimo.saldo)}`}
                  </text>
                </>
              )}
              {foco != null && terminadas[foco] && foco !== terminadas.length - 1 && (
                <>
                  <circle
                    cx={x(foco)}
                    cy={y(terminadas[foco]!.saldo)}
                    r={6}
                    className="fill-cartao"
                  />
                  <circle
                    cx={x(foco)}
                    cy={y(terminadas[foco]!.saldo)}
                    r={4}
                    className="fill-texto"
                  />
                </>
              )}
              <text x={EIXO_Y} y={ALTURA + 15} className="fill-texto-4 text-[10px]">
                {formatarDia(terminadas[0]!.inicio, 'd/M')}
              </text>
              <text
                x={largura - MARGEM_D + 8}
                y={ALTURA + 15}
                textAnchor="end"
                className="fill-texto-4 text-[10px]"
              >
                {formatarDia(terminadas.at(-1)!.fim, 'd/M')}
              </text>
            </g>
          </svg>
        )}
        {largura > 0 && terminadas.length === 0 && (
          <p className="py-10 text-center text-sm text-texto-3">
            O saldo aparece depois do primeiro dia terminado.
          </p>
        )}
        {foco != null && terminadas[foco] && (
          <Dica
            x={x(foco)}
            y={TOPO + y(terminadas[foco]!.saldo)}
            largura={largura}
            titulo={`Ao fim de ${formatarDia(terminadas[foco]!.fim, "EEE, d 'de' MMM")}`}
            linhas={[
              {
                chave: <ChaveDaLegenda tipo="linha">{null}</ChaveDaLegenda>,
                valor:
                  terminadas[foco]!.saldo === 0
                    ? '0'
                    : terminadas[foco]!.saldo < 0
                      ? `−${formatar(-terminadas[foco]!.saldo)}`
                      : `+${formatar(terminadas[foco]!.saldo)}`,
                rotulo:
                  terminadas[foco]!.saldo < 0
                    ? 'de dívida'
                    : terminadas[foco]!.saldo > 0
                      ? 'de crédito'
                      : 'em dia',
              },
            ]}
          />
        )}
      </div>
    </CartaoDeGrafico>
  )
}
