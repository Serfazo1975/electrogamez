// ============================================================
// lib/unificar-clientes.ts — ARCHIVO NUEVO
// Decide qué clientes son el mismo (solo cálculo, no toca la base).
// Mismo CUIT/DNI, mismo teléfono o mismo nombre → un solo cliente.
// NO se unen si los datos se contradicen (dos CUIT/DNI distintos, o mismo
// nombre con teléfonos distintos): pueden ser dos personas diferentes.
// ============================================================

export type Cli = {
  id: string; name: string; phone: string | null; email: string | null; address: string | null
  notes: string | null; cuit: string | null; condIva: string | null; createdAt: Date | string; repairs: number
}

const digitos = (v: unknown) => String(v ?? '').replace(/\D/g, '')
const repetido = (s: string) => /^(\d)\1*$/.test(s) // 5555555, 1111… son de relleno

export function claveDoc(v: unknown) {
  const d = digitos(v)
  if (d.length < 7 || repetido(d)) return ''
  // CUIT de persona: contiene el DNI (20-21429328-6 = DNI 21429328)
  return d.length === 11 && /^2/.test(d) ? d.slice(2, 10).replace(/^0+/, '') : d
}
// Teléfonos del propio taller: se cargan en clientes sin número, no identifican a nadie
const TEL_TALLER = new Set(['1156975880', '2966383251'])
export function claveTel(v: unknown) {
  const d = digitos(v).slice(-10)
  return d.length < 8 || repetido(d) || TEL_TALLER.has(d) ? '' : d
}
const GENERICOS = new Set(['consumidorfinal', 'sinnombre', 'usuario', 'cliente', 'clientes', 'prueba', 'test', 'nn', 'particular'])
export function claveNombre(v: unknown) {
  const n = String(v ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '')
  return n.length < 3 || GENERICOS.has(n) ? '' : n
}
export const par = (a: string, b: string) => [a, b].sort().join('|')

const puntaje = (c: Cli) =>
  (claveDoc(c.cuit) ? 1000 : 0) + (claveTel(c.phone) ? 500 : 0) + (c.address ? 50 : 0) + (c.email ? 50 : 0) + Math.min(c.repairs, 40)

// Devuelve grupos de 2 o más; el primero es el que queda.
export function agrupar(clientes: Cli[], excluidos: Set<string> = new Set()): Cli[][] {
  const lista = [...clientes].sort((a, b) =>
    puntaje(b) - puntaje(a) || +new Date(a.createdAt) - +new Date(b.createdAt) || a.id.localeCompare(b.id))
  let grupos = lista.map(c => [c])

  const valores = (g: Cli[], f: (c: Cli) => string) => new Set(g.map(f).filter(Boolean))
  const seContradicen = (a: Set<string>, b: Set<string>) => a.size > 0 && b.size > 0 && !Array.from(a).some(x => b.has(x))

  // De la coincidencia más segura a la menos segura
  const pasos: [(c: Cli) => string, boolean][] = [
    [c => claveDoc(c.cuit), false], [c => claveTel(c.phone), false], [c => claveNombre(c.name), true],
  ]
  for (const [clave, porNombre] of pasos) {
    const nuevos: Cli[][] = []
    for (const g of grupos) {
      const k = valores(g, clave)
      const candidatos = nuevos.filter(n => {
        if (!Array.from(valores(n, clave)).some(x => k.has(x))) return false
        if (seContradicen(valores(n, c => claveDoc(c.cuit)), valores(g, c => claveDoc(c.cuit)))) return false
        if (porNombre && seContradicen(valores(n, c => claveTel(c.phone)), valores(g, c => claveTel(c.phone)))) return false
        return !n.some(x => g.some(y => excluidos.has(par(x.id, y.id))))
      })
      // Por nombre solo: si hay más de un candidato posible no se adivina
      if (candidatos.length === 1 || (candidatos.length > 1 && !porNombre)) candidatos[0].push(...g)
      else nuevos.push([...g])
    }
    grupos = nuevos
  }
  return grupos.filter(g => g.length > 1)
}
