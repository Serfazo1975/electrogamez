import { NextResponse } from 'next/server'
import { listCarrusel } from '@/lib/productos'

// NUEVO — Público: TODOS los productos para el carrusel de la portada.
// Va liviano: en vez de mandar las fotos adentro de la lista, manda la
// dirección de cada una (/api/productos/ID/imagen) y el navegador las pide
// a medida que hacen falta. /api/productos/destacados sigue igual que antes.
export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    return NextResponse.json(await listCarrusel(), {
      headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' },
    })
  } catch {
    return NextResponse.json([]) // sin base: el carrusel simplemente no se muestra
  }
}
