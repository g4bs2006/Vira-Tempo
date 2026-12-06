import {
  createContext,
  useContext,
  useRef,
  useState,
  type PointerEvent as EventoDePonteiro,
} from 'react'
import type { Dia } from '@/shared/lib/datas'

/** Altura de uma hora na grade, em px. */
export const HORA = 52

/** A coluna de dia e o horário (de 15 em 15 min) sob um ponto da tela. */
export function alvoNoPonto(x: number, y: number): { dia: Dia; minutos: number } | null {
  const coluna = document
    .elementsFromPoint(x, y)
    .find((el): el is HTMLElement => el instanceof HTMLElement && !!el.dataset.colunaDia)
  if (!coluna) return null
  const topo = coluna.getBoundingClientRect().top
  const minutos = Math.floor((((y - topo) / HORA) * 60) / 15) * 15
  return { dia: coluna.dataset.colunaDia!, minutos: Math.max(0, Math.min(minutos, 23 * 60 + 45)) }
}

interface AcoesDeArraste {
  mover: (entradaId: string, dia: Dia, inicio: number) => void
  soltarGrupo: (grupoId: string, dia: Dia, inicio: number) => void
}

const Contexto = createContext<AcoesDeArraste | null>(null)
export const ArrasteProvider = Contexto.Provider
export const useArraste = () => useContext(Contexto)

/**
 * Arrastar com o mouse (no toque, arrastar é rolar a agenda). Devolve os
 * eventos para pôr no elemento, o deslocamento atual e se acabou de arrastar
 * (para o clique que termina o arraste não abrir nada).
 */
export function useArrastavel(aoSoltar: (x: number, y: number) => void) {
  const inicio = useRef<{ x: number; y: number; ativo: boolean } | null>(null)
  const acabouDeArrastar = useRef(false)
  const [desloc, setDesloc] = useState<{ x: number; y: number } | null>(null)
  return {
    desloc,
    acabouDeArrastar,
    eventos: {
      onPointerDown: (ev: EventoDePonteiro<HTMLElement>) => {
        if (ev.pointerType !== 'mouse' || ev.button !== 0) return
        inicio.current = { x: ev.clientX, y: ev.clientY, ativo: false }
        ev.currentTarget.setPointerCapture(ev.pointerId)
      },
      onPointerMove: (ev: EventoDePonteiro<HTMLElement>) => {
        const s = inicio.current
        if (!s) return
        const x = ev.clientX - s.x
        const y = ev.clientY - s.y
        if (!s.ativo && Math.hypot(x, y) > 5) s.ativo = true
        if (s.ativo) setDesloc({ x, y })
      },
      onPointerUp: (ev: EventoDePonteiro<HTMLElement>) => {
        const s = inicio.current
        inicio.current = null
        if (!s?.ativo) return
        setDesloc(null)
        acabouDeArrastar.current = true
        setTimeout(() => (acabouDeArrastar.current = false), 0)
        aoSoltar(ev.clientX, ev.clientY)
      },
      onPointerCancel: () => {
        inicio.current = null
        setDesloc(null)
      },
    },
  }
}
