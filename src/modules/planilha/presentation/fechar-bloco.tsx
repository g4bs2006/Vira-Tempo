import { FiltroPessoa, useEspacosOpcional } from '@/modules/espacos'
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { RotateCcwIcon } from 'lucide-react'
import { toast } from 'sonner'
import { Button, Folha } from '@/shared/design-system'
import { useConsulta } from '@/shared/lib/use-consulta'
import {
  ajustarEFechar,
  editarEntrada,
  excluirEntrada,
  marcarFeito,
  marcarNaoFeito,
  reabrir,
  restaurarEntrada,
  voltarEntrada,
} from '../application/casos'
import type { Entrada, Valores } from '../domain/tipos'
import { usePlanilha } from './contexto'
import { fimPelaDuracao, FormularioEntrada, type Horario } from './formulario-entrada'

interface AcoesDeBloco {
  /** Copia o planejado para o realizado. */
  feito: (e: Entrada) => void
  naoFiz: (e: Entrada) => void
  /** Abre a Folha com os valores planejados para editar. */
  ajustar: (e: Entrada) => void
  /** Abre a Folha para editar uma entrada já registrada. */
  editar: (e: Entrada) => void
  excluir: (e: Entrada) => void
  /** Feito ou "não fiz" por engano: volta a ser planejado. */
  reabrir: (e: Entrada) => void
}

const Contexto = createContext<AcoesDeBloco | null>(null)

export function useFecharBloco(): AcoesDeBloco {
  const v = useContext(Contexto)
  if (!v) throw new Error('useFecharBloco fora do FecharBlocoProvider')
  return v
}

/** Fechar bloco: Feito, Ajustar e Não fiz, cada um com Desfazer no toast. */
export function FecharBlocoProvider({ children }: { children: ReactNode }) {
  const r = usePlanilha()
  const [folha, setFolha] = useState<{ modo: 'ajustar' | 'editar'; entrada: Entrada } | null>(null)
  const [aberta, setAberta] = useState(false)

  const desfazer = useCallback(
    (anterior: Entrada) => () => {
      void voltarEntrada(r, anterior)
    },
    [r],
  )

  const excluir = useCallback(
    (e: Entrada) => {
      void excluirEntrada(r, e.id)
      toast('Entrada excluída', {
        action: { label: 'Desfazer', onClick: () => void restaurarEntrada(r, e.id) },
      })
    },
    [r],
  )

  const acoes = useMemo<AcoesDeBloco>(
    () => ({
      feito: (e) => {
        void marcarFeito(r, e).then((anterior) =>
          toast('Feito', { action: { label: 'Desfazer', onClick: desfazer(anterior) } }),
        )
      },
      naoFiz: (e) => {
        void marcarNaoFeito(r, e).then((anterior) =>
          toast('Marcado como não feito', {
            action: { label: 'Desfazer', onClick: desfazer(anterior) },
          }),
        )
      },
      ajustar: (entrada) => {
        setFolha({ modo: 'ajustar', entrada })
        setAberta(true)
      },
      editar: (entrada) => {
        setFolha({ modo: 'editar', entrada })
        setAberta(true)
      },
      excluir,
      reabrir: (e) => {
        void reabrir(r, e).then((anterior) =>
          toast('Reaberto: voltou a ser planejado', {
            action: { label: 'Desfazer', onClick: desfazer(anterior) },
          }),
        )
      },
    }),
    [r, desfazer, excluir],
  )

  return (
    <Contexto.Provider value={acoes}>
      {children}
      {folha && (
        <FolhaEntrada
          key={folha.entrada.id + folha.modo}
          modo={folha.modo}
          entrada={folha.entrada}
          aberta={aberta}
          aoMudarAberta={setAberta}
          aoSalvar={async (valores, horario, autorId) => {
            setAberta(false)
            if (folha.modo === 'ajustar') {
              const anterior = await ajustarEFechar(r, folha.entrada, valores, horario)
              toast('Ajustado e feito', {
                action: { label: 'Desfazer', onClick: desfazer(anterior) },
              })
            } else {
              const e = folha.entrada
              const chave = e.estado === 'planejada' ? 'planejado' : 'realizado'
              await editarEntrada(r, {
                ...e,
                [chave]: valores,
                ...horario,
                ...(autorId ? { autorId } : {}),
              })
              toast('Salvo', { action: { label: 'Desfazer', onClick: desfazer(e) } })
            }
          }}
          aoExcluir={() => {
            setAberta(false)
            excluir(folha.entrada)
          }}
          aoReabrir={() => {
            setAberta(false)
            acoes.reabrir(folha.entrada)
          }}
        />
      )}
    </Contexto.Provider>
  )
}

