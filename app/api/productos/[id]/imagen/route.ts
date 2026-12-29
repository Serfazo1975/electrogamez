import { NextRequest, NextResponse } from 'next/server'
import { getImagenProducto } from '@/lib/productos'

// NUEVO — Público: la foto de un producto como imagen común.
// En la base las fotos están guardadas como texto (data:image/...;base64).
export const dynamic = 'force-dynamic'

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const imagen = await getImagenProducto(params.id)
    const m = /^data:(image\/(?:jpeg|png|webp|gif));base64,/.exec(imagen)
    if (!m) return new NextResponse(null, { status: 404 })
    return new NextResponse(Buffer.from(imagen.slice(m[0].length), 'base64'), {
      headers: {
        'Content-Type': m[1],
        // La dirección lleva ?v=..., que cambia si cambiás la foto.
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    })
  } catch {
    return new NextResponse(null, { status: 404 })
  }
}
