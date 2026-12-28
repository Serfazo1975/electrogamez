import { NextRequest, NextResponse } from 'next/server'
import { ADMIN_COOKIE, verifyAdminToken } from '@/lib/admin-session'
import { dbReady } from '@/lib/api-helpers'

// Datos del Banco de Pruebas (fichas, caja, precios y PDF propios). Solo administrador.
export const dynamic = 'force-dynamic'

const RUTA = /^data\/users\/admin(\/[A-Za-z0-9_.-]{1,120}){0,4}$/
let lista: Promise<unknown> | null = null

async function db() {
  const { prisma } = await import('@/lib/prisma')
  // La tabla se crea sola la primera vez. RLS activado para que no quede
  // expuesta por la API pública de la base (Prisma entra como dueño).
  lista ??= (async () => {
    await prisma.$executeRawUnsafe(
      'CREATE TABLE IF NOT EXISTS "BancoDoc" ("path" TEXT PRIMARY KEY, "parent" TEXT NOT NULL, "data" JSONB NOT NULL, "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP)'
    )
    await prisma.$executeRawUnsafe('CREATE INDEX IF NOT EXISTS "BancoDoc_parent_idx" ON "BancoDoc" ("parent")')
    await prisma.$executeRawUnsafe('ALTER TABLE "BancoDoc" ENABLE ROW LEVEL SECURITY')
  })().catch((e) => { lista = null; throw e })
  await lista
  return prisma
}

type Ctx = (prisma: Awaited<ReturnType<typeof db>>) => Promise<NextResponse>

async function con(req: NextRequest, fn: Ctx) {
  if (!(await verifyAdminToken(req.cookies.get(ADMIN_COOKIE)?.value)))
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  if (!dbReady()) return NextResponse.json({ error: 'no-db' }, { status: 503 })
  try {
    return await fn(await db())
  } catch (e) {
    console.error('banco', e)
    return NextResponse.json({ error: 'fail' }, { status: 500 })
  }
}

const mala = () => NextResponse.json({ error: 'ruta' }, { status: 400 })
const id = (path: string) => path.slice(path.lastIndexOf('/') + 1)

export async function GET(req: NextRequest) {
  return con(req, async (prisma) => {
    const q = req.nextUrl.searchParams
    if (q.has('ping')) return NextResponse.json({ ok: true })
    const col = q.get('col')
    if (col) {
      if (!RUTA.test(col)) return mala()
      const filas = await prisma.bancoDoc.findMany({ where: { parent: col } })
      return NextResponse.json({ docs: filas.map((f) => ({ id: id(f.path), data: f.data })) })
    }
    const path = q.get('doc') ?? ''
    if (!RUTA.test(path)) return mala()
    const f = await prisma.bancoDoc.findUnique({ where: { path } })
    return NextResponse.json({ id: id(path), data: f?.data ?? null })
  })
}

export async function PUT(req: NextRequest) {
  return con(req, async (prisma) => {
    const body = await req.json().catch(() => null)
    const path = String(body?.path ?? '')
    const data = body?.data
    if (!RUTA.test(path) || !data || typeof data !== 'object') return mala()
    const parent = path.slice(0, path.lastIndexOf('/'))
    await prisma.bancoDoc.upsert({
      where: { path },
      create: { path, parent, data },
      update: { data },
    })
    return NextResponse.json({ ok: true })
  })
}

export async function DELETE(req: NextRequest) {
  return con(req, async (prisma) => {
    const path = req.nextUrl.searchParams.get('doc') ?? ''
    if (!RUTA.test(path)) return mala()
    await prisma.bancoDoc.deleteMany({ where: { path } })
    return NextResponse.json({ ok: true })
  })
}
