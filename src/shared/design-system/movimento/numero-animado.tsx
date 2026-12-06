import { animate, useMotionValue, useReducedMotion, useTransform, motion } from 'motion/react'
import { useEffect } from 'react'

/** Número que conta até o valor novo. */
export function NumeroAnimado({
  valor,
  formatar = (n) => String(Math.round(n)),
  className,
}: {
  valor: number
  formatar?: (n: number) => string
  className?: string
}) {
  const reduzir = useReducedMotion()
  const mv = useMotionValue(valor)
  const texto = useTransform(mv, (v) => formatar(v))
  useEffect(() => {
    if (reduzir) {
      mv.set(valor)
      return
    }
    const c = animate(mv, valor, { duration: 0.6, ease: [0.22, 1, 0.36, 1] })
    return () => c.stop()
  }, [valor, reduzir, mv])
  return <motion.span className={className}>{texto}</motion.span>
}
