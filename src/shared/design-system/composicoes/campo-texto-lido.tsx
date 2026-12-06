import { useState } from 'react'
import { cn } from '@/shared/lib/cn'
import { Input } from '../ui/input'

/**
 * Campo de texto que lê um valor (duração, número) ao sair do campo.
 * Sem controle nativo de número: `inputMode="decimal"` traz o teclado certo.
 */
export function CampoTextoLido<T>({
  valor,
  aoMudar,
  ler,
  formatar,
  placeholder,
  className,
  autoFocus,
  sufixo,
  id,
  'aria-label': ariaLabel,
}: {
  valor: T | null
  aoMudar: (v: T | null) => void
  ler: (texto: string) => T | null
  formatar: (v: T) => string
  placeholder?: string
  className?: string
  autoFocus?: boolean
  sufixo?: string
  id?: string
  'aria-label'?: string
}) {
  const [texto, setTexto] = useState<string | null>(null)
  const exibido = texto ?? (valor == null ? '' : formatar(valor))
  const invalido = texto != null && texto.trim() !== '' && ler(texto) == null

  function confirmar() {
    if (texto == null) return
    if (texto.trim() === '') aoMudar(null)
    else {
      const v = ler(texto)
      if (v != null) aoMudar(v)
    }
    setTexto(null)
  }

  return (
    <div className={cn('relative', className)}>
      <Input
        id={id}
        aria-label={ariaLabel}
        inputMode="decimal"
        autoComplete="off"
        autoFocus={autoFocus}
        value={exibido}
        placeholder={placeholder}
        aria-invalid={invalido || undefined}
        onChange={(e) => setTexto(e.target.value)}
        onBlur={confirmar}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            confirmar()
            ;(e.target as HTMLInputElement).blur()
          }
          if (e.key === 'Escape') setTexto(null)
        }}
        className={cn('numeros', sufixo && 'pr-14')}
      />
      {sufixo && (
        <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-texto-4">
          {sufixo}
        </span>
      )}
    </div>
  )
}
