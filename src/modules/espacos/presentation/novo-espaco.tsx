import { useState } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Button, Folha, Input, Label } from '@/shared/design-system'
import { codigoDoLink } from '../domain/espaco'
import { useEspacos } from './contexto'

/** Criar um espaço compartilhado: nome e como você aparece para os outros. */
export function FolhaNovoEspaco({
  aberta,
  aoMudarAberta,
}: {
  aberta: boolean
  aoMudarAberta: (a: boolean) => void
}) {
  const { repositorio, trocar } = useEspacos()
  const [nome, setNome] = useState('')
  const [meuNome, setMeuNome] = useState('')
  const [criando, setCriando] = useState(false)
  async function criar() {
    if (!nome.trim() || !meuNome.trim()) return
    setCriando(true)
    try {
      const id = await repositorio.criar(nome.trim(), meuNome.trim())
      toast(`${nome.trim()} criado`, { description: 'Agora é só convidar as pessoas.' })
      aoMudarAberta(false)
      trocar(id)
    } catch (e) {
      toast((e as Error).message)
    } finally {
      setCriando(false)
    }
  }
  return (
    <Folha
      aberta={aberta}
      aoMudarAberta={aoMudarAberta}
      titulo="Novo espaço compartilhado"
      descricao="Um lugar para usar com outras pessoas: a mesma agenda, as mesmas tarefas, cada um com o seu nome. O seu espaço pessoal continua separado."
      rodape={
        <Button
          className="max-md:flex-1"
          disabled={!nome.trim() || !meuNome.trim() || criando}
          onClick={() => void criar()}
        >
          {criando ? 'Criando…' : 'Criar espaço'}
        </Button>
      }
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          void criar()
        }}
      >
        <div className="flex flex-col gap-2">
          <Label htmlFor="nome-espaco">Nome do espaço</Label>
          <Input
            id="nome-espaco"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            placeholder="Casa da Rua 7, Equipe…"
            autoComplete="off"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="meu-nome-espaco">Como você aparece para os outros</Label>
          <Input
            id="meu-nome-espaco"
            value={meuNome}
            onChange={(e) => setMeuNome(e.target.value)}
            placeholder="Seu nome"
            autoComplete="given-name"
          />
        </div>
      </form>
    </Folha>
  )
}

/** "Tenho um código": aceita o código ou o link inteiro. */
export function FolhaTenhoCodigo({
  aberta,
  aoMudarAberta,
}: {
  aberta: boolean
  aoMudarAberta: (a: boolean) => void
}) {
  const navegar = useNavigate()
  const [texto, setTexto] = useState('')
  const codigo = codigoDoLink(texto)
  const ir = () => {
    if (!codigo) return
    aoMudarAberta(false)
    navegar(`/convite/${codigo}`)
  }
  return (
    <Folha
      aberta={aberta}
      aoMudarAberta={aoMudarAberta}
      titulo="Entrar num espaço"
      descricao="Cole o link ou digite o código de 6 letras que recebeu."
      rodape={
        <Button className="max-md:flex-1" disabled={!codigo} onClick={ir}>
          Continuar
        </Button>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          ir()
        }}
      >
        <Input
          aria-label="Código do convite"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="ABC234"
          autoComplete="off"
          autoCapitalize="characters"
          className="h-12 text-center font-mono text-xl tracking-[0.3em] uppercase"
        />
      </form>
    </Folha>
  )
}
