import { FiltroPessoa, useEspacosOpcional } from '@/modules/espacos'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import {
  Button,
  CampoTextoLido,
  Input,
  Label,
  ToggleGroup,
  ToggleGroupItem,
} from '@/shared/design-system'
import { cn } from '@/shared/lib/cn'
import { NOMES_DIAS_CURTOS, type Dia } from '@/shared/lib/datas'
import { formatarDuracao, lerDuracao } from '@/shared/lib/duracao'
import { formatarNumero, lerNumero } from '@/shared/lib/numero'
import { criarMeta, excluirMeta, restaurarMeta, salvarMetaEditada } from '../application/edicao'
import { alvoAtual, politicaPadrao } from '../domain/edicao'
import type { Campo, Grupo, Meta, PoliticaSaldo } from '../domain/tipos'
import { formatarQuantidade } from '../domain/valores'
import { usePlanilha } from './contexto'
import { IconeGrupo, IconeTipoCampo } from './icones'

/** Campos que dá para somar; os outros contam quantas vezes. */
const soma = (c: Campo) => c.config.tipo === 'duracao' || c.config.tipo === 'numero'

function CampoQuantidade({
  campo,
  agregacao,
  valor,
  aoMudar,
  id,
}: {
  campo: Campo
  agregacao: 'soma' | 'contagem'
  valor: number | null
  aoMudar: (v: number | null) => void
  id?: string
}) {
  if (agregacao === 'soma' && campo.config.tipo === 'duracao')
    return (
      <CampoTextoLido<number>
        id={id}
        valor={valor}
        aoMudar={aoMudar}
        ler={lerDuracao}
        formatar={formatarDuracao}
        placeholder="4h"
      />
    )
  const unidade =
    agregacao === 'soma' && campo.config.tipo === 'numero' ? campo.config.unidade : 'vezes'
  return (
    <CampoTextoLido<number>
      id={id}
      valor={valor}
      aoMudar={aoMudar}
      ler={lerNumero}
      formatar={(n) => formatarNumero(n, 2)}
      sufixo={unidade}
      placeholder="0"
    />
  )
}

