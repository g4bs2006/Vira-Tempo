import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronLeftIcon } from 'lucide-react'
import { Button, Folha, Skeleton, DURACAO, SUAVE } from '@/shared/design-system'
import type { Dia } from '@/shared/lib/datas'
import { useConsulta } from '@/shared/lib/use-consulta'
import type { Campo, Id } from '../domain/tipos'
import { useAssinaturasPlanilha, usePlanilha } from './contexto'
import { EditarColuna, NovaColuna } from './editar-campo'
import { EditarGrupo, NovoGrupo } from './editar-grupo'
import { FormularioMeta } from './editar-meta'
import { Assistente } from './assistente'

type Tela =
  | { tipo: 'novo-grupo'; dia: Dia }
  | { tipo: 'grupo-em-branco'; dia: Dia }
  | { tipo: 'grupo'; grupoId: Id; dia: Dia }
  | { tipo: 'nova-coluna'; grupoId: Id; dia: Dia; voltar?: Tela }
  | { tipo: 'coluna'; campoId: Id; grupoId: Id; dia: Dia; voltar?: Tela }
  | { tipo: 'nova-meta'; dia: Dia }
  | { tipo: 'meta'; metaId: Id; dia: Dia }

interface AcoesDeEdicao {
  novoGrupo: (dia: Dia) => void
  editarGrupo: (grupoId: Id, dia: Dia) => void
  novaColuna: (grupoId: Id, dia: Dia) => void
  editarColuna: (campoId: Id, grupoId: Id, dia: Dia) => void
  novaMeta: (dia: Dia) => void
  editarMeta: (metaId: Id, dia: Dia) => void
}

const Contexto = createContext<AcoesDeEdicao | null>(null)

/** Editar onde se vê: abre a Folha de editar grupo, coluna ou meta. */
export function useEdicao(): AcoesDeEdicao {
  const v = useContext(Contexto)
  if (!v) throw new Error('useEdicao fora do EdicaoProvider')
  return v
}

export function EdicaoProvider({ children }: { children: ReactNode }) {
  const [tela, setTela] = useState<Tela | null>(null)
  const [aberta, setAberta] = useState(false)
  const [direcao, setDirecao] = useState(1)
  const abrir = useCallback((t: Tela) => {
    setDirecao(1)
    setTela(t)
    setAberta(true)
  }, [])
  const acoes = useMemo<AcoesDeEdicao>(
    () => ({
      novoGrupo: (dia) => abrir({ tipo: 'novo-grupo', dia }),
      editarGrupo: (grupoId, dia) => abrir({ tipo: 'grupo', grupoId, dia }),
      novaColuna: (grupoId, dia) => abrir({ tipo: 'nova-coluna', grupoId, dia }),
      editarColuna: (campoId, grupoId, dia) => abrir({ tipo: 'coluna', campoId, grupoId, dia }),
      novaMeta: (dia) => abrir({ tipo: 'nova-meta', dia }),
      editarMeta: (metaId, dia) => abrir({ tipo: 'meta', metaId, dia }),
    }),
    [abrir],
  )
  const ir = (t: Tela, d: 1 | -1 = 1) => {
    setDirecao(d)
    setTela(t)
  }
  return (
    <Contexto.Provider value={acoes}>
      {children}
      {tela && (
        <FolhaDeEdicao
          tela={tela}
          aberta={aberta}
          aoMudarAberta={setAberta}
          ir={ir}
          direcao={direcao}
        />
      )}
    </Contexto.Provider>
  )
}

