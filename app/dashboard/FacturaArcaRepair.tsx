'use client'

// ============================================================
// app/dashboard/FacturaArcaRepair.tsx — ARCHIVO NUEVO
// Emitir la Factura C en ARCA desde una fila de Reparaciones, con los
// datos de la reparación precargados, e imprimirla en formato ARCA.
// Si la reparación ya tiene factura emitida, permite reimprimirla.
// Usa los mismos endpoints de siempre (/api/facturar, /api/historial,
// /api/padron). No reemplaza nada: el borrador "Factura C" manual y
// la pantalla "Facturar (ARCA)" siguen funcionando igual.
// ============================================================

import { useState } from 'react'
import { X, Loader2, Printer, Plus, Trash2, Search, CheckCircle2, AlertCircle, MessageCircle } from 'lucide-react'
import { imprimirFacturaArca, formatMoney, fFecha, pdfFacturaArca, nombreArchivoFactura, telWhatsapp, textoWhatsappFactura } from '@/lib/factura-arca-print'

export type RepairParaFactura = {
  code: string
  client: string
  device: string
  issue: string
  cost: string | null
  date?: string
}
export type ClienteParaFactura = {
  id?: string
  name: string
  phone?: string
  cuit?: string
  condIva?: string
  address?: string
}

type Item = { descripcion: string; cantidad: number; precioUnitario: number }

const COND_IVA_COD: Record<string, number> = { 'Responsable Inscripto': 1, 'Exento': 4, 'Consumidor Final': 5, 'Monotributista': 6 }

// 'DD/MM/YYYY' → 'YYYY-MM-DD' (input date). Si no se puede, hoy.
function aIso(ddmmyyyy?: string) {
  const m = (ddmmyyyy || '').match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
  return m ? `${m[3]}-${m[2]}-${m[1]}` : hoyIso()
}
function hoyIso() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const aAfip = (iso: string) => (iso ? iso.replace(/-/g, '') : '')

// Datos guardados de una factura ya emitida → formato que entiende la impresión
export function datosReimpresion(v: any) {
  const [pv, nro] = String(v.numero || '').split('-')
  return {
    ptoVta: Number(v.ptoVta ?? pv) || 0,
    cbteNro: Number(v.cbteNro ?? nro) || 0,
    cbteTipo: Number(v.cbteTipo) || 11,
    fechaCbte: v.fechaCbte || '',
    cae: v.cae || '',
    caeVto: v.caeVto || '',
    total: Number(v.totalFactura ?? v.total) || 0,
    docTipo: Number(v.docTipo) || 99,
    docNro: Number(v.docNro) || 0,
    concepto: Number(v.concepto) || 1,
    fechaServDesde: v.fechaServDesde,
    fechaServHasta: v.fechaServHasta,
    fechaVtoPago: v.fechaVtoPago,
    itemsEmitidos: Array.isArray(v.items) ? v.items : [],
    clienteNombre: v.nombre || 'Consumidor Final',
    condIvaCliente: v.condIva || 'Consumidor Final',
    direccionCliente: v.direccion || '',
  }
}

