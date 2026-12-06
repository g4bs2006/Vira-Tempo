import { motion, useReducedMotion } from 'motion/react'

/** O ícone do app: uma ampulheta simples, de traço, numa cor só. */
export function Ampulheta({
  className,
  virando = false,
}: {
  className?: string
  virando?: boolean
}) {
  const reduzir = useReducedMotion()
  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
      animate={virando && !reduzir ? { rotate: [0, 0, 180, 180] } : undefined}
      transition={
        virando
          ? { duration: 3.2, times: [0, 0.6, 0.85, 1], repeat: Infinity, ease: [0.65, 0, 0.35, 1] }
          : undefined
      }
    >
      <path d="M6 3h12M6 21h12" />
      <path d="M7.5 3v2.6c0 2.1 1.4 3.6 3.2 4.8L12 11.3l1.3-.9c1.8-1.2 3.2-2.7 3.2-4.8V3" />
      <path d="M7.5 21v-2.6c0-2.1 1.4-3.6 3.2-4.8l1.3-.9 1.3.9c1.8 1.2 3.2 2.7 3.2 4.8V21" />
      <path d="M10 19.2h4" opacity={0.6} />
    </motion.svg>
  )
}