function FolhaDeEdicao({
  tela,
  aberta,
  aoMudarAberta,
  ir,
  direcao,
}: {
  tela: Tela
  aberta: boolean
  aoMudarAberta: (a: boolean) => void
  ir: (t: Tela, d?: 1 | -1) => void
  direcao: number
}) {
  const r = usePlanilha()
  const assinaturas = useAssinaturasPlanilha()
  const { dados } = useConsulta(
    async () => {
      const [grupos, campos, metas] = await Promise.all([
        r.biblioteca.grupos(),
        r.biblioteca.campos(),
        r.periodos.metas(),
      ])
      return { grupos, campos: new Map(campos.map((c) => [c.id, c])), metas }
    },
    ['edicao'],
    assinaturas,
  )
  const fechar = () => aoMudarAberta(false)
  const grupo = 'grupoId' in tela ? dados?.grupos.find((g) => g.id === tela.grupoId) : undefined
  const campo = tela.tipo === 'coluna' ? dados?.campos.get(tela.campoId) : undefined
  const meta = tela.tipo === 'meta' ? dados?.metas.find((m) => m.id === tela.metaId) : undefined
  const voltar = 'voltar' in tela ? tela.voltar : undefined

  const titulo = {
    'novo-grupo': 'O que você quer acompanhar?',
    'grupo-em-branco': 'Novo grupo',
    grupo: `Editar ${grupo?.nome ?? 'grupo'}`,
    'nova-coluna': `Nova coluna${grupo ? ` em ${grupo.nome}` : ''}`,
    coluna: `Coluna ${campo?.nome ?? ''}`,
    'nova-meta': 'Nova meta',
    meta: `Meta ${meta?.nome ?? ''}`,
  }[tela.tipo]

  function conteudo() {
    if (!dados) return <Skeleton className="h-64" />
    switch (tela.tipo) {
      case 'novo-grupo':
        return (
          <Assistente
            dia={tela.dia}
            aoCriar={(g) => ir({ tipo: 'grupo', grupoId: g.id, dia: tela.dia })}
            aoEmBranco={() => ir({ tipo: 'grupo-em-branco', dia: tela.dia })}
          />
        )
      case 'grupo-em-branco':
        return (
          <NovoGrupo
            dia={tela.dia}
            aoCriar={(g) => ir({ tipo: 'grupo', grupoId: g.id, dia: tela.dia })}
          />
        )
      case 'grupo':
        if (!grupo) return <Sumiu />
        return (
          <EditarGrupo
            grupo={grupo}
            campos={grupo.campoIds.map((id) => dados.campos.get(id)).filter((c): c is Campo => !!c)}
            dia={tela.dia}
            aoAbrirCampo={(campoId) =>
              ir({ tipo: 'coluna', campoId, grupoId: grupo.id, dia: tela.dia, voltar: tela })
            }
            aoNovaColuna={() =>
              ir({ tipo: 'nova-coluna', grupoId: grupo.id, dia: tela.dia, voltar: tela })
            }
            aoTirar={fechar}
          />
        )
      case 'nova-coluna':
        if (!grupo) return <Sumiu />
        return (
          <NovaColuna
            grupo={grupo}
            aoCriar={(c) => {
              const precisaConfigurar =
                c.config.tipo === 'selecao' ||
                c.config.tipo === 'multiselecao' ||
                c.config.tipo === 'numero'
              if (precisaConfigurar)
                ir({
                  tipo: 'coluna',
                  campoId: c.id,
                  grupoId: grupo.id,
                  dia: tela.dia,
                  voltar: tela.voltar,
                })
              else if (tela.voltar) ir(tela.voltar, -1)
              else fechar()
            }}
          />
        )
      case 'coluna':
        if (!campo) return <Sumiu />
        return (
          <EditarColuna
            key={campo.id}
            campo={campo}
            aoExcluir={() => (voltar ? ir(voltar, -1) : fechar())}
          />
        )
      case 'nova-meta':
      case 'meta': {
        if (tela.tipo === 'meta' && !meta) return <Sumiu />
        return (
          <FormularioMeta
            key={meta?.id ?? 'nova'}
            meta={meta}
            grupos={dados.grupos}
            campos={dados.campos}
            dia={tela.dia}
            aoTerminar={fechar}
          />
        )
      }
    }
  }

  const chave = JSON.stringify({ ...tela, voltar: undefined })
  return (
    <Folha
      aberta={aberta}
      aoMudarAberta={aoMudarAberta}
      className="md:max-w-md"
      titulo={
        <span className="flex items-center gap-1">
          {voltar && (
            <Button
              variant="ghost"
              size="icon-sm"
              className="-ml-2"
              aria-label="Voltar"
              onClick={() => ir(voltar, -1)}
            >
              <ChevronLeftIcon />
            </Button>
          )}
          <span className="truncate">{titulo}</span>
        </span>
      }
    >
      <div className="relative overflow-hidden pb-1">
        <AnimatePresence mode="popLayout" initial={false} custom={direcao}>
          <motion.div
            key={chave}
            initial={{ opacity: 0, x: 12 * direcao }}
            animate={{ opacity: 1, x: 0, transition: SUAVE }}
            exit={{ opacity: 0, x: -24 * direcao, transition: { duration: DURACAO.saida } }}
          >
            {conteudo()}
          </motion.div>
        </AnimatePresence>
      </div>
    </Folha>
  )
}

function Sumiu() {
  return <p className="py-6 text-sm text-texto-3">Isso foi excluído.</p>
}
