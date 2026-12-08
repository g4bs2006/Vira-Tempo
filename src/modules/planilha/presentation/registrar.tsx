import { FiltroPessoa, useEspacosOpcional } from '@/modules/espacos'
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import { toast } from 'sonner'
import { Button, Folha, Skeleton, SUAVE, DURACAO } from '@/shared/design-system'
import { hoje as hojeSP, type Dia } from '@/shared/lib/datas'
import { useConsulta } from '@/shared/lib/use-consulta'
import { excluirEntrada, lerValoresPadrao, registrar } from '../application/casos'
import type { Campo, Grupo, Id, Valores } from '../domain/tipos'
import { usePlanilha } from './contexto'
import { fimPelaDuracao, FormularioEntrada, type Horario } from './formulario-entrada'
import { IconeGrupo } from './icones'

interface PedidoRegistrar {
  grupoId?: Id
  dia?: Dia
  /** Planejar (bloco com contorno) em vez de registrar o que foi feito. */
  planejar?: boolean
  /** Horário de início já escolhido (por exemplo, tocando na agenda). */
  inicio?: number
}

const Contexto = createContext<((p?: PedidoRegistrar) => void) | null>(null)

/** Abre a Folha de "+ Registrar". */
export function useRegistrar() {
  const v = useContext(Contexto)
  if (!v) throw new Error('useRegistrar fora do RegistrarProvider')
  return v
}

export function RegistrarProvider({ children }: { children: ReactNode }) {
  const [pedido, setPedido] = useState<(PedidoRegistrar & { chave: number }) | null>(null)
  const [aberta, setAberta] = useState(false)
  const abrir = useCallback((p: PedidoRegistrar = {}) => {
    setPedido({ ...p, chave: Date.now() })
    setAberta(true)
  }, [])
  return (
    <Contexto.Provider value={abrir}>
      {children}
      {pedido && (
        <FolhaRegistrar
          key={pedido.chave}
          pedido={pedido}
          aberta={aberta}
          aoMudarAberta={setAberta}
        />
      )}
    </Contexto.Provider>
  )
}

function FolhaRegistrar({
  pedido,
  aberta,
  aoMudarAberta,
}: {
  pedido: PedidoRegistrar
  aberta: boolean
  aoMudarAberta: (a: boolean) => void
}) {
  const r = usePlanilha()
  const [grupoId, setGrupoId] = useState<Id | undefined>(pedido.grupoId)
  const [direcao, setDirecao] = useState(1)
  const { dados } = useConsulta(async () => {
    const [grupos, campos] = await Promise.all([r.biblioteca.grupos(), r.biblioteca.campos()])
    return { grupos, campos: new Map(campos.map((c) => [c.id, c])) }
  }, ['registrar'])
  const grupo = dados?.grupos.find((g) => g.id === grupoId)

  return (
    <Folha
      aberta={aberta}
      aoMudarAberta={aoMudarAberta}
      titulo={
        grupo ? (
          <span className="flex items-center gap-1">
            {!pedido.grupoId && (
              <Button
                variant="ghost"
                size="icon-sm"
                className="-ml-2"
                aria-label="Voltar"
                onClick={() => {
                  setDirecao(-1)
                  setGrupoId(undefined)
                }}
              >
                <ChevronLeftIcon />
              </Button>
            )}
            {pedido.planejar ? 'Planejar' : 'Registrar'} {grupo.nome.toLowerCase()}
          </span>
        ) : pedido.planejar ? (
          'O que planejar?'
        ) : (
          'O que você fez?'
        )
      }
      className="md:max-w-md"
    >
      <div className="relative overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false} custom={direcao}>
          {!dados ? (
            <motion.div key="carregando" exit={{ opacity: 0 }} className="grid grid-cols-2 gap-2">
              {Array.from({ length: 6 }, (_, i) => (
                <Skeleton key={i} className="h-14" />
              ))}
            </motion.div>
          ) : !grupo ? (
            <motion.div
              key="grupos"
              custom={direcao}
              initial={{ opacity: 0, x: -24 * direcao }}
              animate={{ opacity: 1, x: 0, transition: SUAVE }}
              exit={{ opacity: 0, x: -24, transition: { duration: DURACAO.saida } }}
            >
              <EscolherGrupo
                grupos={
                  pedido.planejar
                    ? dados.grupos.filter((g) => g.tipo === 'repetivel')
                    : dados.grupos
                }
                aoEscolher={(id) => {
                  setDirecao(1)
                  setGrupoId(id)
                }}
              />
            </motion.div>
          ) : (
            <motion.div
              key={grupo.id}
              initial={{ opacity: 0, x: 12 * direcao }}
              animate={{ opacity: 1, x: 0, transition: SUAVE }}
              exit={{ opacity: 0, x: 24, transition: { duration: DURACAO.saida } }}
            >
              <FormularioRegistrar
                grupo={grupo}
                campos={dados.campos}
                diaInicial={pedido.dia ?? hojeSP()}
                planejar={pedido.planejar}
                inicio={pedido.inicio}
                aoRegistrar={() => aoMudarAberta(false)}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Folha>
  )
}

function EscolherGrupo({ grupos, aoEscolher }: { grupos: Grupo[]; aoEscolher: (id: Id) => void }) {
  const repetiveis = grupos.filter((g) => g.tipo === 'repetivel')
  const fichas = grupos.filter((g) => g.tipo === 'ficha')
  const bloco = (titulo: string, lista: Grupo[]) => (
    <div className="flex flex-col gap-2">
      <p className="text-[13px] text-texto-4">{titulo}</p>
      <div className="grid grid-cols-2 gap-2">
        {lista.map((g, i) => (
          <motion.button
            key={g.id}
            type="button"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0, transition: { ...SUAVE, delay: i * 0.03 } }}
            whileTap={{ scale: 0.97 }}
            onClick={() => aoEscolher(g.id)}
            className="group flex h-14 cursor-pointer items-center gap-3 rounded-lg border border-linha bg-painel px-3 text-left text-sm transition-colors duration-150 hover:border-linha-2 hover:bg-hover"
          >
            <span className="grid size-8 place-items-center rounded-md bg-cartao shadow-[0_0_0_1px_var(--linha)]">
              <IconeGrupo icone={g.icone} className="text-texto-2" />
            </span>
            <span className="flex-1">{g.nome}</span>
            <ChevronRightIcon className="size-4 text-texto-4 transition-transform duration-150 group-hover:translate-x-0.5" />
          </motion.button>
        ))}
      </div>
    </div>
  )
  return (
    <div className="flex flex-col gap-4 pb-2">
      {bloco('Atividades', repetiveis)}
      {bloco('Ficha do dia', fichas)}
    </div>
  )
}

