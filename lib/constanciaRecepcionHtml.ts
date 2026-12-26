// ============================================================
// lib/constanciaRecepcionHtml.ts
// Arma el HTML imprimible de la "Constancia de recepción de equipo"
// SIN datos de cliente y SIN precio. Usado por /admin/constancia-recepcion.
// Archivo NUEVO: no modifica nada existente.
// ============================================================

import { EMISOR_PRESUPUESTO } from './presupuestoHtml';

export interface DatosConstanciaRecepcion {
  numero: string;
  fecha: Date;
  equipo: string;
  serie: string;
  accesorios: string;
  estado: string;
  falla: string;
  duplicado: boolean;
}

const esc = (v: unknown) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const fechaAR = (d: Date) => d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' });
const horaAR = (d: Date) => d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });

function hoja(d: DatosConstanciaRecepcion, copia: string): string {
  const E = EMISOR_PRESUPUESTO;
  const fila = (label: string, valor: string) =>
    valor.trim() ? `<div class="dato"><b>${label}:</b> <span>${esc(valor.trim())}</span></div>` : '';
  return `<div class="hoja">
  <div class="cab">
    <div class="izq">
      <div class="marca">${esc(E.marca)}</div>
      <div class="rubro">${esc(E.rubro)}</div>
      <div>${esc(E.domicilio)} · ${esc(E.localidad)}</div>
      <div>${esc(E.web)} · Tel: ${esc(E.telefono)}</div>
    </div>
    <div class="der">
      <div class="tipo">CONSTANCIA DE RECEPCIÓN DE EQUIPO</div>
      <div><b>N°:</b> <span class="nro">${esc(d.numero)}</span></div>
      <div><b>Fecha de ingreso:</b> ${fechaAR(d.fecha)} ${horaAR(d.fecha)}</div>
      ${copia ? `<div class="copia">${esc(copia)}</div>` : ''}
    </div>
  </div>
  <div class="cuerpo">
    <p class="intro">Se deja constancia de que en la fecha indicada se recibió en reparación / revisión el siguiente equipo:</p>
    ${fila('Equipo', d.equipo || '-')}
    ${fila('N° de serie', d.serie)}
    ${fila('Accesorios entregados', d.accesorios)}
    ${fila('Estado visual', d.estado)}
    ${fila('Falla reportada', d.falla)}
  </div>
  <div class="cond">
    Conservá esta constancia: el equipo se retira presentándola o indicando el N° <b>${esc(d.numero)}</b>.
    El presupuesto se informa luego de la revisión técnica. ElectroGamez no se responsabiliza por equipos no retirados luego de 90 días.
  </div>
  <div class="firmas">
    <div class="firma"><div class="linea"></div>Recibió (ElectroGamez)</div>
    <div class="firma"><div class="linea"></div>Entregó</div>
  </div>
  <div class="pie">Constancia de recepción. No es una factura ni un presupuesto.</div>
</div>`;
}

export function htmlConstanciaRecepcion(d: DatosConstanciaRecepcion): string {
  const cuerpo = d.duplicado
    ? `${hoja(d, 'ORIGINAL · CLIENTE')}<div class="corte">✂ - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -</div>${hoja(d, 'DUPLICADO · TALLER')}`
    : hoja(d, '');

  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Constancia de recepción ${esc(d.numero)}</title>
<style>
  @page{size:A4;margin:10mm}
  *{margin:0;padding:0;box-sizing:border-box;font-family:Arial,Helvetica,sans-serif;color:#111}
  body{padding:20px;background:#e5e7eb}
  .hoja{max-width:790px;margin:0 auto;background:#fff;border:1px solid #111;font-size:12px}
  .cab{display:grid;grid-template-columns:1fr 1fr;border-bottom:1px solid #111}
  .cab .izq{padding:12px 14px;border-right:1px solid #111;line-height:1.45}
  .cab .izq .marca{font-size:22px;font-weight:bold;letter-spacing:1px}
  .cab .izq .rubro{font-size:12px;font-style:italic;margin-bottom:6px}
  .cab .der{padding:12px 14px;line-height:1.6}
  .cab .der .tipo{font-size:16px;font-weight:bold;letter-spacing:.5px;margin-bottom:4px;line-height:1.2}
  .cab .der .nro{font-family:'Courier New',monospace;font-size:15px;font-weight:bold}
  .cab .der .copia{display:inline-block;margin-top:4px;border:1px solid #111;padding:1px 8px;font-size:10px;font-weight:bold;letter-spacing:1px}
  .cuerpo{padding:10px 14px;line-height:1.6;border-bottom:1px solid #111}
  .cuerpo .intro{margin-bottom:6px}
  .cuerpo .dato span{white-space:pre-wrap;overflow-wrap:anywhere}
  .cond{padding:8px 14px;font-size:10.5px;line-height:1.45;border-bottom:1px solid #d1d5db}
  .firmas{display:flex;justify-content:space-around;gap:20px;padding:34px 14px 12px}
  .firma{text-align:center;font-size:11px;min-width:200px}
  .firma .linea{border-top:1px solid #111;margin-bottom:4px}
  .pie{border-top:1px solid #111;padding:6px 14px;font-size:9.5px;text-align:center;color:#374151}
  .corte{max-width:790px;margin:14px auto;text-align:center;color:#6b7280;font-size:12px;letter-spacing:1px;overflow:hidden;white-space:nowrap}
  .print-btn{position:fixed;top:14px;left:20px;background:#16a34a;color:#fff;border:none;padding:10px 20px;border-radius:6px;cursor:pointer;font-weight:bold}
  @media print{
    .print-btn{display:none}
    body{padding:0;background:#fff}
    .hoja{max-width:none;break-inside:avoid}
    .corte{max-width:none}
  }
</style></head><body>
<button class="print-btn" onclick="window.print()">Imprimir / Guardar PDF</button>
${cuerpo}
</body></html>`;
}
