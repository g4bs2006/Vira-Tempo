import { formatarDuracao, lerDuracao } from '@/shared/lib/duracao'
import { cn } from '@/shared/lib/cn'
import { CampoTextoLido } from './campo-texto-lido'

const HORAS = [0, 1, 2, 3, 4, 5, 6, 7, 8]
const MINUTOS = [0, 5, 10, 15, 20, 30, 40, 45, 50]

function Botao({
  ativo,
  onClick,
  rotulo,
  children,
}: {
  ativo: boolean
  onClick: () => void
  rotulo: string
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={ativo}
      aria-label={rotulo}
      onClick={onClick}
      className={cn(
        'h-10 min-w-0 cursor-pointer rounded-md border numeros text-sm transition-colors duration-150',
        ativo
          ? 'border-acao bg-acao text-acao-texto'
          : 'border-linha-2 bg-cartao text-texto-2 hover:bg-hover',
      )}
    >
      {children}
    </button>
  )
}

/**
 * Duração em horas e minutos: dois toques (2h + 30 = 2h30) ou digitando
 * ("2" = 2h, "45" = 45min, "1h30"). Guarda em minutos.
 */
export function SeletorDuracao({
  valor,
  aoMudar,
  id,
  rotulo,
  autoFocus,
}: {
  valor: number | null
  aoMudar: (minutos: number | null) => void
  id?: string
  rotulo?: string
  autoFocus?: boolean
}) {
  const h = valor == null ? null : Math.floor(valor / 60)
  const m = valor == null ? null : valor % 60
  return (
    <div className="flex flex-col gap-2.5">
      <CampoTextoLido<number>
        id={id}
        aria-label={rotulo}
        valor={valor}
        aoMudar={aoMudar}
        ler={lerDuracao}
        formatar={formatarDuracao}
        placeholder="2h30 ou 2"
        autoFocus={autoFocus}
      />
      <div className="flex flex-col gap-1.5">
        <span className="text-[12px] text-texto-4">Horas</span>
        <div role="group" aria-label="Horas" className="grid grid-cols-9 gap-1">
          {HORAS.map((x) => (
            <Botao
              key={x}
              rotulo={`${x} ${x === 1 ? 'hora' : 'horas'}`}
              ativo={h === x}
              onClick={() => aoMudar(x * 60 + (m ?? 0))}
            >
              {x}h
            </Botao>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="text-[12px] text-texto-4">Minutos</span>
        <div role="group" aria-label="Minutos" className="grid grid-cols-9 gap-1">
          {MINUTOS.map((x) => (
            <Botao
              key={x}
              rotulo={`${x} minutos`}
              ativo={m === x && valor != null}
              onClick={() => aoMudar((h ?? 0) * 60 + x)}
            >
              {x}
            </Botao>
          ))}
        </div>
      </div>
    </div>
  )
}