function FormularioRegistrar({
  grupo,
  campos,
  diaInicial,
  aoRegistrar,
  planejar,
  inicio,
}: {
  grupo: Grupo
  campos: Map<string, Campo>
  diaInicial: Dia
  aoRegistrar: () => void
  planejar?: boolean
  inicio?: number
}) {
  const r = usePlanilha()
  const { dados: padrao } = useConsulta(() => lerValoresPadrao(r, grupo.id), [grupo.id, 'padrao'])
  if (!padrao)
    return (
      <div className="flex flex-col gap-4">
        {grupo.campoIds.map((id) => (
          <div key={id} className="flex flex-col gap-2">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-10" />
          </div>
        ))}
      </div>
    )
  return (
    <FormularioPreenchido
      grupo={grupo}
      campos={campos}
      diaInicial={diaInicial}
      padrao={padrao}
      aoRegistrar={aoRegistrar}
      planejar={planejar}
      inicio={inicio}
    />
  )
}

function FormularioPreenchido({
  grupo,
  campos,
  diaInicial,
  padrao,
  aoRegistrar,
  planejar = false,
  inicio,
}: {
  grupo: Grupo
  campos: Map<string, Campo>
  diaInicial: Dia
  padrao: Valores
  aoRegistrar: () => void
  planejar?: boolean
  inicio?: number
}) {
  const r = usePlanilha()
  const [valores, setValores] = useState<Valores>(padrao)
  const [dia, setDia] = useState<Dia>(diaInicial)
  // Horário é opcional: sem ele, a entrada não vira bloco na agenda.
  const [horario, setHorario] = useState<Horario>({ inicio: inicio ?? null, fim: null })
  // espaço compartilhado: dá para registrar por outra pessoa (decisão 0013)
  const espacos = useEspacosOpcional()
  const [autorId, setAutorId] = useState<string | null>(espacos?.eu ?? null)
  const faltando = useMemo(
    () =>
      grupo.campoIds
        .map((id) => campos.get(id))
        .filter((c) => c?.obrigatorio && valores[c.id] == null),
    [grupo, campos, valores],
  )

  async function salvar() {
    const fim = fimPelaDuracao(grupo, campos, valores, horario.inicio)
    const e = await registrar(r, {
      grupoId: grupo.id,
      dia,
      valores,
      inicio: horario.inicio,
      fim,
      planejar,
      ...(autorId ? { autorId } : {}),
    })
    aoRegistrar()
    toast(`${grupo.nome} ${planejar ? 'planejado' : 'registrado'}`, {
      action: { label: 'Desfazer', onClick: () => void excluirEntrada(r, e.id) },
    })
  }

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(ev) => {
        ev.preventDefault()
        void salvar()
      }}
    >
      <FormularioEntrada
        grupo={grupo}
        campos={campos}
        valores={valores}
        aoMudarValores={setValores}
        dia={dia}
        aoMudarDia={setDia}
        horario={horario}
        aoMudarHorario={setHorario}
      />
      {espacos?.compartilhado && (
        <div className="flex flex-col gap-2">
          <span className="text-[13px] text-texto-3">{planejar ? 'De quem' : 'Quem fez'}</span>
          <FiltroPessoa
            valor={autorId}
            aoMudar={setAutorId}
            todos={false}
            rotulo={planejar ? 'De quem' : 'Quem fez'}
          />
        </div>
      )}
      <Button type="submit" size="lg" disabled={faltando.length > 0} className="w-full">
        {planejar ? 'Planejar' : 'Registrar'}
      </Button>
    </form>
  )
}
