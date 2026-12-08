import { useMemo, useRef, useState } from 'react'
import { CheckIcon, ChevronsUpDownIcon, FileSpreadsheetIcon, TriangleAlertIcon } from 'lucide-react'
import { toast } from 'sonner'
import {
  Button,
  Command,
  CommandGroup,
  CommandItem,
  CommandList,
  Folha,
  Label,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Switch,
  Textarea,
  ToggleGroup,
  ToggleGroupItem,
} from '@/shared/design-system'
import { cn } from '@/shared/lib/cn'
import { hoje as hojeSP } from '@/shared/lib/datas'
import {
  desfazerImportacao,
  importarPlanilha,
  type ResultadoImportacao,
} from '../application/planilhas'
import {
  lerTabela,
  pareceCabecalho,
  sugerirDestino,
  type Destino,
  type ModoImportacao,
} from '../domain/importacao'
import type { Campo, Grupo, TipoCampo } from '../domain/tipos'
import { usePlanilha } from './contexto'
import { IconeTipoCampo, NOME_DO_TIPO } from './icones'

const TIPOS: TipoCampo[] = [
  'texto',
  'numero',
  'duracao',
  'selecao',
  'multiselecao',
  'simnao',
  'avaliacao',
  'horario',
]

type CelulaExcel = string | number | boolean | Date | null

/** Célula do .xlsx em texto, do jeito que os leitores entendem. */
function textoDaCelula(v: CelulaExcel): string {
  if (v == null) return ''
  if (typeof v === 'boolean') return v ? 'sim' : 'não'
  if (typeof v === 'number') return String(v).replace('.', ',')
  if (v instanceof Date) {
    const iso = v.toISOString()
    // só hora (Excel guarda como 30/12/1899): vira "14:00"
    if (v.getUTCFullYear() < 1901) return iso.slice(11, 16)
    return iso.slice(11, 16) === '00:00'
      ? iso.slice(0, 10)
      : `${iso.slice(0, 10)} ${iso.slice(11, 16)}`
  }
  return String(v)
}

async function lerArquivo(arquivo: File): Promise<string[][]> {
  if (/\.xlsx$/i.test(arquivo.name)) {
    const { default: lerXlsx } = await import('read-excel-file/browser')
    const folhas = await lerXlsx(arquivo)
    const dados = folhas[0]?.data ?? []
    return dados
      .map((linha) => linha.map((c) => textoDaCelula(c as CelulaExcel)))
      .filter((l) => l.some((c) => c !== ''))
  }
  return lerTabela(await arquivo.text())
}

function nomeDoDestino(d: Destino, campos: Campo[]): string {
  switch (d.tipo) {
    case 'ignorar':
      return 'Não importar'
    case 'data':
      return 'Data'
    case 'inicio':
      return 'Início'
    case 'fim':
      return 'Fim'
    case 'horario':
      return 'Horário (início–fim)'
    case 'campo':
      return campos.find((c) => c.id === d.campoId)?.nome ?? 'Coluna'
    case 'novo':
      return `Nova: ${d.nome} (${NOME_DO_TIPO[d.tipoCampo].toLowerCase()})`
  }
}

const mesmo = (a: Destino, b: Destino) =>
  a.tipo === b.tipo &&
  (a.tipo !== 'campo' || (b.tipo === 'campo' && a.campoId === b.campoId)) &&
  (a.tipo !== 'novo' || (b.tipo === 'novo' && a.tipoCampo === b.tipoCampo))