export default function FacturaArcaRepair({
  repair, cliente, vinculo, onClose, onEmitida,
}: {
  repair: RepairParaFactura
  cliente?: ClienteParaFactura
  vinculo?: any                     // factura ya emitida para esta reparación (si hay)
  onClose: () => void
  onEmitida: (code: string, datos: any) => void
}) {
  const costo = repair.cost ? parseInt(repair.cost.replace(/\D/g, '')) || 0 : 0
  const cuitInicial = String(cliente?.cuit || '').replace(/\D/g, '')

  const [forzarNueva, setForzarNueva] = useState(false)
  const [docTipo, setDocTipo] = useState(cuitInicial ? (cuitInicial.length === 11 ? 80 : 96) : 99)
  const [docNro, setDocNro] = useState(cuitInicial)
  const [nombre, setNombre] = useState(cliente?.name || repair.client || '')
  const [condIva, setCondIva] = useState(cliente?.condIva || (cuitInicial ? '' : 'Consumidor Final'))
  const [direccion, setDireccion] = useState(cliente?.address || '')
  const [concepto, setConcepto] = useState(2) // reparación = Servicios
  const [desde, setDesde] = useState(aIso(repair.date))
  const [hasta, setHasta] = useState(hoyIso())
  const [vto, setVto] = useState(hoyIso())
  const [items, setItems] = useState<Item[]>([
    { descripcion: `Reparación ${repair.device} — ${repair.issue}`.slice(0, 250), cantidad: 1, precioUnitario: costo },
  ])
  const [buscando, setBuscando] = useState(false)
  const [aviso, setAviso] = useState('')
  const [emitiendo, setEmitiendo] = useState(false)
  const [error, setError] = useState('')
  const [emitida, setEmitida] = useState<any>(null)
  const [enviandoWA, setEnviandoWA] = useState(false)

  // NUEVO: mandar la factura por WhatsApp (PDF con formato ARCA y QR)
  async function enviarWhatsapp(v: any) {
    const f = datosReimpresion(v)
    const texto = textoWhatsappFactura(f)
    const tel = telWhatsapp(cliente?.phone)
    const waUrl = `https://wa.me/${tel}?text=${encodeURIComponent(texto)}`
    setEnviandoWA(true)
    try {
      const pdf = await pdfFacturaArca(f)
      const nombre = nombreArchivoFactura(f)
      const file = new File([pdf.output('blob')], nombre, { type: 'application/pdf' })
      // En el celular: menú para compartir el PDF directo a WhatsApp
      const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean }
      if (nav.canShare && nav.canShare({ files: [file] })) {
        try { await nav.share({ files: [file], text: texto, title: nombre } as ShareData) } catch { /* canceló */ }
        return
      }
      // En la computadora: se descarga el PDF y se abre el chat con el texto
      pdf.save(nombre)
      window.open(waUrl, '_blank')
      alert('Se descargó el PDF de la factura. Adjuntalo en el chat de WhatsApp que se abrió (ícono del clip 📎).')
    } catch {
      window.open(waUrl, '_blank')
    } finally {
      setEnviandoWA(false)
    }
  }

  const requiereFechas = concepto === 2 || concepto === 3
  const total = items.reduce((s, i) => s + (Number(i.cantidad) || 0) * (Number(i.precioUnitario) || 0), 0)

  function setItem(i: number, campo: keyof Item, valor: string) {
    const c = [...items]
    if (campo === 'descripcion') c[i].descripcion = valor
    else c[i][campo] = Number(valor) as any
    setItems(c)
  }

  async function buscarArca() {
    const limpio = docNro.replace(/\D/g, '')
    if (limpio.length < 7) return
    setBuscando(true); setAviso('')
    try {
      const res = await fetch('/api/padron?doc=' + limpio, { credentials: 'include', cache: 'no-store' })
      const data = await res.json()
      if (data.ok && data.datos) {
        const d = data.datos
        if (d.nombre) setNombre(d.nombre)
        if (d.condIva) setCondIva(d.condIva)
        if (d.direccion) setDireccion(d.direccion)
        if (d.cuit && d.condIva && d.condIva !== 'Consumidor Final') { setDocTipo(80); setDocNro(d.cuit) }
        setAviso(`Datos traídos de ARCA (CUIT ${d.cuit || limpio}).`)
      } else {
        setAviso('No se encontró en ARCA. Completá los datos a mano.')
      }
    } catch {
      setAviso('No se pudo consultar ARCA (sin conexión).')
    }
    setBuscando(false)
  }

  async function emitir() {
    setError('')
    const validos = items.filter(i => i.descripcion.trim() && i.cantidad > 0 && i.precioUnitario > 0)
    if (validos.length === 0) { setError('Cargá al menos un ítem con descripción, cantidad y precio mayor a 0.'); return }
    if (docTipo !== 99 && !docNro.trim()) { setError('Ingresá el número de documento del cliente.'); return }
    if (requiereFechas && (!desde || !hasta || !vto)) { setError('Para Servicios completá período desde, hasta y vencimiento de pago.'); return }
    if (!confirm(`¿Emitir Factura C en ARCA por $ ${formatMoney(validos.reduce((s, i) => s + i.cantidad * i.precioUnitario, 0))}?\n\nUna vez emitida no se puede borrar: solo se anula con Nota de Crédito.`)) return

    setEmitiendo(true)
    try {
      const res = await fetch('/api/facturar', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include',
        body: JSON.stringify({
          docTipo,
          docNro: docTipo === 99 ? 0 : Number(docNro.replace(/\D/g, '')),
          condIvaReceptor: COND_IVA_COD[condIva] ?? 5,
          concepto,
          fechaServDesde: requiereFechas ? aAfip(desde) : undefined,
          fechaServHasta: requiereFechas ? aAfip(hasta) : undefined,
          fechaVtoPago: requiereFechas ? aAfip(vto) : undefined,
          items: validos,
        }),
      })
      const data = await res.json()
      if (!data.ok) {
        setError((data.error || 'ARCA rechazó el comprobante') + (data.observaciones ? ' — ' + data.observaciones : ''))
        setEmitiendo(false)
        return
      }
      const numero = `${String(data.ptoVta ?? 1).padStart(5, '0')}-${String(data.cbteNro).padStart(8, '0')}`
      const nombreFinal = nombre.trim() || 'Consumidor Final'
      const extra = {
        origen: 'reparaciones', reparacion: repair.code,
        cae: data.cae, caeVto: data.caeVto, condIva: condIva || 'Consumidor Final', direccion,
        ptoVta: data.ptoVta, cbteNro: data.cbteNro, cbteTipo: data.cbteTipo, fechaCbte: data.fechaCbte,
        docTipo: data.docTipo, docNro: data.docNro, concepto: data.concepto,
        fechaServDesde: data.fechaServDesde, fechaServHasta: data.fechaServHasta, fechaVtoPago: data.fechaVtoPago,
        totalFactura: data.total,
      }
      // Vincular la factura al cliente y a la reparación (para reimprimirla después)
      await fetch('/api/historial', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include',
        body: JSON.stringify({
          tipo: 'factura', numero, clienteId: cliente?.id, nombre: nombreFinal,
          telefono: cliente?.phone, cuit: docTipo === 99 ? '' : docNro,
          total: data.total ?? total, items: validos, extra,
        }),
      }).catch(() => {})
      const vinc = { numero, nombre: nombreFinal, total: data.total ?? total, items: validos, ...extra }
      setEmitida(vinc)
      onEmitida(repair.code, vinc)
      imprimirFacturaArca(datosReimpresion(vinc))
    } catch (e: any) {
      setError('Error de conexión: ' + (e?.message || 'desconocido'))
    }
    setEmitiendo(false)
  }

  const inp = 'w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-100 focus:outline-none focus:border-green-500'
  const lbl = 'block text-xs text-gray-400 mb-1'
  const yaFacturada = (emitida || vinculo) && !forzarNueva
  const fact = emitida || vinculo

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-start sm:items-center justify-center p-3 overflow-y-auto">
      <div className="bg-gray-900 border border-gray-700 rounded-2xl w-full max-w-2xl shadow-2xl my-6">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-800">
          <div>
            <h3 className="text-white font-semibold">Factura C — ARCA</h3>
            <p className="text-xs text-gray-400">Reparación {repair.code} · {repair.client}</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800"><X className="w-5 h-5" /></button>
        </div>

        {yaFacturada ? (
          <div className="p-5 space-y-4">
            <div className="flex gap-3 items-start bg-green-900/30 border border-green-800 rounded-xl p-4">
              <CheckCircle2 className="w-5 h-5 text-green-400 shrink-0 mt-0.5" />
              <div className="text-sm text-gray-200 space-y-1">
                <p className="font-semibold text-green-300">{emitida ? 'Factura emitida en ARCA' : 'Esta reparación ya tiene Factura C'}</p>
                <p>Comprobante N° <b>{fact.numero}</b> · Total $ {formatMoney(Number(fact.totalFactura ?? fact.total) || 0)}</p>
                <p>CAE <b>{fact.cae}</b>{fact.caeVto ? ` · Vto. ${fFecha(fact.caeVto)}` : ''}</p>
                <p className="text-gray-400">Cliente: {fact.nombre}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 justify-end">
              {!emitida && (
                <button onClick={() => setForzarNueva(true)} className="px-4 py-2 rounded-lg text-sm text-gray-400 hover:text-white hover:bg-gray-800">
                  Emitir otra factura igual
                </button>
              )}
              <a href="/facturas.html" target="_blank" rel="noopener" className="px-4 py-2 rounded-lg text-sm bg-gray-800 text-gray-200 hover:bg-gray-700">
                Historial / Nota de crédito
              </a>
              <button onClick={() => enviarWhatsapp(fact)} disabled={enviandoWA}
                title={cliente?.phone ? `Enviar a ${cliente.phone}` : 'Elegís el contacto en WhatsApp'}
                className="px-4 py-2 rounded-lg text-sm font-semibold bg-emerald-700 hover:bg-emerald-600 disabled:opacity-60 text-white flex items-center gap-2">
                {enviandoWA ? <Loader2 className="w-4 h-4 animate-spin" /> : <MessageCircle className="w-4 h-4" />} WhatsApp
              </button>
              <button onClick={() => imprimirFacturaArca(datosReimpresion(fact))}
                className="px-4 py-2 rounded-lg text-sm font-semibold bg-green-600 hover:bg-green-500 text-white flex items-center gap-2">
                <Printer className="w-4 h-4" /> {emitida ? 'Imprimir' : 'Reimprimir'}
              </button>
            </div>
          </div>
        ) : (
          <div className="p-5 space-y-4">
            {vinculo && forzarNueva && (
              <div className="flex gap-2 items-start bg-yellow-900/30 border border-yellow-800 rounded-lg p-3 text-xs text-yellow-200">
                <AlertCircle className="w-4 h-4 shrink-0" /> Esta reparación ya tiene la factura {vinculo.numero}. Si emitís otra, quedan las dos en ARCA.
              </div>
            )}

            {/* Cliente */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className={lbl}>Tipo de documento</label>
                <select className={inp} value={docTipo} onChange={e => setDocTipo(Number(e.target.value))}>
                  <option value={99}>Consumidor Final (sin datos)</option>
                  <option value={96}>DNI</option>
                  <option value={80}>CUIT</option>
                </select>
              </div>
              <div>
                <label className={lbl}>N° de documento</label>
                <div className="flex gap-1">
                  <input className={inp} value={docNro} disabled={docTipo === 99} onChange={e => setDocNro(e.target.value)}
                    placeholder={docTipo === 99 ? 'No requerido' : docTipo === 96 ? 'Ej: 21429328' : 'Ej: 20214293286'} />
                  {docTipo !== 99 && (
                    <button type="button" onClick={buscarArca} disabled={buscando} title="Buscar en ARCA"
                      className="px-2 rounded-lg bg-gray-800 border border-gray-700 text-gray-300 hover:text-white">
                      {buscando ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                    </button>
                  )}
                </div>
              </div>
              <div>
                <label className={lbl}>Nombre / Razón Social</label>
                <input className={inp} value={nombre} onChange={e => setNombre(e.target.value)} />
              </div>
              <div>
                <label className={lbl}>Condición de IVA</label>
                <select className={inp} value={condIva} onChange={e => setCondIva(e.target.value)}>
                  <option value="">— No especificada —</option>
                  <option value="Consumidor Final">Consumidor Final</option>
                  <option value="Monotributista">Monotributista</option>
                  <option value="Responsable Inscripto">Responsable Inscripto</option>
                  <option value="Exento">Exento</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className={lbl}>Domicilio</label>
                <input className={inp} value={direccion} onChange={e => setDireccion(e.target.value)} placeholder="Calle 123, Ciudad" />
              </div>
            </div>
            {aviso && <p className="text-xs text-cyan-300">{aviso}</p>}

            {/* Concepto */}
            <div className={`grid gap-3 ${requiereFechas ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-1'}`}>
              <div>
                <label className={lbl}>Concepto</label>
                <select className={inp} value={concepto} onChange={e => setConcepto(Number(e.target.value))}>
                  <option value={1}>Productos</option>
                  <option value={2}>Servicios</option>
                  <option value={3}>Productos y Servicios</option>
                </select>
              </div>
              {requiereFechas && (<>
                <div><label className={lbl}>Período desde</label><input type="date" className={inp} value={desde} onChange={e => setDesde(e.target.value)} /></div>
                <div><label className={lbl}>Período hasta</label><input type="date" className={inp} value={hasta} onChange={e => setHasta(e.target.value)} /></div>
                <div><label className={lbl}>Vto. de pago</label><input type="date" className={inp} value={vto} onChange={e => setVto(e.target.value)} /></div>
              </>)}
            </div>

            {/* Detalle */}
            <div className="space-y-2">
              <label className={lbl}>Detalle</label>
              {items.map((it, i) => (
                <div key={i} className="grid grid-cols-[1fr_60px_110px_32px] gap-2 items-center">
                  <input className={inp} value={it.descripcion} onChange={e => setItem(i, 'descripcion', e.target.value)} placeholder="Descripción" />
                  <input type="number" min="1" className={inp} value={it.cantidad} onChange={e => setItem(i, 'cantidad', e.target.value)} />
                  <input type="number" min="0" step="0.01" className={inp} value={it.precioUnitario} onChange={e => setItem(i, 'precioUnitario', e.target.value)} />
                  <button type="button" onClick={() => items.length > 1 && setItems(items.filter((_, k) => k !== i))}
                    className="p-1.5 rounded-lg text-gray-500 hover:text-red-400 hover:bg-red-900/30" title="Quitar"><Trash2 className="w-4 h-4" /></button>
                </div>
              ))}
              <button type="button" onClick={() => setItems([...items, { descripcion: '', cantidad: 1, precioUnitario: 0 }])}
                className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1"><Plus className="w-3.5 h-3.5" /> Agregar ítem (ej. repuesto)</button>
            </div>

            {error && <div className="bg-red-900/30 border border-red-800 text-red-200 text-sm rounded-lg p-3">⚠️ {error}</div>}

            <div className="flex items-center justify-between pt-2 border-t border-gray-800">
              <div className="text-lg font-bold text-white">Total: $ {formatMoney(total)}</div>
              <button onClick={emitir} disabled={emitiendo}
                className="px-5 py-2.5 rounded-lg font-semibold bg-green-600 hover:bg-green-500 disabled:opacity-60 text-white flex items-center gap-2">
                {emitiendo ? <><Loader2 className="w-4 h-4 animate-spin" /> Emitiendo…</> : <><Printer className="w-4 h-4" /> Emitir en ARCA e imprimir</>}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
