import { useState } from 'react'
import { toast } from 'sonner'
import { Button, Folha, Input, Label, SeletorData, SeletorHorario } from '@/shared/design-system'
import type { Dia } from '@/shared/lib/datas'
import { criarEvento, editarEvento } from '../application/casos'
import type { Evento } from '../domain/evento'
import { useRepositorioEventos } from './contexto'

/** Criar ou editar um evento (compromisso com horário, sem "feito"). */
export function FolhaEvento({
  aberta,
  aoMudarAberta,
  evento,
  dia,
  inicio,
}: {
  aberta: boolean
  aoMudarAberta: (a: boolean) => void
  evento?: Evento
  dia: Dia
  inicio?: number
}) {
  const r = useRepositorioEventos()
  const [titulo, setTitulo] = useState(evento?.titulo ?? '')
  const [quando, setQuando] = useState<Dia>(evento?.dia ?? dia)
  const [comeca, setComeca] = useState<number | null>(evento?.inicio ?? inicio ?? 9 * 60)
  const [termina, setTermina] = useState<number | null>(evento?.fim ?? (inicio ?? 9 * 60) + 60)
  const [local, setLocal] = useState(evento?.local ?? '')
  const pronto = titulo.trim() && comeca != null

  async function salvar() {
    if (!pronto || comeca == null) return
    const fim = termina != null && termina > comeca ? termina : comeca + 60
    if (evento) {
      await editarEvento(r, evento, { titulo, dia: quando, inicio: comeca, fim, local })
      toast('Evento salvo')
    } else {
      const e = await criarEvento(r, { titulo, dia: quando, inicio: comeca, fim, local })
      toast('Evento criado', { action: { label: 'Desfazer', onClick: () => void r.excluir(e.id) } })
    }
    aoMudarAberta(false)
  }

  return (
    <Folha
      aberta={aberta}
      aoMudarAberta={aoMudarAberta}
      titulo={evento ? 'Editar evento' : 'Novo evento'}
      className="md:max-w-md"
      rodape={
        <>
          {evento && (
            <Button
              variant="ghost"
              className="mr-auto text-risco hover:text-risco"
              onClick={() => {
                void r.excluir(evento.id)
                toast('Evento excluído', {
                  action: { label: 'Desfazer', onClick: () => void r.restaurar(evento.id) },
                })
                aoMudarAberta(false)
              }}
            >
              Excluir
            </Button>
          )}
          <Button disabled={!pronto} onClick={() => void salvar()} className="max-md:flex-1">
            {evento ? 'Salvar' : 'Criar evento'}
          </Button>
        </>
      }
    >
      <form
        className="flex flex-col gap-4 pb-1"
        onSubmit={(e) => {
          e.preventDefault()
          void salvar()
        }}
      >
        <div className="flex flex-col gap-2">
          <Label htmlFor="titulo-evento">O quê</Label>
          <Input
            id="titulo-evento"
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            placeholder="Consulta, aula, aniversário…"
            autoComplete="off"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label>Quando</Label>
          <SeletorData valor={quando} aoMudar={(d) => d && setQuando(d)} />
          <div className="flex items-center gap-2">
            <SeletorHorario
              valor={comeca}
              aoMudar={setComeca}
              placeholder="Início"
              className="flex-1"
            />
            <span className="text-texto-4">até</span>
            <SeletorHorario
              valor={termina}
              aoMudar={setTermina}
              placeholder="Fim"
              className="flex-1"
            />
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="local-evento">Onde</Label>
          <Input
            id="local-evento"
            value={local}
            onChange={(e) => setLocal(e.target.value)}
            placeholder="Opcional"
            autoComplete="off"
          />
        </div>
        <button type="submit" hidden />
      </form>
    </Folha>
  )
}
