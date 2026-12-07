import { useEffect, useRef, useState, type ReactNode } from 'react'
import { TableIcon } from 'lucide-react'
import { Button } from '@/shared/design-system'
import { cn } from '@/shared/lib/cn'

/** Largura do container, para o SVG desenhar em pixels de verdade. */
export function useLargura<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [largura, setLargura] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setLargura(Math.floor(e!.contentRect.width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return { ref, largura }
}

/** Marcas da escala: 0 e dois degraus "redondos" até o máximo. */
export function escala(maximo: number): { max: number; marcas: number[] } {
  if (maximo <= 0) return { max: 1, marcas: [0, 1] }
  const bruto = maximo / 2
  const potencia = 10 ** Math.floor(Math.log10(bruto))
  const passo = [1, 2, 2.5, 5, 10].map((m) => m * potencia).find((p) => p >= bruto) ?? bruto
  return { max: passo * 2, marcas: [0, passo, passo * 2] }
}

/** Escala com negativos (saldo). */
export function escalaComZero(minimo: number, maximo: number) {
  const alcance = Math.max(Math.abs(minimo), Math.abs(maximo), 1)
  const { max, marcas } = escala(alcance)
  const negativos =
    minimo < 0
      ? marcas
          .slice(1)
          .map((m) => -m)
          .reverse()
      : []
  const positivos = maximo > 0 ? marcas.slice(1) : []
  return {
    min: minimo < 0 ? -max : 0,
    max: maximo > 0 ? max : 0,
    marcas: [...negativos, 0, ...positivos],
  }
}

/** O cartão de um gráfico: título, legenda, o gráfico e a tabela (o mesmo dado em texto). */
export function CartaoDeGrafico({
  titulo,
  subtitulo,
  legenda,
  tabela,
  children,
  className,
}: {
  titulo: string
  subtitulo?: string
  legenda?: ReactNode
  tabela: ReactNode
  children: ReactNode
  className?: string
}) {
  const [emTabela, setEmTabela] = useState(false)
  return (
    <section
      aria-label={titulo}
      className={cn(
        'flex min-w-0 flex-col gap-3 rounded-xl border border-linha bg-cartao p-4',
        className,
      )}
    >
      <header className="flex items-start gap-2">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h2 className="text-[15px]">{titulo}</h2>
          {subtitulo && <p className="text-[13px] text-texto-3">{subtitulo}</p>}
        </div>
        <Button
          variant="ghost"
          size="sm"
          aria-pressed={emTabela}
          onClick={() => setEmTabela((t) => !t)}
          className="-mr-2 gap-1.5 text-texto-3"
        >
          <TableIcon />
          {emTabela ? 'Gráfico' : 'Tabela'}
        </Button>
      </header>
      {legenda && !emTabela && (
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-texto-3">{legenda}</div>
      )}
      {emTabela ? (
        <div className="max-h-72 barra-rolagem-fina overflow-auto">{tabela}</div>
      ) : (
        children
      )}
    </section>
  )
}

export function ChaveDaLegenda({
  tipo,
  children,
}: {
  tipo: 'cheio' | 'contorno' | 'traco' | 'linha' | 'divida'
  children: ReactNode
}) {
  return (
    <span className="flex items-center gap-1.5">
      <svg width="14" height="10" aria-hidden className="shrink-0">
        {tipo === 'cheio' && (
          <rect x="2" y="0" width="10" height="10" rx="2" className="fill-grupo-marca" />
        )}
        {tipo === 'contorno' && (
          <rect
            x="2.5"
            y="0.5"
            width="9"
            height="9"
            rx="2"
            fill="none"
            strokeDasharray="2 1.5"
            className="stroke-texto-3"
          />
        )}
        {tipo === 'traco' && (
          <line
            x1="1"
            x2="13"
            y1="5"
            y2="5"
            strokeWidth="2"
            strokeLinecap="round"
            className="stroke-texto"
          />
        )}
        {tipo === 'linha' && (
          <line
            x1="1"
            x2="13"
            y1="5"
            y2="5"
            strokeWidth="2"
            strokeLinecap="round"
            className="stroke-texto"
          />
        )}
        {tipo === 'divida' && (
          <rect x="1" y="1" width="12" height="8" rx="1.5" className="fill-atencao/20" />
        )}
      </svg>
      {children}
    </span>
  )
}

/** Tooltip: valores na frente, rótulos depois. Texto em tokens de texto, nunca na cor da marca. */
export function Dica({
  x,
  y,
  largura,
  titulo,
  linhas,
}: {
  x: number
  y: number
  largura: number
  titulo: string
  linhas: { chave: ReactNode; valor: string; rotulo: string }[]
}) {
  const esquerda = Math.min(Math.max(x - 90, 0), Math.max(0, largura - 180))
  return (
    <div
      role="tooltip"
      className="pointer-events-none absolute z-10 w-[180px] rounded-lg border border-linha-2 bg-cartao px-3 py-2 text-[12px] shadow-[0_8px_24px_-8px_rgb(0_0_0/0.25)]"
      style={{ left: esquerda, top: Math.max(0, y - 8), transform: 'translateY(-100%)' }}
    >
      <p className="mb-1 text-texto-3">{titulo}</p>
      {linhas.map((l) => (
        <p key={l.rotulo} className="flex items-center gap-1.5">
          {l.chave}
          <span className="numeros text-texto">{l.valor}</span>
          <span className="text-texto-3">{l.rotulo}</span>
        </p>
      ))}
    </div>
  )
}
