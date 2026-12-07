import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronRightIcon, PlusIcon, SearchIcon, XIcon } from 'lucide-react'
import { toast } from 'sonner'
import {
  Button,
  CampoTextoLido,
  Input,
  ToggleGroup,
  ToggleGroupItem,
  DURACAO,
  ITEM_DE_LISTA,
  SUAVE,
} from '@/shared/design-system'
import { cn } from '@/shared/lib/cn'
import { CORES_GRUPO, NOMES_CORES_GRUPO, type CorGrupo } from '@/shared/lib/cores'
import { NOMES_DIAS_CURTOS, type Dia } from '@/shared/lib/datas'
import { formatarDuracao, lerDuracao } from '@/shared/lib/duracao'
import { formatarNumero, lerNumero } from '@/shared/lib/numero'
import { useConsulta } from '@/shared/lib/use-consulta'
import { ajustarReceita, aplicarReceita, type ReceitaAjustada } from '../application/receitas'
import { configPadrao } from '../domain/edicao'
import { periodoDoDia } from '../domain/metas'
import {
  buscarReceitas,
  receitaEmBranco,
  RECEITAS,
  type CampoDeReceita,
  type MetaDeReceita,
  type Receita,
} from '../domain/receitas'
import type { Grupo, TipoCampo } from '../domain/tipos'
import { usePlanilha } from './contexto'
import { EditorOpcoes } from './editar-campo'
import { IconeTipoCampo, LadrilhoGrupo, NOME_DO_TIPO } from './icones'

/** Cartão de uma receita (onboarding e assistente). */
export function CartaoReceita({
  receita,
  marcado,
  onClick,
  seta,
}: {
  receita: Receita
  marcado?: boolean
  onClick: () => void
  seta?: boolean
}) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      aria-pressed={marcado}
      aria-label={receita.nome}
      className={cn(
        'group flex min-h-16 w-full cursor-pointer items-center gap-3 rounded-lg border p-3 text-left transition-colors duration-150',
        marcado
          ? 'border-acao bg-selecao'
          : 'border-linha bg-painel hover:border-linha-2 hover:bg-hover',
      )}
    >
      <LadrilhoGrupo
        grupo={{ id: receita.id, icone: receita.icone, cor: receita.cor }}
        tamanho="g"
        className={cn('rounded-lg transition-shadow', marcado && 'shadow-[0_0_0_2px_var(--acao)]')}
      />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-sm">{receita.nome}</span>
        <span className="truncate text-[12px] text-texto-4">{receita.descricao}</span>
      </span>
      {seta && (
        <ChevronRightIcon className="size-4 text-texto-4 transition-transform group-hover:translate-x-0.5" />
      )}
    </motion.button>
  )
}

function unidadeDaMeta(campo: CampoDeReceita | undefined, meta: MetaDeReceita): string {
  if (meta.agregacao === 'contagem') return 'vezes'
  if (campo?.config.tipo === 'numero') return campo.config.unidade ?? ''
  return ''
}

