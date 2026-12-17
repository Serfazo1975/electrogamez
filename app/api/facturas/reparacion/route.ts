import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { dbReady } from '@/lib/api-helpers'
import { ADMIN_COOKIE, verifyAdminToken } from '@/lib/admin-session'

// ============================================================
// app/api/facturas/reparacion/route.ts — ARCHIVO NUEVO
// SOLO LECTURA. Devuelve qué reparaciones ya tienen Factura C emitida
// en ARCA (vínculo guardado en cliente_documentos.extra.reparacion al
// facturar desde la fila de Reparaciones), con todos los datos para
// reimprimirla. No crea ni modifica tablas.
//   GET /api/facturas/reparacion → { vinculos: { 'EG-2026-0023': {...} } }
// ============================================================

export const dynamic = 'force-dynamic'

export async function GET() {
  if (!(await verifyAdminToken(cookies().get(ADMIN_COOKIE)?.value))) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  }
  if (!dbReady()) return NextResponse.json({ vinculos: {} })
  try {
    const { prisma } = await import('@/lib/prisma')
    let filas: any[] = []
    try {
      filas = await prisma.$queryRawUnsafe(
        `SELECT numero, nombre, cuit, total::float AS total, items, extra, creado
           FROM cliente_documentos
          WHERE tipo = 'factura' AND extra->>'reparacion' IS NOT NULL
          ORDER BY id DESC LIMIT 2000`
      )
    } catch { /* la tabla todavía no existe: ninguna reparación facturada */ }

    const vinculos: Record<string, any> = {}
    for (const f of filas) {
      const rep = String(f.extra?.reparacion || '')
      if (!rep || vinculos[rep]) continue // queda la más reciente
      vinculos[rep] = {
        numero: f.numero,
        nombre: f.nombre,
        total: Number(f.total) || 0,
        items: Array.isArray(f.items) ? f.items : [],
        creado: f.creado,
        ...(f.extra || {}),
      }
    }
    return NextResponse.json({ vinculos })
  } catch (e: any) {
    return NextResponse.json({ vinculos: {}, error: String(e?.message || e) })
  }
}
