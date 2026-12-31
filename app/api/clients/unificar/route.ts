import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { dbReady, fmtDate } from '@/lib/api-helpers'
import { ADMIN_COOKIE, verifyAdminToken } from '@/lib/admin-session'
import { agrupar, claveDoc, claveNombre, claveTel, par, type Cli } from '@/lib/unificar-clientes'

// ============================================================
// app/api/clients/unificar/route.ts — ARCHIVO NUEVO
// Une clientes repetidos en uno solo. Reparaciones, presupuestos y facturas
// pasan al cliente que queda. Lo unido se resguarda completo en la tabla
// NUEVA clientes_unificados y se puede deshacer.
//   POST {}               → unifica lo que corresponda
//   POST { unir: [id que queda, id que se suma] } → une dos a mano
//   POST { deshacer: 12 } → vuelve a separar esa unión (y no la repite)
// ============================================================

export const dynamic = 'force-dynamic'

const CAMPOS = ['phone', 'email', 'address', 'cuit', 'condIva'] as const

async function preparar(tx: any) {
  // Una sola unificación a la vez (dos pestañas abiertas no se pisan)
  await tx.$executeRawUnsafe(`SELECT pg_advisory_xact_lock(214293286)`)
  await tx.$executeRawUnsafe(`ALTER TABLE "Client" ADD COLUMN IF NOT EXISTS cuit TEXT`)
  await tx.$executeRawUnsafe(`ALTER TABLE "Client" ADD COLUMN IF NOT EXISTS "condIva" TEXT`)
  await tx.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS clientes_unificados (
    id SERIAL PRIMARY KEY,
    principal_id TEXT NOT NULL,
    datos JSONB NOT NULL,
    creado TIMESTAMPTZ DEFAULT NOW(),
    deshecho TIMESTAMPTZ
  )`)
}

const existeDocs = async (tx: any) =>
  !!(await tx.$queryRawUnsafe(`SELECT to_regclass('cliente_documentos')::text AS t`))[0]?.t

async function historial(tx: any) {
  const filas: any[] = await tx.$queryRawUnsafe(
    `SELECT id, principal_id, datos, creado FROM clientes_unificados WHERE deshecho IS NULL ORDER BY id DESC LIMIT 1000`)
  const alias: Record<string, string> = {}
  for (const f of filas) for (const u of f.datos.unidos) alias[u.id] = f.principal_id
  return {
    alias,
    uniones: filas.map(f => ({
      id: f.id, fecha: fmtDate(f.creado), nombre: f.datos.principal.name, principalId: f.principal_id,
      unidos: f.datos.unidos.map((u: any) => [u.name, u.phone, u.cuit].filter(Boolean).join(' · ')),
    })),
  }
}

// Sin "aMano" une los repetidos que detecta; con "aMano" une solo esos dos.
async function unificar(tx: any, aMano?: string[]) {
  const clientes: Cli[] = await tx.$queryRawUnsafe(
    `SELECT c.id, c.name, c.phone, c.email, c.address, c.notes, c.cuit, c."condIva", c."createdAt",
            (SELECT count(*)::int FROM "Repair" r WHERE r."clientId" = c.id) AS repairs
       FROM "Client" c`)
  const desh: any[] = await tx.$queryRawUnsafe(`SELECT principal_id, datos FROM clientes_unificados WHERE deshecho IS NOT NULL`)
  const excluidos = new Set<string>()
  for (const d of desh) {
    const ids = [d.principal_id, ...d.datos.unidos.map((u: any) => u.id)]
    ids.forEach((a, i) => ids.slice(i + 1).forEach(b => excluidos.add(par(a, b))))
  }
  const elegidos = (aMano ?? []).map(id => clientes.find(c => c.id === id)).filter((c): c is Cli => !!c)
  const grupos = aMano ? (elegidos.length === 2 && elegidos[0] !== elegidos[1] ? [elegidos] : []) : agrupar(clientes, excluidos)
  if (!grupos.length) return 0
  const docs: any[] = (await existeDocs(tx))
    ? await tx.$queryRawUnsafe(`SELECT id, cliente_id, nombre, telefono, cuit FROM cliente_documentos`) : []

  for (const [p, ...otros] of grupos) {
    const ids = otros.map(o => o.id)
    const reps: any[] = await tx.$queryRawUnsafe(`SELECT id, "clientId" FROM "Repair" WHERE "clientId" = ANY($1::text[])`, ids)
    // Documentos del cliente que desaparece: por id, o sueltos que coincidían por CUIT, teléfono o nombre
    const suyos = docs.filter(d => d.cliente_id ? ids.includes(d.cliente_id) : otros.some(o =>
      (claveDoc(o.cuit) && claveDoc(d.cuit) === claveDoc(o.cuit)) ||
      (claveTel(o.phone) && claveTel(d.telefono) === claveTel(o.phone)) ||
      (claveNombre(o.name) && claveNombre(d.nombre) === claveNombre(o.name))))

    // El que queda conserva lo suyo; solo se completa lo que le faltaba
    const completado: Record<string, string> = {}
    for (const k of CAMPOS) {
      if (p[k]) continue
      const v = otros.map(o => o[k]).find(Boolean)
      if (v) completado[k] = v
    }
    const datos = {
      principal: p, unidos: otros, completado,
      reparaciones: reps.map(r => ({ id: r.id, de: r.clientId })),
      documentos: suyos.map(d => ({ id: d.id, de: d.cliente_id })),
    }
    await tx.$executeRawUnsafe(`INSERT INTO clientes_unificados (principal_id, datos) VALUES ($1, $2::jsonb)`, p.id, JSON.stringify(datos))
    await tx.$executeRawUnsafe(`UPDATE "Repair" SET "clientId" = $1 WHERE "clientId" = ANY($2::text[])`, p.id, ids)
    if (suyos.length) await tx.$executeRawUnsafe(`UPDATE cliente_documentos SET cliente_id = $1 WHERE id = ANY($2::int[])`, p.id, suyos.map(d => d.id))
    suyos.forEach(d => { d.cliente_id = p.id })
    // Primero se quitan los repetidos: el teléfono es único en la tabla
    await tx.$executeRawUnsafe(`DELETE FROM "Client" WHERE id = ANY($1::text[])`, ids)
    for (const k of Object.keys(completado)) // k sale de CAMPOS, no del usuario
      await tx.$executeRawUnsafe(`UPDATE "Client" SET "${k}" = $1, "updatedAt" = NOW() WHERE id = $2`, completado[k], p.id)
  }
  return grupos.length
}

async function deshacer(tx: any, id: number): Promise<string | null> {
  const f = (await tx.$queryRawUnsafe(`SELECT principal_id, datos FROM clientes_unificados WHERE id = $1 AND deshecho IS NULL`, id))[0]
  if (!f) return 'Esa unificación no existe o ya se deshizo.'
  const p = (await tx.$queryRawUnsafe(`SELECT * FROM "Client" WHERE id = $1`, f.principal_id))[0]
  if (!p) return 'Ese cliente después se unió con otro: deshacé primero la unificación más nueva.'
  const d = f.datos
  for (const k of CAMPOS)
    if (d.completado[k] && p[k] === d.completado[k]) await tx.$executeRawUnsafe(`UPDATE "Client" SET "${k}" = NULL WHERE id = $1`, p.id)
  for (const u of d.unidos)
    await tx.$executeRawUnsafe(
      `INSERT INTO "Client" (id, name, phone, email, address, notes, cuit, "condIva", "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::timestamp,NOW())`,
      u.id, u.name, u.phone, u.email, u.address, u.notes, u.cuit, u.condIva, String(u.createdAt).replace('Z', ''))
  for (const r of d.reparaciones)
    await tx.$executeRawUnsafe(`UPDATE "Repair" SET "clientId" = $1 WHERE id = $2 AND "clientId" = $3`, r.de, r.id, p.id)
  for (const x of d.documentos)
    await tx.$executeRawUnsafe(`UPDATE cliente_documentos SET cliente_id = $1 WHERE id = $2 AND cliente_id = $3`, x.de, x.id, p.id)
  await tx.$executeRawUnsafe(`UPDATE clientes_unificados SET deshecho = NOW() WHERE id = $1`, id)
  return null
}

