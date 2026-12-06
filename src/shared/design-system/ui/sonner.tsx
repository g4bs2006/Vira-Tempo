import { Toaster as Sonner, type ToasterProps } from 'sonner'

function Toaster({ theme, ...props }: ToasterProps) {
  return (
    <Sonner
      theme={theme}
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            '!bg-acao !text-acao-texto !border-transparent !rounded-lg !shadow-[0_12px_32px_-8px_rgb(0_0_0/0.35)] !font-sans !text-sm',
          actionButton:
            '!bg-transparent !text-acao-texto !underline !underline-offset-4 !font-normal',
          description: '!text-acao-texto/70',
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
