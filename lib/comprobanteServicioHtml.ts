// ============================================================
// lib/comprobanteServicioHtml.ts
// Arma el HTML imprimible del "Comprobante de servicio técnico"
// SIN datos de cliente (NO fiscal, sin CAE). Usado por
// /admin/comprobante-servicio. Archivo NUEVO: no modifica nada existente.
// ============================================================

import { EMISOR_PRESUPUESTO } from './presupuestoHtml';

export interface ItemServicio {
  descripcion: string;
  cantidad: number;
  precioUnitario: number;
}

export interface DatosComprobanteServicio {
  numero: string;
  fecha: Date;
  equipo: string;
  items: ItemServicio[];
  formaPago: string;
  garantiaDias: number;
  notas: string;
  sello: boolean;
}

const esc = (v: unknown) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const money = (n: number) =>
  new Intl.NumberFormat('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n || 0);

const fechaAR = (d: Date) => d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' });
const horaAR = (d: Date) => d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });

export function htmlComprobanteServicio(d: DatosComprobanteServicio): string {
  const E = EMISOR_PRESUPUESTO;
  const total = d.items.reduce((s, i) => s + i.cantidad * i.precioUnitario, 0);
  const dias = Math.max(0, Math.round(Number(d.garantiaDias) || 0));
  const vence = new Date(d.fecha.getTime());
  vence.setDate(vence.getDate() + dias);

  const filas = d.items
    .map(
      (it) => `<tr>
        <td>${esc(it.descripcion)}</td>
        <td class="cent">${money(it.cantidad)}</td>
        <td class="der">$ ${money(it.precioUnitario)}</td>
        <td class="der">$ ${money(it.cantidad * it.precioUnitario)}</td>
      </tr>`,
    )
    .join('');

  const garantiaTxt = dias > 0
    ? `${dias} día${dias === 1 ? '' : 's'} (hasta ${fechaAR(vence)}) sobre el trabajo realizado`
    : 'Sin garantía';

  const notasHtml = d.notas.trim() ? `<div class="notas"><b>Observaciones:</b> ${esc(d.notas)}</div>` : '';
  const selloHtml = d.sello
    ? `<div class="sello-fila"><div class="sello"><b>${esc(E.selloNombre)}</b><span>${esc(E.selloDni)}</span></div></div>`
    : '';

  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Comprobante de servicio ${esc(d.numero)}</title>
<style>
  @page{size:A4;margin:10mm}
  *{margin:0;padding:0;box-sizing:border-box;font-family:Arial,Helvetica,sans-serif;color:#111}
  body{padding:20px;background:#e5e7eb}
  .hoja{max-width:790px;margin:0 auto;background:#fff;border:1px solid #111;font-size:12px}
  .cab{display:grid;grid-template-columns:1fr 120px 1fr;border-bottom:1px solid #111}
  .cab .izq{padding:12px 14px;border-right:1px solid #111;line-height:1.45}
  .cab .izq .marca{font-size:22px;font-weight:bold;letter-spacing:1px}
  .cab .izq .rubro{font-size:12px;font-style:italic;margin-bottom:6px}
  .cab .centro{display:flex;flex-direction:column;align-items:center}
  .cab .letra{width:64px;height:58px;border:1px solid #111;border-top:none;display:flex;align-items:center;justify-content:center;font-size:40px;font-weight:bold;background:#fff}
  .cab .noval{font-size:9px;font-weight:bold;text-align:center;line-height:1.25;margin-top:6px;padding:0 6px}
  .cab .der{padding:12px 14px;border-left:1px solid #111;line-height:1.6}
  .cab .der .tipo{font-size:17px;font-weight:bold;letter-spacing:.5px;margin-bottom:4px;line-height:1.2}
  .bloque{padding:8px 14px;border-bottom:1px solid #111;line-height:1.6}
  .bloque .fila{display:flex;column-gap:28px;flex-wrap:wrap}
  table{width:100%;border-collapse:collapse}
  th{background:#e5e7eb;padding:6px 10px;text-align:left;font-size:11px;border-bottom:1px solid #111}
  th.cent,td.cent{text-align:center}th.der,td.der{text-align:right}
  td{padding:6px 10px;border-bottom:1px solid #d1d5db;font-size:12px;vertical-align:top}
  .total{display:flex;justify-content:space-between;align-items:center;padding:10px 14px;border-top:1px solid #111;border-bottom:1px solid #111}
  .total .pago{font-size:12px}
  .total .monto{font-size:16px;font-weight:bold}
  .garantia{padding:8px 14px;font-size:11.5px;border-bottom:1px solid #d1d5db}
  .notas{padding:8px 14px;font-size:11px}
  .sello-fila{display:flex;justify-content:flex-end;padding:12px 14px 10px}
  .sello{border:1px solid #111;padding:10px 26px;text-align:center;line-height:1.5;min-width:180px}
  .sello b{display:block;font-size:14px}
  .sello span{display:block;font-size:12px}
  .pie{border-top:1px solid #111;padding:7px 14px;font-size:9.5px;text-align:center;color:#374151}
  .print-btn{position:fixed;top:14px;left:20px;background:#0ea5e9;color:#fff;border:none;padding:10px 20px;border-radius:6px;cursor:pointer;font-weight:bold}
  @media print{
    .print-btn{display:none}
    body{padding:0;background:#fff}
    .hoja{max-width:none}
    .cab,.bloque,tr,.total,.garantia,.notas,.sello-fila,.pie{break-inside:avoid}
  }
</style></head><body>
<button class="print-btn" onclick="window.print()">Imprimir / Guardar PDF</button>
<div class="hoja">
  <div class="cab">
    <div class="izq">
      <div class="marca">${esc(E.marca)}</div>
      <div class="rubro">${esc(E.rubro)}</div>
      <div><b>Domicilio:</b> ${esc(E.domicilio)}</div>
      <div>${esc(E.localidad)}</div>
      <div><b>Web:</b> ${esc(E.web)}</div>
      <div><b>CUIT:</b> ${esc(E.cuit)}</div>
      <div><b>Teléfono:</b> ${esc(E.telefono)}</div>
    </div>
    <div class="centro">
      <div class="letra">X</div>
      <div class="noval">DOCUMENTO NO VÁLIDO COMO FACTURA</div>
    </div>
    <div class="der">
      <div class="tipo">COMPROBANTE DE SERVICIO TÉCNICO</div>
      <div><b>N°:</b> ${esc(d.numero)}</div>
      <div><b>Fecha:</b> ${fechaAR(d.fecha)} ${horaAR(d.fecha)}</div>
    </div>
  </div>
  <div class="bloque">
    <div class="fila">
      <span><b>Cliente:</b> Consumidor Final</span>
      <span><b>Equipo:</b> ${esc(d.equipo || '-')}</span>
    </div>
  </div>
  <table>
    <thead><tr><th>Trabajo / repuesto</th><th class="cent">Cant.</th><th class="der">P. Unit.</th><th class="der">Subtotal</th></tr></thead>
    <tbody>${filas}</tbody>
  </table>
  <div class="total">
    <div class="pago">${d.formaPago.trim() ? `<b>Forma de pago:</b> ${esc(d.formaPago)}` : ''}</div>
    <div class="monto">TOTAL: $ ${money(total)}</div>
  </div>
  <div class="garantia"><b>Garantía:</b> ${esc(garantiaTxt)}. Presentar este comprobante para hacerla válida.</div>
  ${notasHtml}
  ${selloHtml}
  <div class="pie">Comprobante de servicio técnico. No es una factura y no lleva CAE. Gracias por confiar en ElectroGamez.</div>
</div>
</body></html>`;
}
