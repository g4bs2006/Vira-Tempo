import { CheckIcon } from 'lucide-react'
import { motion } from 'motion/react'
import { AnelProgresso, NumeroAnimado, FILHO_DA_CASCATA } from '@/shared/design-system'
import { cn } from '@/shared/lib/cn'
import { diferencaEmDias, formatarDia, type Dia } from '@/shared/lib/datas'
import { formatarNumero } from '@/shared/lib/numero'
import { formatarQuantidade, IconeGrupo, useEdicao, type MetaDoDia } from '@/modules/planilha'

/** De onde veio a dívida: "de ontem", "de sexta", "de antes". */
function origemDaDivida(m: MetaDoDia, dia: Dia): string {
  const a = m.anterior
  if (!a) return 'de antes'
  if (m.meta.frequencia === 'semana') return 'da semana passada'
  const dif = diferencaEmDias(a.inicio, dia)
  if (dif === 1) return 'de ontem'
  if (dif < 7) return `de ${formatarDia(a.inicio, 'EEEE').replace('-feira', '')}`
  return 'de antes'
}

/** Uma meta do dia: progresso, feito × meta já com a dívida, e de onde veio a dívida. */
export function CartaoMeta({ meta: m, dia }: { meta: MetaDoDia; dia: Dia }) {
  const { campo, ocorrencia: o, meta } = m
  // Número em mono; a unidade ("pág.", "copos") fica no texto normal.
  const unidade =
    meta.agregacao === 'soma' && campo.config.tipo === 'numero' ? campo.config.unidade : undefined
  const fmt = (n: number) =>
    unidade ? formatarNumero(n, 0) : formatarQuantidade(campo, n, meta.agregacao)
  const comUnidade = (no: React.ReactNode) => (
    <>
      {no}
      {unidade && <span className="font-sans text-[0.92em] text-texto-3"> {unidade}</span>}
    </>
  )
  const semanal = meta.frequencia === 'semana'
  const { editarMeta } = useEdicao()
  return (
    <motion.button
      type="button"
      variants={FILHO_DA_CASCATA}
      layout="position"
      data-meta={meta.nome}
      aria-label={`Editar meta ${meta.nome}`}
      onClick={() => editarMeta(meta.id, dia)}
      whileTap={{ scale: 0.99 }}
      className="flex cursor-pointer items-center gap-3.5 rounded-xl border border-linha bg-cartao p-3.5 text-left transition-colors duration-150 hover:border-linha-2"
    >
      <AnelProgresso valor={m.fracao} tom={m.atingida ? 'ok' : 'neutro'} tamanho={46} espessura={4}>
        {m.atingida ? (
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 500, damping: 22 }}
          >
            <CheckIcon className="size-4 text-ok" strokeWidth={2.5} />
          </motion.span>
        ) : (
          <IconeGrupo icone={m.grupo.icone} className="size-4" />
        )}
      </AnelProgresso>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="truncate text-[15px] font-normal">{meta.nome}</h3>
          {semanal && <span className="shrink-0 text-xs text-texto-4">na semana</span>}
        </div>
        <p className="numeros text-[15px] text-texto-2">
          {comUnidade(
            <NumeroAnimado
              valor={o.feito}
              formatar={fmt}
              className={cn(m.atingida ? 'text-ok' : 'text-texto')}
            />,
          )}
          <span className="font-sans text-texto-4"> de </span>
          {comUnidade(<NumeroAnimado valor={o.metaDoDia} formatar={fmt} />)}
        </p>
        {m.divida > 0 && (
          <p className="truncate text-[13px] text-texto-3" data-divida>
            <span className="numeros">{fmt(o.base)}</span>
            {unidade && ` ${unidade}`} +{' '}
            <span className="numeros text-atencao">{fmt(m.divida)}</span>
            {unidade && <span className="text-atencao"> {unidade}</span>} que ficou{' '}
            {origemDaDivida(m, dia)}
          </p>
        )}
      </div>
    </motion.button>
  )
}
