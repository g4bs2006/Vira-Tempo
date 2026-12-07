import { createPortal } from 'react-dom'
import { cn } from '@/shared/lib/cn'
import { classeDaCor, IconeGrupo, type Grupo } from '@/modules/planilha'
import { alvoNoPonto, useArraste, useArrastavel } from './arraste'

/** Grupos para arrastar até a grade e planejar ali (jornada 4.5). Tocar sem arrastar abre o "Planejar". */
export function PaletaDeGrupos({
  grupos,
  aoTocar,
}: {
  grupos: Grupo[]
  aoTocar: (grupoId: string) => void
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5" aria-label="Arraste para planejar">
      <span className="mr-1 text-[12px] text-texto-4">Arraste para planejar:</span>
      {grupos.map((g) => (
        <ItemDaPaleta key={g.id} grupo={g} aoTocar={() => aoTocar(g.id)} />
      ))}
    </div>
  )
}

function ItemDaPaleta({ grupo, aoTocar }: { grupo: Grupo; aoTocar: () => void }) {
  const arraste = useArraste()
  const { desloc, eventos, acabouDeArrastar } = useArrastavel((x, y) => {
    const alvo = alvoNoPonto(x, y)
    if (alvo && arraste) arraste.soltarGrupo(grupo.id, alvo.dia, alvo.minutos)
  })
  return (
    <>
      <button
        type="button"
        data-paleta={grupo.nome}
        {...eventos}
        onClick={() => {
          if (!acabouDeArrastar.current) aoTocar()
        }}
        className={cn(
          classeDaCor(grupo),
          'flex h-8 cursor-grab touch-none items-center gap-1.5 rounded-md bg-grupo-fundo px-2.5 text-[13px] text-grupo-texto transition-[filter] select-none hover:brightness-95',
          desloc && 'opacity-40',
        )}
      >
        <IconeGrupo icone={grupo.icone} className="size-3.5 text-current" />
        {grupo.nome}
      </button>
      {desloc && createPortal(<PonteiroFantasma grupo={grupo} />, document.body)}
    </>
  )
}

/** O bloco que acompanha o mouse enquanto arrasta. */
function PonteiroFantasma({ grupo }: { grupo: Grupo }) {
  return (
    <div
      aria-hidden
      className={cn(
        classeDaCor(grupo),
        'pointer-events-none fixed z-[60] flex h-10 items-center gap-1.5 rounded-md border border-dashed border-grupo-marca bg-grupo-fundo px-2.5 text-[13px] text-grupo-texto shadow-[0_12px_28px_-10px_rgb(0_0_0/0.4)]',
      )}
      style={{ left: 'var(--fantasma-x)', top: 'var(--fantasma-y)' }}
      ref={(el) => {
        if (!el) return
        const mover = (ev: PointerEvent) => {
          el.style.setProperty('--fantasma-x', `${ev.clientX + 8}px`)
          el.style.setProperty('--fantasma-y', `${ev.clientY + 8}px`)
        }
        window.addEventListener('pointermove', mover)
        return () => window.removeEventListener('pointermove', mover)
      }}
    >
      <IconeGrupo icone={grupo.icone} className="size-3.5 text-current" />
      {grupo.nome}
    </div>
  )
}
