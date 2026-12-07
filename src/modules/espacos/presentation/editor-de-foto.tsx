import { useRef, useState } from 'react'
import { CameraIcon } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/shared/design-system'
import { Avatar } from './avatar'
import { useEspacos } from './contexto'
import { prepararFoto } from './foto'

/** A sua foto de perfil: a mesma em todos os espaços. */
export function EditorDeFoto({ nome }: { nome: string }) {
  const { minhaFoto, mudarFoto, tirarFoto, membros, eu } = useEspacos()
  const entrada = useRef<HTMLInputElement>(null)
  const [enviando, setEnviando] = useState(false)
  const cor = membros.find((m) => m.usuarioId === eu)?.cor ?? 'lavanda'

  async function escolher(arquivo: File | undefined) {
    if (!arquivo) return
    if (!arquivo.type.startsWith('image/')) {
      toast('Escolha uma imagem (foto ou print).')
      return
    }
    setEnviando(true)
    try {
      await mudarFoto(await prepararFoto(arquivo))
      toast('Foto trocada')
    } catch (e) {
      toast((e as Error).message || 'Não deu para trocar a foto agora.')
    } finally {
      setEnviando(false)
      if (entrada.current) entrada.current.value = ''
    }
  }

  return (
    <div className="flex items-center gap-4">
      <button
        type="button"
        onClick={() => entrada.current?.click()}
        aria-label={minhaFoto ? 'Trocar a foto' : 'Pôr uma foto'}
        className="group relative cursor-pointer rounded-full"
        disabled={enviando}
      >
        <Avatar
          membro={{ nome, cor, foto: minhaFoto }}
          tamanho="x"
          className={enviando ? 'opacity-50' : undefined}
        />
        <span className="absolute -right-0.5 -bottom-0.5 grid size-7 place-items-center rounded-full bg-acao text-acao-texto ring-2 ring-cartao transition-transform group-hover:scale-105">
          <CameraIcon className="size-3.5" />
        </span>
      </button>
      <div className="flex min-w-0 flex-col items-start gap-1">
        <span className="text-[13px] text-texto-3">
          {enviando
            ? 'Enviando…'
            : 'Aparece no lugar das iniciais, para quem divide um espaço com você.'}
        </span>
        <div className="flex gap-1">
          <Button
            size="sm"
            variant="outline"
            onClick={() => entrada.current?.click()}
            disabled={enviando}
          >
            {minhaFoto ? 'Trocar' : 'Pôr foto'}
          </Button>
          {minhaFoto && (
            <Button
              size="sm"
              variant="ghost"
              className="text-texto-3"
              disabled={enviando}
              onClick={() =>
                void tirarFoto().then(
                  () => toast('Foto tirada'),
                  (e: Error) => toast(e.message),
                )
              }
            >
              Tirar
            </Button>
          )}
        </div>
      </div>
      {/* seletor de arquivo do sistema (galeria/câmera no celular), escondido atrás do botão */}
      <input
        ref={entrada}
        type="file"
        accept="image/*"
        hidden
        aria-label="Escolher foto"
        onChange={(e) => void escolher(e.target.files?.[0])}
      />
    </div>
  )
}
