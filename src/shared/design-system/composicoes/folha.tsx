import type { ReactNode } from 'react'
import { useEhCelular } from '@/shared/lib/use-eh-celular'
import { cn } from '@/shared/lib/cn'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../ui/dialog'
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '../ui/drawer'

/**
 * Folha: o formulário do app. Diálogo no computador, folha de baixo no celular.
 */
export function Folha({
  aberta,
  aoMudarAberta,
  titulo,
  descricao,
  children,
  rodape,
  className,
}: {
  aberta: boolean
  aoMudarAberta: (aberta: boolean) => void
  titulo: ReactNode
  descricao?: ReactNode
  children: ReactNode
  rodape?: ReactNode
  className?: string
}) {
  const celular = useEhCelular()
  if (celular) {
    return (
      <Drawer open={aberta} onOpenChange={aoMudarAberta} repositionInputs={false}>
        <DrawerContent className={className}>
          <DrawerHeader className={descricao ? undefined : 'pb-1'}>
            <DrawerTitle>{titulo}</DrawerTitle>
            <DrawerDescription className={descricao ? undefined : 'sr-only'}>
              {descricao ?? titulo}
            </DrawerDescription>
          </DrawerHeader>
          <div className="min-h-0 flex-1 barra-rolagem-fina overflow-y-auto px-4 pb-2">
            {children}
          </div>
          {rodape && <div className="flex gap-2 border-t border-linha p-4">{rodape}</div>}
        </DrawerContent>
      </Drawer>
    )
  }
  return (
    <Dialog open={aberta} onOpenChange={aoMudarAberta}>
      <DialogContent className={cn('gap-5', className)}>
        <DialogHeader>
          <DialogTitle>{titulo}</DialogTitle>
          <DialogDescription className={descricao ? undefined : 'sr-only'}>
            {descricao ?? titulo}
          </DialogDescription>
        </DialogHeader>
        <div className="-mx-6 max-h-[60vh] barra-rolagem-fina overflow-y-auto px-6">{children}</div>
        {rodape && <div className="flex justify-end gap-2">{rodape}</div>}
      </DialogContent>
    </Dialog>
  )
}
