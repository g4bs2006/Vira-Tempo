/**
 * Prepara a foto no aparelho: recorta o centro em quadrado e reduz para 320px
 * em WebP (≈ 20–40 KB). Fotos de celular de vários MB viram uma miniatura leve.
 */
export async function prepararFoto(arquivo: Blob, lado = 320): Promise<Blob> {
  const imagem = await createImageBitmap(arquivo, { imageOrientation: 'from-image' })
  const menor = Math.min(imagem.width, imagem.height)
  const tela = document.createElement('canvas')
  tela.width = lado
  tela.height = lado
  const ctx = tela.getContext('2d')
  if (!ctx) throw new Error('Não deu para preparar a foto neste aparelho.')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(
    imagem,
    (imagem.width - menor) / 2,
    (imagem.height - menor) / 2,
    menor,
    menor,
    0,
    0,
    lado,
    lado,
  )
  imagem.close()
  const blob = await new Promise<Blob | null>((ok) => tela.toBlob(ok, 'image/webp', 0.85))
  // navegador sem WebP no canvas: JPEG
  return (
    blob ??
    (await new Promise<Blob>((ok, falha) =>
      tela.toBlob((b) => (b ? ok(b) : falha(new Error('foto'))), 'image/jpeg', 0.85),
    ))
  )
}
