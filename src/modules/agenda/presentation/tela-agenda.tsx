import { motion } from 'motion/react'
import { TableIcon } from 'lucide-react'
import { Link } from 'react-router'
import { Ampulheta, Button, CASCATA, FILHO_DA_CASCATA } from '@/shared/design-system'

const VISOES = ['Dia', '4 dias', 'Semana', 'Mês']

/** Espaço reservado: as 4 visões da agenda chegam na leva 2. */
export function TelaAgenda() {
  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1.5">
        <p className="text-[13px] text-texto-4">Agenda</p>
        <h1 className="text-2xl leading-tight md:text-[28px]">Em breve</h1>
      </header>
      <motion.section
        variants={CASCATA}
        initial="initial"
        animate="animate"
        className="flex flex-col items-center gap-5 rounded-xl border border-linha bg-cartao px-6 py-14 text-center"
      >
        <motion.div
          variants={FILHO_DA_CASCATA}
          className="grid size-16 place-items-center rounded-2xl bg-painel text-texto-2 shadow-[0_0_0_1px_var(--linha)]"
        >
          <Ampulheta className="size-8" virando />
        </motion.div>
        <motion.div variants={FILHO_DA_CASCATA} className="flex max-w-sm flex-col gap-2">
          <h2 className="text-lg">A agenda está virando a ampulheta</h2>
          <p className="text-sm text-texto-3">
            Eventos, blocos planejados com contorno e realizados preenchidos, e as tarefas numa
            faixa de dia inteiro.
          </p>
        </motion.div>
        <motion.div variants={FILHO_DA_CASCATA} className="flex flex-wrap justify-center gap-1.5">
          {VISOES.map((v) => (
            <span
              key={v}
              className="rounded-md border border-dashed border-linha-2 px-3 py-1.5 text-[13px] text-texto-3"
            >
              {v}
            </span>
          ))}
        </motion.div>
        <motion.div variants={FILHO_DA_CASCATA}>
          <Button variant="outline" asChild>
            <Link to="/dia">
              <TableIcon />
              Abrir a planilha de hoje
            </Link>
          </Button>
        </motion.div>
      </motion.section>
    </div>
  )
}
