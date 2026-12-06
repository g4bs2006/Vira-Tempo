import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Trash2Icon } from 'lucide-react'
import { toast } from 'sonner'
import {
  Badge,
  Button,
  Folha,
  Input,
  Label,
  ToggleGroup,
  ToggleGroupItem,
  ITEM_DE_LISTA,
} from '@/shared/design-system'
import { formatarDia, inicioDaSemana, type Dia } from '@/shared/lib/datas'
import { useConsulta } from '@/shared/lib/use-consulta'
import {
  aplicarModelo,
  desfazerModelo,
  resumoDoModelo,
  salvarComoModelo,
  useAssinaturasPlanilha,
  usePlanilha,
} from '@/modules/planilha'

/** Modelos de dia e de semana (jornada 4.5): salvar o plano e aplicar em um toque. */
export function FolhaModelos({
  aberta,
  aoMudarAberta,
  dia,
}: {
  aberta: boolean
  aoMudarAberta: (a: boolean) => void
  dia: Dia
}) {
  const r = usePlanilha()
  const assinaturas = useAssinaturasPlanilha()
  const { dados: modelos } = useConsulta(
    () => r.modelos.modelos(),
    ['modelos'],
    [...assinaturas, r.modelos.assinar],
  )
  const [tipo, setTipo] = useState<'dia' | 'semana'>('semana')
  const [nome, setNome] = useState('')
  const semana = inicioDaSemana(dia)
  const rotuloDe = (t: 'dia' | 'semana') =>
    t === 'dia'
      ? formatarDia(dia, "EEE, d 'de' MMM")
      : `semana de ${formatarDia(semana, "d 'de' MMM")}`

  async function salvar() {
    const m = await salvarComoModelo(r, {
      nome: nome || (tipo === 'dia' ? 'Meu dia' : 'Minha semana'),
      tipo,
      dia,
    })
    if (!m)
      return toast(
        tipo === 'dia'
          ? 'Esse dia não tem blocos para guardar'
          : 'Essa semana não tem blocos para guardar',
      )
    setNome('')
    toast(`Modelo ${m.nome} salvo`)
  }

  return (
    <Folha
      aberta={aberta}
      aoMudarAberta={aoMudarAberta}
      titulo="Modelos"
      descricao="Blocos prontos para aplicar num dia ou numa semana."
      className="md:max-w-md"
    >
      <div className="flex flex-col gap-5 pb-1">
        <ul className="flex flex-col gap-2">
          <AnimatePresence initial={false}>
            {(modelos ?? []).map((m) => (
              <motion.li
                key={m.id}
                layout="position"
                {...ITEM_DE_LISTA}
                className="flex items-center gap-2 rounded-lg border border-linha p-3"
              >
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="flex items-center gap-2 text-sm">
                    {m.nome}
                    <Badge variant="outline">{m.tipo === 'dia' ? 'dia' : 'semana'}</Badge>
                  </span>
                  <span className="text-[12px] text-texto-4">{resumoDoModelo(m)}</span>
                </div>
                <Button
                  size="sm"
                  onClick={() =>
                    void aplicarModelo(r, m, dia).then((ids) => {
                      aoMudarAberta(false)
                      toast(
                        ids.length
                          ? `${ids.length} ${ids.length === 1 ? 'bloco planejado' : 'blocos planejados'} (${rotuloDe(m.tipo)})`
                          : 'Esses dias já passaram',
                        {
                          action: ids.length
                            ? { label: 'Desfazer', onClick: () => void desfazerModelo(r, ids) }
                            : undefined,
                        },
                      )
                    })
                  }
                >
                  Aplicar
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Excluir modelo ${m.nome}`}
                  onClick={() => {
                    void r.modelos.excluirModelo(m.id)
                    toast(`Modelo ${m.nome} excluído`, {
                      action: {
                        label: 'Desfazer',
                        onClick: () => void r.modelos.restaurarModelo(m.id),
                      },
                    })
                  }}
                >
                  <Trash2Icon />
                </Button>
              </motion.li>
            ))}
          </AnimatePresence>
          {modelos?.length === 0 && (
            <li className="text-sm text-texto-3">
              Nenhum modelo ainda. Planeje um dia ou uma semana e guarde aqui.
            </li>
          )}
        </ul>
        <form
          className="flex flex-col gap-3 border-t border-linha pt-4"
          onSubmit={(e) => {
            e.preventDefault()
            void salvar()
          }}
        >
          <Label>Guardar como modelo</Label>
          <ToggleGroup
            type="single"
            value={tipo}
            onValueChange={(v) => v && setTipo(v as 'dia' | 'semana')}
            className="w-full"
          >
            <ToggleGroupItem value="dia" className="flex-1 data-[state=on]:bg-cartao">
              {rotuloDe('dia')}
            </ToggleGroupItem>
            <ToggleGroupItem value="semana" className="flex-1 data-[state=on]:bg-cartao">
              {rotuloDe('semana')}
            </ToggleGroupItem>
          </ToggleGroup>
          <div className="flex gap-2">
            <Input
              aria-label="Nome do modelo"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder={tipo === 'dia' ? 'Dia de estudo' : 'Semana de estudo'}
            />
            <Button type="submit" variant="outline">
              Guardar
            </Button>
          </div>
        </form>
      </div>
    </Folha>
  )
}