function SeletorDestino({
  valor,
  aoMudar,
  campos,
  cabecalho,
  comHorario,
  sugerido,
}: {
  valor: Destino
  aoMudar: (d: Destino) => void
  campos: Campo[]
  cabecalho: string
  comHorario: boolean
  sugerido: Destino
}) {
  const [aberto, setAberto] = useState(false)
  const escolher = (d: Destino) => {
    aoMudar(d)
    setAberto(false)
  }
  const item = (d: Destino, rotulo: string, chave: string, icone?: React.ReactNode) => (
    <CommandItem key={chave} value={chave} onSelect={() => escolher(d)} className="gap-2">
      {icone}
      <span className="flex-1 truncate">{rotulo}</span>
      {mesmo(d, valor) && <CheckIcon className="size-4" />}
    </CommandItem>
  )
  const nomeNovo = cabecalho.trim() || 'Coluna'
  return (
    <Popover open={aberto} onOpenChange={setAberto}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          aria-label={`Destino de ${nomeNovo}`}
          className={cn(
            'h-10 w-full justify-between gap-2 font-normal',
            valor.tipo === 'ignorar' && 'text-texto-4',
          )}
        >
          <span className="truncate">{nomeDoDestino(valor, campos)}</span>
          <ChevronsUpDownIcon className="text-texto-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-72 p-0" align="end">
        <Command>
          <CommandList className="max-h-72">
            <CommandGroup heading="Do registro">
              {item({ tipo: 'data' }, 'Data', 'data')}
              {comHorario && item({ tipo: 'horario' }, 'Horário (início–fim)', 'horario')}
              {comHorario && item({ tipo: 'inicio' }, 'Início', 'inicio')}
              {comHorario && item({ tipo: 'fim' }, 'Fim', 'fim')}
            </CommandGroup>
            {campos.length > 0 && (
              <CommandGroup heading="Colunas do grupo">
                {campos.map((c) =>
                  item(
                    { tipo: 'campo', campoId: c.id },
                    c.nome,
                    `campo-${c.id}`,
                    <IconeTipoCampo tipo={c.config.tipo} />,
                  ),
                )}
              </CommandGroup>
            )}
            <CommandGroup heading={`Coluna nova “${nomeNovo}”`}>
              {TIPOS.map((t) =>
                item(
                  {
                    tipo: 'novo',
                    nome: nomeNovo,
                    tipoCampo: t,
                    ...(sugerido.tipo === 'novo' && sugerido.tipoCampo === t && sugerido.unidade
                      ? { unidade: sugerido.unidade }
                      : {}),
                  },
                  `${NOME_DO_TIPO[t]}${sugerido.tipo === 'novo' && sugerido.tipoCampo === t ? ' · sugerido' : ''}`,
                  `novo-${t}`,
                  <IconeTipoCampo tipo={t} />,
                ),
              )}
            </CommandGroup>
            <CommandGroup>{item({ tipo: 'ignorar' }, 'Não importar', 'ignorar')}</CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

/**
 * Importar uma planilha que já existe: colar do Excel/Sheets ou escolher o
 * arquivo (.xlsx, .csv), dizer para onde vai cada coluna e importar.
 */
export function ImportarPlanilha({
  aberta,
  aoMudarAberta,
  grupo,
  campos,
}: {
  aberta: boolean
  aoMudarAberta: (a: boolean) => void
  grupo: Grupo
  campos: Campo[]
}) {
  const r = usePlanilha()
  const hoje = hojeSP()
  const arquivoRef = useRef<HTMLInputElement>(null)
  const [texto, setTexto] = useState('')
  const [tabela, setTabela] = useState<string[][]>([])
  const [etapa, setEtapa] = useState<'colar' | 'ligar' | 'pronto'>('colar')
  const [comCabecalho, setComCabecalho] = useState(true)
  const [destinos, setDestinos] = useState<Destino[]>([])
  const [modo, setModo] = useState<ModoImportacao>('auto')
  const [importando, setImportando] = useState(false)
  const [resultado, setResultado] = useState<ResultadoImportacao | null>(null)
  const comHorario = grupo.tipo === 'repetivel'

  const colunas = Math.max(0, ...tabela.map((l) => l.length))
  const corpo = comCabecalho ? tabela.slice(1) : tabela
  const cabecalhos = useMemo(
    () =>
      Array.from({ length: colunas }, (_, j) =>
        comCabecalho ? (tabela[0]?.[j] ?? '') : `Coluna ${String.fromCharCode(65 + (j % 26))}`,
      ),
    [tabela, colunas, comCabecalho],
  )
  const sugestoes = useMemo(() => {
    const usados: Destino[] = []
    return cabecalhos.map((cab, j) => {
      const d = sugerirDestino(
        comCabecalho ? cab : '',
        corpo.slice(0, 50).map((l) => l[j] ?? ''),
        campos,
        hoje,
        usados,
      )
      const final: Destino =
        !comHorario && (d.tipo === 'horario' || d.tipo === 'inicio' || d.tipo === 'fim')
          ? { tipo: 'ignorar' }
          : d.tipo === 'novo' && !comCabecalho
            ? { ...d, nome: cab }
            : d
      usados.push(final)
      return final
    })
  }, [cabecalhos, corpo, campos, hoje, comCabecalho, comHorario])

  function recomecar() {
    setTexto('')
    setTabela([])
    setEtapa('colar')
    setResultado(null)
  }

  function usarTabela(t: string[][]) {
    if (!t.length) {
      toast('Não achei linhas nessa planilha')
      return
    }
    setTabela(t)
    const cab = pareceCabecalho(t[0]!, hoje)
    setComCabecalho(cab)
    setDestinos([])
    setEtapa('ligar')
  }

  async function escolherArquivo(f: File | undefined) {
    if (!f) return
    try {
      usarTabela(await lerArquivo(f))
    } catch {
      toast('Não consegui ler esse arquivo. Tente .xlsx, .csv ou colar as células.')
    }
  }

  const destinosFinais = cabecalhos.map((_, j) => destinos[j] ?? sugestoes[j]!)
  const temData = destinosFinais.some((d) => d.tipo === 'data')

  async function importar() {
    setImportando(true)
    try {
      const res = await importarPlanilha(r, {
        grupoId: grupo.id,
        linhas: corpo,
        primeiraLinha: comCabecalho ? 2 : 1,
        destinos: destinosFinais,
        modo,
        hoje,
      })
      setResultado(res)
      toast(
        `${res.criadas.length} ${res.criadas.length === 1 ? 'linha importada' : 'linhas importadas'}`,
        {
          action: {
            label: 'Desfazer',
            onClick: () => void desfazerImportacao(r, res),
          },
        },
      )
      if (res.problemas.length) setEtapa('pronto')
      else {
        aoMudarAberta(false)
        recomecar()
      }
    } finally {
      setImportando(false)
    }
  }

  const rodape =
    etapa === 'colar' ? (
      <Button
        className="flex-1 md:flex-none"
        disabled={!texto.trim()}
        onClick={() => usarTabela(lerTabela(texto))}
      >
        Continuar
      </Button>
    ) : etapa === 'ligar' ? (
      <>
        <Button variant="ghost" onClick={recomecar}>
          Voltar
        </Button>
        <Button
          className="flex-1 md:flex-none"
          disabled={!temData || !corpo.length || importando}
          onClick={() => void importar()}
        >
          Importar {corpo.length} {corpo.length === 1 ? 'linha' : 'linhas'}
        </Button>
      </>
    ) : (
      <Button
        className="flex-1 md:flex-none"
        onClick={() => {
          aoMudarAberta(false)
          recomecar()
        }}
      >
        Fechar
      </Button>
    )

  return (
    <Folha
      aberta={aberta}
      aoMudarAberta={aoMudarAberta}
      titulo={`Importar para ${grupo.nome}`}
      descricao={
        etapa === 'colar'
          ? 'Copie as células no Excel ou no Google Sheets e cole aqui, ou escolha o arquivo.'
          : etapa === 'ligar'
            ? 'Diga para onde vai cada coluna. Opções novas (matérias, categorias) são criadas sozinhas.'
            : undefined
      }
      rodape={rodape}
      className="md:max-w-xl"
    >
      {etapa === 'colar' && (
        <div className="flex flex-col gap-3 pb-1">
          <Textarea
            aria-label="Células coladas"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            onPaste={(e) => {
              const colado = e.clipboardData.getData('text')
              if (colado.includes('\t')) {
                e.preventDefault()
                setTexto(colado)
                usarTabela(lerTabela(colado))
              }
            }}
            placeholder={'Data\tMatéria\tTempo\n07/12\tFísica\t1h30'}
            className="min-h-36 font-mono text-[13px]"
          />
          <input
            ref={arquivoRef}
            type="file"
            accept=".xlsx,.csv,.tsv,.txt"
            className="sr-only"
            aria-label="Arquivo da planilha"
            onChange={(e) => void escolherArquivo(e.target.files?.[0])}
          />
          <Button
            variant="outline"
            className="h-11 gap-2"
            onClick={() => arquivoRef.current?.click()}
          >
            <FileSpreadsheetIcon />
            Escolher arquivo (.xlsx ou .csv)
          </Button>
          <p className="text-[12px] text-texto-4">
            Do Google Sheets: Arquivo › Fazer download › .xlsx ou .csv. Ou selecione as células e
            copie.
          </p>
        </div>
      )}

      {etapa === 'ligar' && (
        <div className="flex flex-col gap-4 pb-1">
          <label className="flex min-h-10 items-center justify-between gap-3 text-sm">
            A primeira linha é o cabeçalho
            <Switch
              checked={comCabecalho}
              onCheckedChange={(v) => {
                setComCabecalho(v)
                setDestinos([])
              }}
              aria-label="A primeira linha é o cabeçalho"
            />
          </label>
          <ul className="flex flex-col gap-2" aria-label="Colunas da planilha">
            {cabecalhos.map((cab, j) => {
              const exemplos = corpo
                .slice(0, 3)
                .map((l) => l[j] ?? '')
                .filter(Boolean)
              return (
                <li
                  key={j}
                  className="grid grid-cols-1 items-center gap-2 rounded-lg border border-linha p-2.5 sm:grid-cols-[1fr_14rem]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm">{cab || `Coluna ${j + 1}`}</p>
                    <p className="truncate text-[12px] text-texto-4">
                      {exemplos.join(' · ') || 'vazia'}
                    </p>
                  </div>
                  <SeletorDestino
                    valor={destinosFinais[j]!}
                    sugerido={sugestoes[j]!}
                    aoMudar={(d) =>
                      setDestinos(() => {
                        const novos = [...destinosFinais]
                        novos[j] = d
                        return novos
                      })
                    }
                    campos={campos}
                    cabecalho={cab}
                    comHorario={comHorario}
                  />
                </li>
              )
            })}
          </ul>
          {!temData && (
            <p className="flex items-center gap-1.5 text-[13px] text-atencao">
              <TriangleAlertIcon className="size-4" />
              Escolha qual coluna é a Data.
            </p>
          )}
          <div className="flex flex-col gap-2">
            <Label>As linhas entram como</Label>
            <ToggleGroup
              type="single"
              value={modo}
              onValueChange={(v) => v && setModo(v as ModoImportacao)}
              className="w-full"
              aria-label="Como importar"
            >
              <ToggleGroupItem value="auto" className="flex-1 data-[state=on]:bg-cartao">
                Automático
              </ToggleGroupItem>
              <ToggleGroupItem value="realizada" className="flex-1 data-[state=on]:bg-cartao">
                Feito
              </ToggleGroupItem>
              <ToggleGroupItem value="planejada" className="flex-1 data-[state=on]:bg-cartao">
                Planejado
              </ToggleGroupItem>
            </ToggleGroup>
            <p className="text-[12px] text-texto-4">
              {modo === 'auto'
                ? 'Antes de hoje entra como feito; de hoje em diante, como planejado.'
                : modo === 'realizada'
                  ? 'Tudo entra como feito, inclusive datas futuras.'
                  : 'Tudo entra como planejado, para você marcar depois.'}
            </p>
          </div>
        </div>
      )}

      {etapa === 'pronto' && resultado && (
        <div className="flex flex-col gap-3 pb-1">
          <p className="text-sm">
            <span className="numeros">{resultado.criadas.length}</span>{' '}
            {resultado.criadas.length === 1 ? 'linha entrou' : 'linhas entraram'}. Algumas células
            não deram para ler:
          </p>
          <ul className="flex flex-col gap-1 text-[13px] text-texto-3" aria-label="Problemas">
            {resultado.problemas.slice(0, 30).map((p, i) => (
              <li key={i}>
                <span className="numeros text-texto-4">linha {p.linha}</span> · {p.motivo}
              </li>
            ))}
          </ul>
          {resultado.problemas.length > 30 && (
            <p className="text-[12px] text-texto-4">e mais {resultado.problemas.length - 30}.</p>
          )}
        </div>
      )}
    </Folha>
  )
}