function FolhaEntrada({
  modo,
  entrada,
  aberta,
  aoMudarAberta,
  aoSalvar,
  aoExcluir,
  aoReabrir,
}: {
  modo: 'ajustar' | 'editar'
  entrada: Entrada
  aberta: boolean
  aoMudarAberta: (a: boolean) => void
  aoSalvar: (v: Valores, h: Horario, autorId?: string | null) => void
  aoExcluir: () => void
  aoReabrir: () => void
}) {
  const r = usePlanilha()
  const { dados } = useConsulta(async () => {
    const [grupos, campos] = await Promise.all([r.biblioteca.grupos(), r.biblioteca.campos()])
    return {
      grupo: grupos.find((g) => g.id === entrada.grupoId),
      campos: new Map(campos.map((c) => [c.id, c])),
    }
  }, [entrada.grupoId])
  const inicial =
    modo === 'ajustar' || entrada.estado === 'planejada' ? entrada.planejado : entrada.realizado
  const [valores, setValores] = useState<Valores>({ ...inicial })
  const [horario, setHorario] = useState<Horario>({ inicio: entrada.inicio, fim: entrada.fim })
  // espaço compartilhado: corrigir quem fez (decisão 0013)
  const espacos = useEspacosOpcional()
  const [autorId, setAutorId] = useState<string | null>(entrada.autorId ?? espacos?.eu ?? null)
  const grupo = dados?.grupo

  return (
    <Folha
      aberta={aberta}
      aoMudarAberta={aoMudarAberta}
      titulo={
        modo === 'ajustar'
          ? `Ajustar ${grupo?.nome.toLowerCase() ?? ''}`
          : `Editar ${grupo?.nome.toLowerCase() ?? ''}`
      }
      descricao={
        modo === 'ajustar'
          ? 'Mude o que foi diferente do planejado e marque como feito.'
          : undefined
      }
      rodape={
        <>
          {modo === 'editar' && (
            <Button
              variant="ghost"
              className="mr-auto text-risco hover:text-risco"
              onClick={aoExcluir}
            >
              Excluir
            </Button>
          )}
          {modo === 'editar' && entrada.estado !== 'planejada' && (
            <Button variant="ghost" className="text-texto-3 md:mr-auto" onClick={aoReabrir}>
              <RotateCcwIcon />
              Reabrir
            </Button>
          )}
          <Button variant="outline" onClick={() => aoMudarAberta(false)} className="max-md:flex-1">
            Cancelar
          </Button>
          <Button
            onClick={() =>
              aoSalvar(
                valores,
                grupo && dados
                  ? {
                      inicio: horario.inicio,
                      fim:
                        fimPelaDuracao(grupo, dados.campos, valores, horario.inicio) ?? horario.fim,
                    }
                  : horario,
                autorId,
              )
            }
            className="max-md:flex-1"
          >
            {modo === 'ajustar' ? 'Salvar como feito' : 'Salvar'}
          </Button>
        </>
      }
    >
      {grupo && dados ? (
        <FormularioEntrada
          grupo={grupo}
          campos={dados.campos}
          valores={valores}
          aoMudarValores={setValores}
          horario={horario}
          aoMudarHorario={setHorario}
          dia={entrada.dia}
          aoMudarDia={undefined}
        />
      ) : (
        <div className="h-48" />
      )}
      {grupo && espacos?.compartilhado && (
        <div className="mt-5 flex flex-col gap-2">
          <span className="text-[13px] text-texto-3">Quem fez</span>
          <FiltroPessoa valor={autorId} aoMudar={setAutorId} todos={false} rotulo="Quem fez" />
        </div>
      )}
    </Folha>
  )
}
