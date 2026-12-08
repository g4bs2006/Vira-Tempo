import { CheckIcon, FlameIcon, TriangleAlertIcon } from 'lucide-react'
import { motion } from 'motion/react'
import { AnelProgresso, NumeroAnimado, FILHO_DA_CASCATA } from '@/shared/design-system'
import { cn } from '@/shared/lib/cn'
import { Avatar, useEspacosOpcional } from '@/modules/espacos'
import { diferencaEmDias, formatarDia, type Dia } from '@/shared/lib/datas'
import { formatarNumero } from '@/shared/lib/numero'
import {
  classeDaCor,
  formatarQuantidade,
  IconeGrupo,
  useEdicao,
  type MetaDoDia,
} from '@/modules/planilha'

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
  // "R$" vem antes do número; "vezes" vira "vez" no singular
  const antes = unidade === 'R$'
  const nomeDa = (n: number) => (unidade === 'vezes' && n === 1 ? 'vez' : unidade)
  const comUnidade = (no: React.ReactNode, n: number) => (
    <>
      {antes && <span className="font-sans text-[0.92em] text-texto-3">{unidade} </span>}
      {no}
      {unidade && !antes && (
        <span className="font-sans text-[0.92em] text-texto-3"> {nomeDa(n)}</span>
      )}
    </>
  )
  /** Quantidade em texto corrido (avisos de dívida e de limite). */
  const qtd = (n: number, sinal = '') => (
    <>
      {antes && `${unidade} `}
      <span className="numeros">
        {sinal}
        {fmt(n)}
      </span>
      {unidade && !antes && ` ${nomeDa(n)}`}
    </>
  )
  const semanal = meta.frequencia === 'semana'
  // limite: "no máximo" (decisão 0014) — passar é o problema, ficar dentro é cumprir
  const limite = meta.sentido === 'maximo'
  const zero = limite && o.metaDoDia === 0
  const tomAnel = m.estourou ? 'risco' : m.atingida && !limite ? 'ok' : 'grupo'
  const espacos = useEspacosOpcional()
  const dono = espacos?.compartilhado && meta.pessoaId ? espacos.membroDe(meta.pessoaId) : undefined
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
      className={cn(
        classeDaCor(m.grupo),
        'flex cursor-pointer items-center gap-3.5 rounded-xl border border-linha bg-cartao p-3.5 text-left transition-colors duration-150 hover:border-grupo-marca',
      )}
    >
      <AnelProgresso valor={m.fracao} tom={tomAnel} tamanho={46} espessura={4}>
        {m.atingida && !limite ? (
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 500, damping: 22 }}
          >
            <CheckIcon className="size-4 text-ok" strokeWidth={2.5} />
          </motion.span>
        ) : (
          <span className="grid size-[34px] place-items-center rounded-full bg-grupo-fundo">
            <IconeGrupo icone={m.grupo.icone} className="size-4 text-grupo-texto" />
          </span>
        )}
      </AnelProgresso>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="flex min-w-0 items-center gap-1.5 text-[15px] font-normal">
            {dono && <Avatar membro={dono} tamanho="p" className="size-5" />}
            <span className="truncate">{meta.nome}</span>
          </h3>
          {semanal && <span className="shrink-0 text-xs text-texto-4">na semana</span>}
        </div>
        <p className="numeros text-[15px] text-texto-2">
          {comUnidade(
            <NumeroAnimado
              valor={o.feito}
              formatar={fmt}
              className={cn(
                m.estourou ? 'text-risco' : m.atingida && !limite ? 'text-ok' : 'text-texto',
              )}
            />,
            o.feito,
          )}
          <span className="font-sans text-texto-4">{limite ? ' de no máximo ' : ' de '}</span>
          {comUnidade(<NumeroAnimado valor={o.metaDoDia} formatar={fmt} />, o.metaDoDia)}
        </p>
        {m.estourou && (
          <p className="flex items-center gap-1.5 text-[12px] text-risco" data-estourou>
            <TriangleAlertIcon className="size-3.5" />
            passou {qtd(o.feito - o.metaDoDia)} do limite
          </p>
        )}
        {m.divida > 0 && (
          <p className="flex min-w-0 items-center gap-1.5 text-[12px]" data-divida>
            <span className="truncate rounded-md bg-divida-suave px-1.5 py-0.5 text-divida-suave-texto">
              {limite ? (
                <>
                  {qtd(m.divida, '−')} pelo que passou {origemDaDivida(m, dia)}
                </>
              ) : (
                <>
                  {qtd(m.divida, '+')} que ficou {origemDaDivida(m, dia)}
                </>
              )}
            </span>
          </p>
        )}
        {limite && !m.estourou && m.sequencia > 0 && (
          <p className="flex items-center gap-1.5 text-[12px]" data-sequencia>
            <span className="flex items-center gap-1 rounded-md bg-ok-suave px-1.5 py-0.5 text-ok-suave-texto">
              <FlameIcon className="size-3" />
              <span className="numeros">{m.sequencia}</span>
              {semanal
                ? m.sequencia === 1
                  ? ' semana dentro'
                  : ' semanas seguidas dentro'
                : zero
                  ? m.sequencia === 1
                    ? ' dia limpo'
                    : ' dias limpos'
                  : m.sequencia === 1
                    ? ' dia dentro'
                    : ' dias seguidos dentro'}
            </span>
          </p>
        )}
        {!limite && m.atingida && m.divida === 0 && (
          <p className="flex items-center gap-1.5 text-[12px]">
            <span className="flex items-center gap-1 rounded-md bg-ok-suave px-1.5 py-0.5 text-ok-suave-texto">
              <CheckIcon className="size-3" strokeWidth={2.5} /> cumprida
            </span>
          </p>
        )}
      </div>
    </motion.button>
  )
}