/** "Estudar [4h] [por dia], [seg a sex], [volta depois]": a meta em uma frase editável. */
export function FraseDaMeta({
  meta,
  campo,
  aoMudar,
}: {
  meta: MetaDeReceita
  campo: CampoDeReceita | undefined
  aoMudar: (m: MetaDeReceita) => void
}) {
  const duracao = meta.agregacao === 'soma' && campo?.config.tipo === 'duracao'
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center gap-2 text-sm text-texto-2">
        <span>{meta.nome}</span>
        <CampoTextoLido<number>
          aria-label={`Quanto: ${meta.nome}`}
          valor={meta.valor}
          aoMudar={(v) => v != null && v > 0 && aoMudar({ ...meta, valor: v })}
          ler={duracao ? lerDuracao : lerNumero}
          formatar={duracao ? formatarDuracao : (n) => formatarNumero(n, 2)}
          sufixo={duracao ? undefined : unidadeDaMeta(campo, meta)}
          className="w-32"
        />
        <ToggleGroup
          type="single"
          value={meta.frequencia}
          onValueChange={(v) =>
            v &&
            aoMudar({
              ...meta,
              frequencia: v as 'dia' | 'semana',
              diasDaSemana:
                v === 'dia' && !meta.diasDaSemana.length
                  ? [0, 1, 2, 3, 4, 5, 6]
                  : meta.diasDaSemana,
            })
          }
        >
          <ToggleGroupItem value="dia" className="h-8 data-[state=on]:bg-cartao">
            por dia
          </ToggleGroupItem>
          <ToggleGroupItem value="semana" className="h-8 data-[state=on]:bg-cartao">
            por semana
          </ToggleGroupItem>
        </ToggleGroup>
      </div>
      {meta.frequencia === 'dia' && (
        <div className="flex gap-1" role="group" aria-label={`Dias: ${meta.nome}`}>
          {NOMES_DIAS_CURTOS.map((n, i) => {
            const ativo = meta.diasDaSemana.includes(i)
            return (
              <button
                key={n}
                type="button"
                aria-pressed={ativo}
                aria-label={n}
                onClick={() =>
                  aoMudar({
                    ...meta,
                    diasDaSemana: ativo
                      ? meta.diasDaSemana.filter((x) => x !== i)
                      : [...meta.diasDaSemana, i].sort(),
                  })
                }
                className={cn(
                  'h-8 flex-1 cursor-pointer rounded-md text-[12px] capitalize transition-colors',
                  ativo ? 'bg-acao text-acao-texto' : 'bg-selecao text-texto-3',
                )}
              >
                {n}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

const TIPOS_RAPIDOS: TipoCampo[] = [
  'duracao',
  'numero',
  'simnao',
  'selecao',
  'texto',
  'avaliacao',
  'horario',
  'multiselecao',
]

/** A proposta do assistente, com cada pedaço ajustável no lugar. */
function temOpcoes(c: CampoDeReceita) {
  return c.config.tipo === 'selecao' || c.config.tipo === 'multiselecao'
}

/** A cor do grupo: oito tons pastel (decisão 0012). */
export function EscolherCorDoGrupo({
  cor,
  aoMudar,
}: {
  cor: CorGrupo
  aoMudar: (c: CorGrupo) => void
}) {
  return (
    <div role="radiogroup" aria-label="Cor do grupo" className="flex flex-wrap gap-1.5">
      {CORES_GRUPO.map((c) => (
        <button
          key={c}
          type="button"
          role="radio"
          aria-checked={c === cor}
          aria-label={NOMES_CORES_GRUPO[c]}
          title={NOMES_CORES_GRUPO[c]}
          onClick={() => aoMudar(c)}
          className={cn(
            `cor-${c}`,
            'grid size-9 cursor-pointer place-items-center rounded-full bg-grupo-fundo transition-shadow',
            c === cor && 'shadow-[0_0_0_2px_var(--cartao),0_0_0_4px_var(--g-marca)]',
          )}
        >
          <span className="size-3.5 rounded-full bg-grupo-marca" />
        </button>
      ))}
    </div>
  )
}

/** As colunas da receita: tirar, acrescentar e, tocando, renomear e mexer nas opções. */
export function ColunasDaReceita({
  ajuste,
  aoMudar,
}: {
  ajuste: ReceitaAjustada
  aoMudar: (a: ReceitaAjustada) => void
}) {
  const [novaColuna, setNovaColuna] = useState<{ nome: string; tipo: TipoCampo } | null>(null)
  const [aberta, setAberta] = useState<number | null>(null)
  const tirarCampo = (i: number) => {
    const campos = ajuste.campos.filter((_, j) => j !== i)
    let meta = ajuste.meta
    if (meta && meta.campo === i) meta = null
    else if (meta && meta.campo > i) meta = { ...meta, campo: meta.campo - 1 }
    aoMudar({ ...ajuste, campos, meta })
  }
  const mudarCampo = (i: number, c: CampoDeReceita) =>
    aoMudar({ ...ajuste, campos: ajuste.campos.map((x, j) => (j === i ? c : x)) })
  const campoAberto = aberta != null ? ajuste.campos[aberta] : undefined
  return (
    <div className="flex flex-col gap-2">
      <ul className="flex flex-wrap gap-1.5">
        <AnimatePresence initial={false}>
          {ajuste.campos.map((c, i) => (
            <motion.li
              key={`${c.nome}-${i}`}
              layout
              {...ITEM_DE_LISTA}
              className={cn(
                'flex h-9 items-center rounded-md border bg-painel pr-1 text-sm transition-colors',
                aberta === i ? 'border-acao' : 'border-linha',
              )}
            >
              <button
                type="button"
                aria-expanded={aberta === i}
                aria-label={`Editar a coluna ${c.nome}`}
                onClick={() => setAberta(aberta === i ? null : i)}
                className="flex h-full cursor-pointer items-center gap-1.5 rounded-l-md pr-1 pl-2.5 hover:bg-hover"
              >
                <IconeTipoCampo tipo={c.config.tipo} />
                {c.nome}
                <span className="text-[12px] text-texto-4">
                  {temOpcoes(c)
                    ? `${c.config.tipo === 'selecao' || c.config.tipo === 'multiselecao' ? c.config.opcoes.length : 0} opções`
                    : NOME_DO_TIPO[c.config.tipo].toLowerCase()}
                </span>
              </button>
              <button
                type="button"
                aria-label={`Tirar ${c.nome}`}
                onClick={() => {
                  setAberta(null)
                  tirarCampo(i)
                }}
                className="grid size-7 cursor-pointer place-items-center rounded-sm text-texto-4 hover:bg-hover hover:text-texto"
                disabled={ajuste.campos.length === 1}
              >
                <XIcon className="size-3.5" />
              </button>
            </motion.li>
          ))}
        </AnimatePresence>
        {novaColuna ? (
          <li className="flex w-full flex-col gap-2 rounded-lg border border-dashed border-linha-2 p-2">
            <Input
              aria-label="Nome da coluna nova"
              autoFocus
              value={novaColuna.nome}
              placeholder="Nome da coluna"
              onChange={(e) => setNovaColuna({ ...novaColuna, nome: e.target.value })}
              className="h-9"
            />
            <div className="flex flex-wrap gap-1">
              {TIPOS_RAPIDOS.map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-pressed={novaColuna.tipo === t}
                  onClick={() => setNovaColuna({ ...novaColuna, tipo: t })}
                  className={cn(
                    'flex h-8 cursor-pointer items-center gap-1 rounded-md px-2 text-[12px] transition-colors',
                    novaColuna.tipo === t ? 'bg-acao text-acao-texto' : 'bg-selecao text-texto-3',
                  )}
                >
                  <IconeTipoCampo
                    tipo={t}
                    className={cn(novaColuna.tipo === t && 'text-acao-texto')}
                  />
                  {NOME_DO_TIPO[t]}
                </button>
              ))}
            </div>
            <div className="flex justify-end gap-1">
              <Button type="button" variant="ghost" size="sm" onClick={() => setNovaColuna(null)}>
                Cancelar
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={!novaColuna.nome.trim()}
                onClick={() => {
                  aoMudar({
                    ...ajuste,
                    campos: [
                      ...ajuste.campos,
                      { nome: novaColuna.nome.trim(), config: configPadrao(novaColuna.tipo) },
                    ],
                  })
                  setNovaColuna(null)
                }}
              >
                Acrescentar
              </Button>
            </div>
          </li>
        ) : (
          <li>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-9 gap-1 border border-dashed border-linha-2 text-texto-3"
              onClick={() => setNovaColuna({ nome: '', tipo: 'numero' })}
            >
              <PlusIcon />
              coluna
            </Button>
          </li>
        )}
      </ul>
      <AnimatePresence initial={false}>
        {campoAberto && aberta != null && (
          <motion.div
            key={aberta}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="flex flex-col gap-3 rounded-lg border border-linha bg-painel p-3">
              <Input
                aria-label="Nome da coluna"
                defaultValue={campoAberto.nome}
                key={`${aberta}-${campoAberto.nome}`}
                onBlur={(e) => {
                  const nome = e.target.value.trim()
                  if (nome && nome !== campoAberto.nome)
                    mudarCampo(aberta, { ...campoAberto, nome })
                }}
                className="h-9"
              />
              {(campoAberto.config.tipo === 'selecao' ||
                campoAberto.config.tipo === 'multiselecao') && (
                <EditorOpcoes
                  opcoes={campoAberto.config.opcoes}
                  aoMudar={(opcoes) =>
                    campoAberto.config.tipo === 'selecao' ||
                    campoAberto.config.tipo === 'multiselecao'
                      ? mudarCampo(aberta, {
                          ...campoAberto,
                          config: { ...campoAberto.config, opcoes },
                        })
                      : undefined
                  }
                />
              )}
              <div className="flex justify-end">
                <Button type="button" size="sm" variant="ghost" onClick={() => setAberta(null)}>
                  Pronto
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function Proposta({
  ajuste,
  aoMudar,
  periodoNomeado,
}: {
  ajuste: ReceitaAjustada
  aoMudar: (a: ReceitaAjustada) => void
  periodoNomeado?: string
}) {
  const metaCampo = ajuste.meta ? ajuste.campos[ajuste.meta.campo] : undefined
  return (
    <div className="flex flex-col gap-5">
      <p className="text-[15px] leading-relaxed text-texto-2">
        Vou criar o grupo{' '}
        <input
          aria-label="Nome do grupo"
          value={ajuste.nome}
          onChange={(e) => aoMudar({ ...ajuste, nome: e.target.value })}
          className="w-[max(6ch,calc(var(--tamanho)*1ch))] rounded-sm border-b border-dashed border-texto-4 bg-transparent px-0.5 text-texto outline-none focus:border-acao"
          style={{ ['--tamanho' as string]: Math.max(4, ajuste.nome.length + 1) }}
        />{' '}
        ({ajuste.receita.tipo === 'ficha' ? 'uma vez por dia' : 'várias vezes por dia'}) com:
      </p>
      <div className="flex flex-col gap-2">
        <span className="text-[13px] text-texto-3">Cor</span>
        <EscolherCorDoGrupo cor={ajuste.cor} aoMudar={(cor) => aoMudar({ ...ajuste, cor })} />
      </div>
      <ColunasDaReceita ajuste={ajuste} aoMudar={aoMudar} />

      <div className="flex flex-col gap-2 border-t border-linha pt-4">
        {ajuste.meta ? (
          <>
            <div className="flex items-center justify-between">
              <p className="text-[13px] text-texto-3">Com a meta</p>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-texto-4"
                onClick={() => aoMudar({ ...ajuste, meta: null })}
              >
                sem meta
              </Button>
            </div>
            <FraseDaMeta
              meta={ajuste.meta}
              campo={metaCampo}
              aoMudar={(meta) => aoMudar({ ...ajuste, meta })}
            />
          </>
        ) : (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="w-fit gap-1 px-2 text-texto-3"
            onClick={() => {
              const i = Math.max(
                0,
                ajuste.campos.findIndex(
                  (c) => c.config.tipo === 'duracao' || c.config.tipo === 'numero',
                ),
              )
              const c = ajuste.campos[i]
              const soma = c?.config.tipo === 'duracao' || c?.config.tipo === 'numero'
              aoMudar({
                ...ajuste,
                meta: {
                  nome: ajuste.nome,
                  campo: i,
                  agregacao: soma ? 'soma' : 'contagem',
                  valor: c?.config.tipo === 'duracao' ? 60 : soma ? 10 : 5,
                  frequencia: soma ? 'dia' : 'semana',
                  diasDaSemana: soma ? [0, 1, 2, 3, 4, 5, 6] : [],
                  politica: { tipo: 'divida' },
                },
              })
            }}
          >
            <PlusIcon />
            Pôr uma meta
          </Button>
        )}
      </div>

      {periodoNomeado && (
        <div className="flex flex-col gap-2 border-t border-linha pt-4">
          <p className="text-[13px] text-texto-3">Vale só para {periodoNomeado} ou para sempre?</p>
          <ToggleGroup
            type="single"
            value={ajuste.onde}
            onValueChange={(v) => v && aoMudar({ ...ajuste, onde: v as 'periodo' | 'sempre' })}
            className="w-full"
          >
            <ToggleGroupItem value="periodo" className="flex-1 data-[state=on]:bg-cartao">
              Só {periodoNomeado}
            </ToggleGroupItem>
            <ToggleGroupItem value="sempre" className="flex-1 data-[state=on]:bg-cartao">
              Sempre
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
      )}
    </div>
  )
}

/** O assistente (jornada 4.4): "O que você quer acompanhar?" → proposta → criar. */
export function Assistente({
  dia,
  aoCriar,
  aoEmBranco,
}: {
  dia: Dia
  aoCriar: (g: Grupo) => void
  aoEmBranco: () => void
}) {
  const r = usePlanilha()
  const [texto, setTexto] = useState('')
  const [ajuste, setAjuste] = useState<ReceitaAjustada | null>(null)
  const { dados } = useConsulta(async () => {
    const [grupos, periodos] = await Promise.all([r.biblioteca.grupos(), r.periodos.periodos()])
    return { grupos, periodo: periodoDoDia(periodos, dia) }
  }, ['assistente', dia])
  const existentes = useMemo(
    () => new Set(dados?.grupos.map((g) => g.nome.toLocaleLowerCase('pt-BR'))),
    [dados],
  )
  const sugestoes = useMemo(() => {
    const lista = texto.trim() ? buscarReceitas(texto) : RECEITAS
    return lista
      .filter((x) => !existentes.has(x.nome.toLocaleLowerCase('pt-BR')))
      .slice(0, texto.trim() ? 4 : 8)
  }, [texto, existentes])
  const periodoNomeado = dados?.periodo && !dados.periodo.padrao ? dados.periodo.nome : undefined

  async function criar() {
    if (!ajuste) return
    const g = await aplicarReceita(r, ajuste, dia)
    toast(`${g.nome} criado`)
    aoCriar(g)
  }

  return (
    <AnimatePresence mode="popLayout" initial={false}>
      {!ajuste ? (
        <motion.div
          key="busca"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0, transition: SUAVE }}
          exit={{ opacity: 0, x: -20, transition: { duration: DURACAO.saida } }}
          className="flex flex-col gap-4"
        >
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-texto-4" />
            <Input
              aria-label="O que você quer acompanhar?"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              placeholder="ler mais, meditar, violão…"
              className="pl-9"
              autoComplete="off"
            />
          </div>
          <div className="flex flex-col gap-2">
            {sugestoes.map((s) => (
              <CartaoReceita
                key={s.id}
                receita={s}
                seta
                onClick={() => setAjuste(ajustarReceita(s))}
              />
            ))}
            {texto.trim() && (
              <CartaoReceita
                receita={{
                  ...receitaEmBranco(texto),
                  descricao: 'Outra coisa: começar do seu jeito',
                }}
                seta
                onClick={() =>
                  setAjuste({
                    ...ajustarReceita(receitaEmBranco(texto)),
                    onde: periodoNomeado ? 'periodo' : 'sempre',
                  })
                }
              />
            )}
          </div>
          <Button
            type="button"
            variant="ghost"
            className="w-fit px-2 text-texto-3"
            onClick={aoEmBranco}
          >
            Começar em branco
          </Button>
        </motion.div>
      ) : (
        <motion.div
          key="proposta"
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0, transition: SUAVE }}
          exit={{ opacity: 0, x: 20, transition: { duration: DURACAO.saida } }}
          className="flex flex-col gap-5"
        >
          <Proposta ajuste={ajuste} aoMudar={setAjuste} periodoNomeado={periodoNomeado} />
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => setAjuste(null)}>
              Voltar
            </Button>
            <Button
              type="button"
              className="flex-1"
              disabled={!ajuste.nome.trim()}
              onClick={() => void criar()}
            >
              Criar {ajuste.nome.trim() || 'grupo'}
            </Button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
