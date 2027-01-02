import { formatearPrecio } from '@/lib/precio-web'

// Precios tal como están cargados en /admin/precios, para que las páginas de
// servicio muestren siempre los mismos que la portada.
// Si no hay base o no está la fila, se usa el precio de respaldo.
export type PreciosPanel = {
  diagnostico: string
  limpieza: string
  windows: string
  hdmiPs5: string
}

const REGLAS: Record<keyof PreciosPanel, { palabras: RegExp[]; respaldo: string }> = {
  diagnostico: { palabras: [/diagn[oó]stico/i], respaldo: '25.000' },
  // "pasta" evita tomar la fila de limpieza con metal líquido, que tiene otro precio
  limpieza: { palabras: [/limpieza/i, /pasta/i], respaldo: '65.000' },
  windows: { palabras: [/windows/i], respaldo: '85.000' },
  hdmiPs5: { palabras: [/hdmi/i, /(playstation|ps)\s*5/i], respaldo: '250.000' },
}

export async function preciosPanel(): Promise<PreciosPanel> {
  let filas: any[] = []
  try {
    const { prisma } = await import('@/lib/prisma')
    const res: any[] = await prisma.$queryRawUnsafe(`SELECT datos FROM precios_web WHERE id = 1`)
    if (Array.isArray(res[0]?.datos)) filas = res[0].datos
  } catch {
    // sin base: quedan los respaldos
  }
  const buscar = (clave: keyof PreciosPanel) => {
    const { palabras, respaldo } = REGLAS[clave]
    const fila = filas.find((p) => palabras.every((r) => r.test(p?.servicio || '')))
    const texto = formatearPrecio(fila?.precio) || respaldo
    return /^\d/.test(texto) ? `$${texto}` : texto
  }
  return {
    diagnostico: buscar('diagnostico'),
    limpieza: buscar('limpieza'),
    windows: buscar('windows'),
    hdmiPs5: buscar('hdmiPs5'),
  }
}