/** Meta: o que conta, quanto, quando vale e o que acontece se faltar. */
export function FormularioMeta({
  meta,
  grupos,
  campos,
  dia,
  aoTerminar,
}: {
  meta?: Meta
  grupos: Grupo[]
  campos: Map<string, Campo>
  dia: Dia
  aoTerminar: () => void
}) {
  const r = usePlanilha()
  const [grupoId, setGrupoId] = useState(meta?.grupoId ?? grupos[0]?.id ?? '')
  const grupo = grupos.find((g) => g.id === grupoId)
  const camposDoGrupo = useMemo(
    () => (grupo ? grupo.campoIds.map((id) => campos.get(id)).filter((c): c is Campo => !!c) : []),
    [grupo, campos],
  )
  const [campoId, setCampoId] = useState(
    meta?.campoId ?? camposDoGrupo.find(soma)?.id ?? camposDoGrupo[0]?.id ?? '',
  )
  const campo = campos.get(campoId)
  const agregacao: 'soma' | 'contagem' =
    meta?.agregacao ?? (campo && soma(campo) ? 'soma' : 'contagem')
  const [nome, setNome] = useState(meta?.nome ?? '')
  const [valor, setValor] = useState<number | null>(meta ? alvoAtual(meta, dia) : null)
  const [frequencia, setFrequencia] = useState<Meta['frequencia']>(meta?.frequencia ?? 'dia')
  // "pelo menos" ou "no máximo" (limite, decisão 0014)
  const [sentido, setSentido] = useState<'minimo' | 'maximo'>(meta?.sentido ?? 'minimo')
  const limite = sentido === 'maximo'
  const [dias, setDias] = useState<number[]>(
    meta?.diasDaSemana.length ? meta.diasDaSemana : [0, 1, 2, 3, 4, 5, 6],
  )
  const [politica, setPolitica] = useState<PoliticaSaldo>(
    meta?.politica ?? (campo ? politicaPadrao(campo.config.tipo) : { tipo: 'divida' }),
  )
  // espaço compartilhado: de quem é a meta (decisão 0013)
  const espacos = useEspacosOpcional()
  const [pessoa, setPessoa] = useState<string | null>(meta?.pessoaId ?? null)
  const [umaParaCada, setUmaParaCada] = useState(false)
  const teto = politica.tipo === 'sem' ? null : (politica.tetoPorOcorrencia ?? null)
  const valorAntigo = meta ? alvoAtual(meta, dia) : null

  const pronto =
    !!campo &&
    valor != null &&
    (limite ? valor >= 0 : valor > 0) &&
    (frequencia === 'semana' || dias.length > 0)

  async function salvar() {
    if (!campo || valor == null) return
    const nomeFinal = nome.trim() || grupo?.nome || campo.nome
    if (meta) {
      await salvarMetaEditada(
        r,
        meta,
        {
          nome: nomeFinal,
          valor,
          frequencia,
          diasDaSemana: frequencia === 'dia' ? dias : [],
          politica,
          sentido,
          ...(espacos?.compartilhado ? { pessoaId: pessoa } : {}),
        },
        dia,
      )
      toast('Meta salva')
    } else {
      const base = {
        nome: nomeFinal,
        grupoId,
        campoId,
        agregacao,
        frequencia,
        diasDaSemana: frequencia === 'dia' ? dias : [],
        politica,
        sentido,
        valor,
        dia,
      }
      // "cada um estuda 4h": uma meta por pessoa, de uma vez
      if (espacos?.compartilhado && umaParaCada) {
        for (const m of espacos.membros) await criarMeta(r, { ...base, pessoaId: m.usuarioId })
        toast(`${espacos.membros.length} metas criadas, uma para cada pessoa`)
      } else {
        await criarMeta(r, {
          ...base,
          ...(espacos?.compartilhado && pessoa ? { pessoaId: pessoa } : {}),
        })
        toast('Meta criada')
      }
    }
    aoTerminar()
  }

  const fmt = (n: number) => (campo ? formatarQuantidade(campo, n, agregacao) : String(n))

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault()
        void salvar()
      }}
    >
      {espacos?.compartilhado && (
        <div className="flex flex-col gap-2">
          <Label>De quem</Label>
          {!umaParaCada && (
            <FiltroPessoa valor={pessoa} aoMudar={setPessoa} todos="A casa toda" rotulo="De quem" />
          )}
          {!meta && (
            <button
              type="button"
              role="switch"
              aria-checked={umaParaCada}
              onClick={() => setUmaParaCada((v) => !v)}
              className={cn(
                'flex h-9 w-fit cursor-pointer items-center gap-2 rounded-full border px-3 text-[13px] transition-colors',
                umaParaCada
                  ? 'border-acao bg-acao-suave text-acao-suave-texto'
                  : 'border-dashed border-linha-2 text-texto-3 hover:bg-hover',
              )}
            >
              Uma meta para cada pessoa
            </button>
          )}
        </div>
      )}
      {!meta && (
        <div className="flex flex-col gap-2">
          <Label>O que conta</Label>
          <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Grupo">
            {grupos.map((g) => (
              <Escolha
                key={g.id}
                ativo={g.id === grupoId}
                onClick={() => {
                  setGrupoId(g.id)
                  const cs = g.campoIds.map((id) => campos.get(id)).filter((c): c is Campo => !!c)
                  const novo = cs.find(soma) ?? cs[0]
                  setCampoId(novo?.id ?? '')
                  if (novo) setPolitica(politicaPadrao(novo.config.tipo))
                }}
              >
                <IconeGrupo
                  icone={g.icone}
                  className={cn('size-3.5', g.id === grupoId && 'text-acao-texto')}
                />
                {g.nome}
              </Escolha>
            ))}
          </div>
          {camposDoGrupo.length > 1 && (
            <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Campo">
              {camposDoGrupo.map((c) => (
                <Escolha key={c.id} ativo={c.id === campoId} onClick={() => setCampoId(c.id)}>
                  <IconeTipoCampo
                    tipo={c.config.tipo}
                    className={cn(c.id === campoId && 'text-acao-texto')}
                  />
                  {c.nome}
                </Escolha>
              ))}
            </div>
          )}
          {campo && (
            <p className="text-[12px] text-texto-4">
              {agregacao === 'soma'
                ? `Soma ${campo.nome.toLowerCase()}.`
                : `Conta quantas vezes ${campo.config.tipo === 'simnao' ? 'a resposta foi sim' : 'foi preenchido'}.`}
            </p>
          )}
        </div>
      )}

      {campo && (
        <>
          <div className="flex flex-col gap-2">
            <Label>Tipo de meta</Label>
            <ToggleGroup
              type="single"
              value={sentido}
              onValueChange={(v) => v && setSentido(v as 'minimo' | 'maximo')}
              className="w-full"
              aria-label="Tipo de meta"
            >
              <ToggleGroupItem value="minimo" className="flex-1 data-[state=on]:bg-cartao">
                Pelo menos
              </ToggleGroupItem>
              <ToggleGroupItem value="maximo" className="flex-1 data-[state=on]:bg-cartao">
                No máximo
              </ToggleGroupItem>
            </ToggleGroup>
            <p className="text-[12px] text-texto-4">
              {limite
                ? 'Um limite: gastar, fumar, tempo de tela. Zero vale para "nenhum".'
                : 'Algo a alcançar: estudar, treinar, beber água.'}
            </p>
          </div>

          <div className="grid grid-cols-[1fr_auto] items-end gap-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="valor-meta">{limite ? 'No máximo' : 'Quanto'}</Label>
              <CampoQuantidade
                id="valor-meta"
                campo={campo}
                agregacao={agregacao}
                valor={valor}
                aoMudar={setValor}
              />
            </div>
            <ToggleGroup
              type="single"
              value={frequencia}
              onValueChange={(v) => v && setFrequencia(v as Meta['frequencia'])}
              aria-label="Frequência"
            >
              <ToggleGroupItem value="dia" className="data-[state=on]:bg-cartao">
                por dia
              </ToggleGroupItem>
              <ToggleGroupItem value="semana" className="data-[state=on]:bg-cartao">
                por semana
              </ToggleGroupItem>
            </ToggleGroup>
          </div>
          {meta && valorAntigo != null && valor != null && valor !== valorAntigo && (
            <p className="-mt-3 text-[12px] text-texto-4">
              {frequencia === 'semana'
                ? 'Vale a partir desta semana. As semanas anteriores continuam com '
                : 'Vale a partir de hoje. Os dias anteriores continuam com '}
              <span className="numeros">{fmt(valorAntigo).replace(/\.$/, '')}</span>.
            </p>
          )}

          {frequencia === 'dia' && (
            <div className="flex flex-col gap-2">
              <Label>Em quais dias</Label>
              <div className="flex gap-1" role="group" aria-label="Dias da semana">
                {NOMES_DIAS_CURTOS.map((n, i) => {
                  const ativo = dias.includes(i)
                  return (
                    <button
                      key={n}
                      type="button"
                      aria-pressed={ativo}
                      aria-label={n}
                      onClick={() => setDias((d) => (ativo ? d.filter((x) => x !== i) : [...d, i]))}
                      className={cn(
                        'h-10 flex-1 cursor-pointer rounded-md text-[13px] capitalize transition-colors duration-150',
                        ativo
                          ? 'bg-acao text-acao-texto'
                          : 'bg-selecao text-texto-3 hover:text-texto',
                      )}
                    >
                      {n.slice(0, 3)}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          <div className="flex flex-col gap-2">
            <Label>{limite ? 'E se passar?' : 'E se faltar?'}</Label>
            <ToggleGroup
              type="single"
              value={politica.tipo}
              onValueChange={(v) => {
                if (!v) return
                if (v === 'sem') setPolitica({ tipo: 'sem' })
                else
                  setPolitica({
                    tipo: v as 'divida' | 'banco',
                    ...(teto != null ? { tetoPorOcorrencia: teto } : {}),
                  })
              }}
              className="w-full"
              aria-label="Saldo"
            >
              {(
                [
                  ['sem', 'Esquece'],
                  ['divida', limite ? 'Desconta depois' : 'Volta depois'],
                  ['banco', limite ? 'Sobra acumula' : 'Banco de horas'],
                ] as const
              ).map(([v, rotulo]) => (
                <ToggleGroupItem key={v} value={v} className="flex-1 data-[state=on]:bg-cartao">
                  {rotulo}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            <p className="text-[12px] text-texto-4">
              {politica.tipo === 'sem' &&
                (limite
                  ? 'O que passar não volta: cada vez começa do zero.'
                  : 'O que faltar não volta: cada dia começa do zero.')}
              {politica.tipo === 'divida' &&
                (limite
                  ? 'O que passar sai do limite da próxima vez. Ficar abaixo não vira crédito.'
                  : 'O que faltar volta na próxima vez. Fazer a mais não vira crédito.')}
              {politica.tipo === 'banco' &&
                (limite
                  ? 'O que passar sai da próxima vez, e o que sobrar soma na próxima.'
                  : 'O que faltar volta, e o que sobrar desconta da próxima vez.')}
            </p>
            {politica.tipo !== 'sem' && (
              <div className="flex items-center gap-2">
                <span className="shrink-0 text-sm text-texto-3">
                  {limite ? 'Levar no máximo' : 'Cobrar no máximo'}
                </span>
                <CampoQuantidade
                  campo={campo}
                  agregacao={agregacao}
                  valor={teto}
                  aoMudar={(t) =>
                    setPolitica({
                      ...politica,
                      ...(t != null ? { tetoPorOcorrencia: t } : { tetoPorOcorrencia: undefined }),
                    })
                  }
                />
                <span className="shrink-0 text-sm text-texto-3">a mais</span>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="nome-meta">Nome</Label>
            <Input
              id="nome-meta"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder={grupo?.nome ?? 'Ler, Estudar…'}
            />
          </div>
        </>
      )}

      <div className="flex items-center gap-2">
        {meta && (
          <Button
            type="button"
            variant="ghost"
            className="mr-auto px-2 text-risco hover:text-risco"
            onClick={() => {
              void excluirMeta(r, meta.id)
              toast(`Meta ${meta.nome} excluída`, {
                action: { label: 'Desfazer', onClick: () => void restaurarMeta(r, meta.id) },
              })
              aoTerminar()
            }}
          >
            Excluir meta
          </Button>
        )}
        <Button type="submit" disabled={!pronto} className={cn(!meta && 'w-full')}>
          {meta ? 'Salvar' : 'Criar meta'}
        </Button>
      </div>
    </form>
  )
}

function Escolha({
  ativo,
  onClick,
  children,
}: {
  ativo: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={ativo}
      onClick={onClick}
      className={cn(
        'flex h-10 cursor-pointer items-center gap-1.5 rounded-md border px-3 text-sm transition-colors duration-150',
        ativo ? 'border-acao bg-acao text-acao-texto' : 'border-linha hover:bg-hover',
      )}
    >
      {children}
    </button>
  )
}
