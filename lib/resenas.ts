// ============================================================
// lib/resenas.ts — Reseñas de Google que muestra la portada
// Para sumar una reseña nueva: agregarla ARRIBA de todo en RESENAS
// (texto tal cual está en Google) y actualizar TOTAL_EN_GOOGLE y PUNTAJE
// con lo que dice la ficha. Las anteriores no se borran.
// `fecha` es aproximada (Google solo dice "hace X meses"); con ella la
// página calcula sola el "Hace ...", así no queda viejo.
// ============================================================

export interface Resena {
  nombre: string
  texto: string
  estrellas: number
  fecha: string // AAAA-MM-DD
  iniciales: string
  color: string
  badge?: string
}

export const PUNTAJE = 5.0
export const TOTAL_EN_GOOGLE = 8

export const RESENAS: Resena[] = [
  {
    nombre: 'Lautaro Soto',
    texto: 'excelente atención y productos garantizados!',
    estrellas: 5,
    fecha: '2026-10-25',
    iniciales: 'LS',
    color: '#0d9488',
  },
  {
    nombre: 'Karina Miranda',
    texto: 'Una excelente atención inmediata... super recomendable!!!',
    estrellas: 5,
    fecha: '2026-08-25',
    iniciales: 'KM',
    color: '#7c3aed',
  },
  {
    nombre: 'Rodrigo Diaz',
    texto: 'Excelente atención, muy responsable y rápido.',
    estrellas: 5,
    fecha: '2026-08-25',
    iniciales: 'RD',
    color: '#2563eb',
  },
  {
    nombre: 'Madeleine Devetac',
    texto: 'Excelente atención y servicio! Muy recomendable.',
    estrellas: 5,
    fecha: '2026-08-25',
    iniciales: 'MD',
    color: '#0891b2',
  },
  {
    nombre: 'Elisa Velazquez',
    texto: 'Excelente Servicio, siempre que tengo un problema con mi computadora él me lo soluciona.',
    estrellas: 5,
    fecha: '2026-08-25',
    iniciales: 'EV',
    color: '#059669',
  },
  {
    nombre: 'Marcelo Daniel Menchon',
    texto: 'Me soluciona todo en mi local y siempre atento. Responsable 100%.',
    estrellas: 5,
    fecha: '2026-08-25',
    iniciales: 'MM',
    color: '#d97706',
    badge: 'Local Guide',
  },
  {
    nombre: 'Ltr Snck',
    texto: 'Excelente servicio, super recomendado.',
    estrellas: 5,
    fecha: '2026-08-18',
    iniciales: 'LS',
    color: '#dc2626',
  },
]

// '2026-08-25' → "Hace 4 meses" (mismo estilo que Google)
export function haceCuanto(fecha: string, ahora: Date = new Date()): string {
  const dias = Math.max(0, Math.floor((ahora.getTime() - Date.parse(fecha)) / 86400000))
  const decir = (n: number, uno: string, varios: string) => `Hace ${n === 1 ? uno : `${n} ${varios}`}`
  if (dias < 1) return 'Hoy'
  if (dias < 7) return decir(dias, 'un día', 'días')
  if (dias < 30) return decir(Math.floor(dias / 7), 'una semana', 'semanas')
  if (dias < 365) return decir(Math.min(11, Math.floor(dias / 30)), 'un mes', 'meses')
  return decir(Math.floor(dias / 365), 'un año', 'años')
}
