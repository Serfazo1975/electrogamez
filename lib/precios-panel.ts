import { formatearPrecio } from '@/lib/precio-web'

// Precio del HDMI de PS5 tal como está cargado en /admin/precios,
// para que la página de PlayStation muestre siempre el mismo que la portada.
// Si no hay base o no está la fila, usa el precio de respaldo.
const HDMI_PS5_RESPALDO = '250.000'

export async function precioHdmiPs5(): Promise<string> {
  let texto = HDMI_PS5_RESPALDO
  try {
    const { prisma } = await import('@/lib/prisma')
    const filas: any[] = await prisma.$queryRawUnsafe(`SELECT datos FROM precios_web WHERE id = 1`)
    const datos = filas[0]?.datos
    const fila = Array.isArray(datos)
      ? datos.find((p: any) => /hdmi/i.test(p?.servicio || '') && /(playstation|ps)\s*5/i.test(p?.servicio || ''))
      : undefined
    texto = formatearPrecio(fila?.precio) || HDMI_PS5_RESPALDO
  } catch {
    // sin base: queda el respaldo
  }
  return /^\d/.test(texto) ? `$${texto}` : texto
}
