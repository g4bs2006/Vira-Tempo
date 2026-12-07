import { useState } from 'react'
import { cn } from '@/shared/lib/cn'
import { iniciais, type Membro } from '../domain/espaco'

/** A foto da pessoa; sem foto (ou se não carregar), as iniciais na cor dela. O nome vem em title/aria. */
export function Avatar({
  membro,
  nome,
  foto,
  tamanho = 'm',
  className,
}: {
  membro?: Pick<Membro, 'nome' | 'cor'> & { foto?: string | null }
  nome?: string
  /** Para quando não há membro (ex.: a sua foto no espaço pessoal). */
  foto?: string | null
  tamanho?: 'p' | 'm' | 'g' | 'x'
  className?: string
}) {
  const texto = membro?.nome ?? nome ?? '?'
  const endereco = foto ?? membro?.foto ?? null
  const [quebrou, setQuebrou] = useState<string | null>(null)
  const comFoto = !!endereco && quebrou !== endereco
  return (
    <span
      title={texto}
      aria-label={texto}
      role="img"
      className={cn(
        `cor-${membro?.cor ?? 'lavanda'}`,
        'inline-grid shrink-0 place-items-center overflow-hidden rounded-full font-medium',
        comFoto ? 'bg-painel' : 'bg-grupo-marca text-cartao',
        tamanho === 'p' && 'size-4 text-[8px]',
        tamanho === 'm' && 'size-6 text-[10px]',
        tamanho === 'g' && 'size-9 text-[13px]',
        tamanho === 'x' && 'size-20 text-2xl',
        className,
      )}
    >
      {comFoto ? (
        <img
          src={endereco}
          alt=""
          loading="lazy"
          decoding="async"
          draggable={false}
          onError={() => setQuebrou(endereco)}
          className="size-full object-cover"
        />
      ) : (
        iniciais(texto)
      )}
    </span>
  )
}
