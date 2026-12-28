// Prolija el precio tal como se escribió en /admin/precios, solo para mostrarlo.
// No modifica lo guardado en la base: "85000" → "85.000", "x Hora $75000" → "75.000 por hora".
export function formatearPrecio(texto?: string): string {
  let t = (texto || '').trim()
  if (!/\d/.test(t)) return t // vacío, "A convenir", etc.
  const porHora = /(?:\bx|\bpor|\/)\s*(?:hora|hs?)\b\.?/i
  const esPorHora = porHora.test(t)
  t = t
    .replace(porHora, ' ')
    .replace(/^\s*desde\b/i, ' ')
    .replace(/\$/g, ' ')
    .replace(/\d{4,}/g, (n) => n.replace(/\B(?=(\d{3})+$)/g, '.'))
    .replace(/\s+/g, ' ')
    .trim()
  return esPorHora ? `${t} por hora` : t
}
