import { useState } from 'react'
import { motion } from 'motion/react'
import { formatarDia, NOMES_DIAS_CURTOS, diaDaSemana } from '@/shared/lib/datas'
import type { PontoDaMeta } from '@/modules/planilha'
import { CartaoDeGrafico, ChaveDaLegenda, Dica, escala, useLargura } from './base'

const ALTURA = 180
const EIXO_X = 22
const TOPO = 10
const EIXO_Y = 44

function rotuloDoPonto(p: PontoDaMeta, semanal: boolean) {
  return semanal
    ? `semana de ${formatarDia(p.inicio, "d 'de' MMM")}`
    : formatarDia(p.inicio, "EEE, d 'de' MMM")
}

/** Colunas: feito (cheio), planejado (contorno) e a meta do dia (traço). */
export function GraficoPlanejadoRealizado({
  pontos,
  formatar,
  semanal,
  titulo,
  className,
  limite = false,
}: {
  className?: string
  /** meta "no máximo" (decisão 0014): cumprir é não passar */
  limite?: boolean
  pontos: PontoDaMeta[]
  formatar: (n: number) => string
  semanal: boolean
  titulo: string
}) {
  const { ref, largura } = useLargura<HTMLDivElement>()
  const [foco, setFoco] = useState<number | null>(null)
  const { max, marcas } = escala(
    Math.max(...pontos.map((p) => Math.max(p.meta, p.feito, p.planejado)), 0),
  )
  const larguraPlot = Math.max(0, largura - EIXO_Y)
  const banda = pontos.length ? larguraPlot / pontos.length : 0
  const coluna = Math.min(24, Math.max(4, banda * 0.55))
  const y = (v: number) => ALTURA - (v / max) * ALTURA
  const x = (i: number) => EIXO_Y + banda * i + banda / 2
  const cada = Math.max(1, Math.ceil(pontos.length / Math.max(1, Math.floor(larguraPlot / 44))))
  const cumpridas = pontos.filter(
    (p) =>
      p.terminada && !p.folga && (limite ? p.feito <= p.meta : p.feito >= p.meta && p.meta > 0),
  ).length
  const terminadas = pontos.filter((p) => p.terminada && !p.folga).length

  return (
    <CartaoDeGrafico
      className={className}
      titulo={titulo}
      subtitulo={
        terminadas
          ? `${cumpridas} de ${terminadas} ${semanal ? 'semanas' : 'dias'} ${limite ? 'dentro do limite' : 'com a meta cumprida'}`
          : undefined
      }
      legenda={
        <>
          <ChaveDaLegenda tipo="cheio">Feito</ChaveDaLegenda>
          <ChaveDaLegenda tipo="contorno">Planejado</ChaveDaLegenda>
          <ChaveDaLegenda tipo="traco">Meta</ChaveDaLegenda>
        </>
      }
      tabela={
        <table className="w-full text-[13px]">
          <thead>
            <tr className="text-left text-texto-3">
              <th className="py-1 font-normal">{semanal ? 'Semana' : 'Dia'}</th>
              <th className="py-1 text-right font-normal">Feito</th>
              <th className="py-1 text-right font-normal">Planejado</th>
              <th className="py-1 text-right font-normal">Meta</th>
            </tr>
          </thead>
          <tbody>
            {pontos.map((p) => (
              <tr key={p.inicio} className="border-t border-linha">
                <td className="py-1.5">{rotuloDoPonto(p, semanal)}</td>
                <td className="py-1.5 text-right numeros">{formatar(p.feito)}</td>
                <td className="py-1.5 text-right numeros">{formatar(p.planejado)}</td>
                <td className="py-1.5 text-right numeros">
                  {p.folga ? 'folga' : formatar(p.meta)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      }
    >
      <div ref={ref} className="relative" onMouseLeave={() => setFoco(null)}>
        {largura > 0 && (
          <svg
            width={largura}
            height={ALTURA + EIXO_X + TOPO}
            role="img"
            aria-label={`${titulo}: feito, planejado e meta por ${semanal ? 'semana' : 'dia'}`}
          >
            <g transform={`translate(0,${TOPO})`}>
              {marcas.map((m) => (
                <g key={m}>
                  <line
                    x1={EIXO_Y}
                    x2={largura}
                    y1={y(m)}
                    y2={y(m)}
                    className="stroke-linha-2"
                    strokeWidth={1}
                  />
                  <text
                    x={EIXO_Y - 6}
                    y={y(m)}
                    dy="0.32em"
                    textAnchor="end"
                    className="fill-texto-4 numeros text-[10px]"
                  >
                    {formatar(m)}
                  </text>
                </g>
              ))}
              {pontos.map((p, i) => {
                const cx = x(i)
                const hFeito = ALTURA - y(p.feito)
                const r = Math.min(4, coluna / 2, hFeito)
                return (
                  <g
                    key={p.inicio}
                    opacity={foco == null || foco === i ? 1 : 0.45}
                    className="transition-opacity duration-150"
                  >
                    {p.planejado > 0 && (
                      <rect
                        x={cx - coluna / 2 - 3}
                        y={y(p.planejado)}
                        width={coluna + 6}
                        height={ALTURA - y(p.planejado)}
                        rx={4}
                        fill="none"
                        strokeWidth={1.25}
                        strokeDasharray="3 2"
                        className="stroke-texto-3"
                      />
                    )}
                    {p.feito > 0 && (
                      <motion.path
                        initial={{ scaleY: 0 }}
                        animate={{ scaleY: 1 }}
                        transition={{
                          type: 'spring',
                          stiffness: 160,
                          damping: 22,
                          delay: Math.min(i * 0.015, 0.3),
                        }}
                        style={{ originY: 1, transformBox: 'fill-box' }}
                        d={`M${cx - coluna / 2},${ALTURA} V${y(p.feito) + r} Q${cx - coluna / 2},${y(p.feito)} ${cx - coluna / 2 + r},${y(p.feito)} H${cx + coluna / 2 - r} Q${cx + coluna / 2},${y(p.feito)} ${cx + coluna / 2},${y(p.feito) + r} V${ALTURA} Z`}
                        className="fill-grupo-marca"
                      />
                    )}
                    {!p.folga && p.meta > 0 && (
                      <line
                        x1={cx - coluna / 2 - 5}
                        x2={cx + coluna / 2 + 5}
                        y1={y(p.meta)}
                        y2={y(p.meta)}
                        strokeWidth={2}
                        strokeLinecap="round"
                        className="stroke-texto"
                      />
                    )}
                    {i % cada === 0 && (
                      <text
                        x={cx}
                        y={ALTURA + 15}
                        textAnchor="middle"
                        className="fill-texto-4 text-[10px]"
                      >
                        {semanal
                          ? formatarDia(p.inicio, 'd/M')
                          : pontos.length <= 10
                            ? NOMES_DIAS_CURTOS[diaDaSemana(p.inicio)]
                            : formatarDia(p.inicio, 'd/M')}
                      </text>
                    )}
                    <rect
                      x={EIXO_Y + banda * i}
                      y={0}
                      width={banda}
                      height={ALTURA}
                      fill="transparent"
                      onMouseEnter={() => setFoco(i)}
                      data-ponto={p.inicio}
                    />
                  </g>
                )
              })}
              <line
                x1={EIXO_Y}
                x2={largura}
                y1={ALTURA}
                y2={ALTURA}
                className="stroke-linha-2"
                strokeWidth={1}
              />
            </g>
          </svg>
        )}
        {foco != null && pontos[foco] && (
          <Dica
            x={x(foco)}
            y={TOPO + y(Math.max(pontos[foco]!.feito, pontos[foco]!.planejado, pontos[foco]!.meta))}
            largura={largura}
            titulo={rotuloDoPonto(pontos[foco]!, semanal)}
            linhas={[
              {
                chave: <ChaveDaLegenda tipo="cheio">{null}</ChaveDaLegenda>,
                valor: formatar(pontos[foco]!.feito),
                rotulo: 'feito',
              },
              {
                chave: <ChaveDaLegenda tipo="contorno">{null}</ChaveDaLegenda>,
                valor: formatar(pontos[foco]!.planejado),
                rotulo: 'planejado',
              },
              {
                chave: <ChaveDaLegenda tipo="traco">{null}</ChaveDaLegenda>,
                valor: pontos[foco]!.folga ? '—' : formatar(pontos[foco]!.meta),
                rotulo: pontos[foco]!.folga ? 'folga' : 'meta',
              },
            ]}
          />
        )}
      </div>
    </CartaoDeGrafico>
  )
}
