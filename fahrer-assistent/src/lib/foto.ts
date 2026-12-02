/**
 * Verkleinert ein Foto auf höchstens `maxKante` Pixel (längste Seite) und gibt es
 * als JPEG-data-URL zurück. Handyfotos haben sonst mehrere MB pro Bild.
 */
export async function fotoVerkleinern(datei: File, maxKante = 1024, qualitaet = 0.7): Promise<string> {
  const url = URL.createObjectURL(datei)
  try {
    const bild = await new Promise<HTMLImageElement>((ok, fehler) => {
      const img = new Image()
      img.onload = () => ok(img)
      img.onerror = () => fehler(new Error('Foto konnte nicht gelesen werden'))
      img.src = url
    })
    const faktor = Math.min(1, maxKante / Math.max(bild.naturalWidth, bild.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bild.naturalWidth * faktor)
    canvas.height = Math.round(bild.naturalHeight * faktor)
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Kein Canvas verfügbar')
    ctx.drawImage(bild, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', qualitaet)
  } finally {
    URL.revokeObjectURL(url)
  }
}