export async function POST(req: NextRequest) {
  if (!(await verifyAdminToken(cookies().get(ADMIN_COOKIE)?.value))) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  if (!dbReady()) return NextResponse.json({ error: 'no-db' }, { status: 503 })
  try {
    const { prisma } = await import('@/lib/prisma')
    const body = await req.json().catch(() => ({}))
    // Todo o nada: si algo falla no queda ningún cambio a medias
    const r = await prisma.$transaction(async (tx: any) => {
      await preparar(tx)
      if (body.deshacer) {
        const error = await deshacer(tx, Number(body.deshacer) || 0)
        return error ? { error } : { nuevas: 0, ...(await historial(tx)) }
      }
      if (Array.isArray(body.unir)) {
        const n = await unificar(tx, body.unir.map(String))
        return n ? { nuevas: n, ...(await historial(tx)) } : { error: 'No se encontraron los dos clientes a unir.' }
      }
      const nuevas = await unificar(tx)
      return { nuevas, ...(await historial(tx)) }
    }, { maxWait: 5000, timeout: 20000 })
    return NextResponse.json(r, { status: 'error' in r ? 409 : 200 })
  } catch (e: any) {
    console.error('unificar clientes:', e)
    return NextResponse.json({ error: 'No se pudo completar; no se cambió nada.' }, { status: 500 })
  }
}
