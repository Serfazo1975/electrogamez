// ============================================================
// lib/presupuestoHtml.ts
// Arma el HTML imprimible del presupuesto (formato estilo factura,
// NO fiscal, sin CAE). Usado por /admin/presupuesto.
// ============================================================

export interface ItemPresupuesto {
  descripcion: string;
  cantidad: number;
  precioUnitario: number;
}

export interface DatosPresupuesto {
  numero: string;
  fecha: Date;
  validezDias: number;
  cliente: string;
  telefono: string;
  dni?: string;
  direccion?: string;
  equipo: string;
  items: ItemPresupuesto[];
  notas: string;
  fotos: string[];
  sello: boolean;
  /** Informe técnico opcional: solo se imprime si incluirInforme es true y el texto no está vacío */
  incluirInforme?: boolean;
  informeTecnico?: string;
}

export const MAX_FOTOS_PRESUPUESTO = 4;

export const EMISOR_PRESUPUESTO = {
  marca: 'ELECTROGAMEZ',
  rubro: 'Servicio técnico PlayStation y PC',
  domicilio: 'Los Pozos 458',
  localidad: 'Río Gallegos, Santa Cruz',
  web: 'www.electrogamez.ar',
  cuit: '20-21429328-6',
  telefono: '11-5697-5880 / 2966-383251',
  selloNombre: 'Sergio Fazzini',
  selloDni: 'DNI 21429328',
};

const esc = (v: unknown) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const money = (n: number) =>
  new Intl.NumberFormat('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n || 0);

const fechaAR = (d: Date) => d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' });

export function htmlPresupuesto(d: DatosPresupuesto): string {
  const E = EMISOR_PRESUPUESTO;
  const total = d.items.reduce((s, i) => s + i.cantidad * i.precioUnitario, 0);
  const dias = Math.max(1, Math.round(Number(d.validezDias) || 0));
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

  const fotosLista = d.fotos.slice(0, MAX_FOTOS_PRESUPUESTO);
  // 1 foto: grande; 2 fotos: lado a lado; 3-4 fotos: grilla 2x2 con altura limitada
  const fotosClase = fotosLista.length >= 3 ? 'fotos fotos-grilla' : fotosLista.length === 2 ? 'fotos fotos-dos' : 'fotos';
  const fotosHtml = fotosLista.length
    ? `<div class="${fotosClase}">${fotosLista.map((f) => `<img src="${esc(f)}" alt="foto" />`).join('')}</div>`
    : '';

  const informeTexto = (d.informeTecnico || '').replace(/\r\n?/g, '\n').trim();
  const informeHtml =
    d.incluirInforme && informeTexto
      ? `<div class="informe"><div class="informe-tit">INFORME TÉCNICO</div><div class="informe-txt">${esc(informeTexto)}</div></div>`
      : '';

  const notasHtml = d.notas.trim() ? `<div class="notas"><b>Observaciones:</b> ${esc(d.notas)}</div>` : '';

  const selloHtml = d.sello
    ? `<div class="sello-fila"><div class="sello"><b>${esc(E.selloNombre)}</b><span>${esc(E.selloDni)}</span></div></div>`
    : '';

  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Presupuesto ${esc(d.numero)}</title>
<style>
  @page{size:A4;margin:10mm}
  *{margin:0;padding:0;box-sizing:border-box;font-family:Arial,Helvetica,sans-serif;color:#111}
  body{padding:20px;background:#e5e7eb}
  .hoja{max-width:790px;margin:0 auto;background:#fff;border:1px solid #111;font-size:12px}
  .cab{display:grid;grid-template-columns:1fr 120px 1fr;border-bottom:1px solid #111;position:relative}
  .cab .izq{padding:12px 14px;border-right:1px solid #111;line-height:1.45}
  .cab .izq .marca{font-size:22px;font-weight:bold;letter-spacing:1px}
  .cab .izq .rubro{font-size:12px;font-style:italic;margin-bottom:6px}
  .cab .centro{display:flex;flex-direction:column;align-items:center;padding-top:0}
  .cab .letra{width:64px;height:58px;border:1px solid #111;border-top:none;display:flex;align-items:center;justify-content:center;font-size:40px;font-weight:bold;background:#fff}
  .cab .noval{font-size:9px;font-weight:bold;text-align:center;line-height:1.25;margin-top:6px;padding:0 6px}
  .cab .der{padding:12px 14px;border-left:1px solid #111;line-height:1.6}
  .cab .der .tipo{font-size:20px;font-weight:bold;letter-spacing:1px;margin-bottom:4px}
  .bloque{padding:8px 14px;border-bottom:1px solid #111;line-height:1.6}
  .bloque .fila{display:flex;column-gap:28px;flex-wrap:wrap}
  table{width:100%;border-collapse:collapse}
  th{background:#e5e7eb;padding:6px 10px;text-align:left;font-size:11px;border-bottom:1px solid #111}
  th.cent,td.cent{text-align:center}th.der,td.der{text-align:right}
  td{padding:6px 10px;border-bottom:1px solid #d1d5db;font-size:12px;vertical-align:top}
  .total{display:flex;justify-content:flex-end;padding:10px 14px;border-top:1px solid #111;border-bottom:1px solid #111}
  .total div{font-size:16px;font-weight:bold}
  .fotos{display:flex;gap:10px;padding:10px 14px;flex-wrap:wrap;justify-content:center}
  .fotos img{max-width:360px;max-height:220px;border:1px solid #9ca3af;object-fit:contain}
  .fotos-dos img{max-width:calc(50% - 5px)}
  .fotos-grilla{display:grid;grid-template-columns:1fr 1fr;justify-items:center;align-items:center}
  .fotos-grilla img{max-width:100%;max-height:165px}
  .informe{padding:8px 14px 10px;border-bottom:1px solid #111}
  .informe-tit{font-size:12px;font-weight:bold;letter-spacing:1px;margin-bottom:4px}
  .informe-txt{font-size:11.5px;line-height:1.45;white-space:pre-wrap;overflow-wrap:anywhere}
  .notas{padding:8px 14px;font-size:11px;border-top:1px solid #d1d5db}
  .sello-fila{display:flex;justify-content:flex-end;padding:12px 14px 10px}
  .sello{border:1px solid #111;padding:10px 26px;text-align:center;line-height:1.5;min-width:180px}
  .sello b{display:block;font-size:14px}
  .sello span{display:block;font-size:12px}
  .pie{border-top:1px solid #111;padding:7px 14px;font-size:9.5px;text-align:center;color:#374151}
  .print-btn{position:fixed;top:14px;left:20px;background:#f97316;color:#fff;border:none;padding:10px 20px;border-radius:6px;cursor:pointer;font-weight:bold}
  @media print{
    .print-btn{display:none}
    body{padding:0;background:#fff}
    .hoja{max-width:none}
    .cab,.bloque,tr,.fotos,.fotos img,.sello-fila,.total,.notas,.pie{break-inside:avoid}
    .informe{break-inside:avoid}
    .informe-tit{break-after:avoid}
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
      <div class="tipo">PRESUPUESTO</div>
      <div><b>N°:</b> ${esc(d.numero)}</div>
      <div><b>Fecha de emisión:</b> ${fechaAR(d.fecha)}</div>
      <div><b>Validez:</b> ${dias} día${dias === 1 ? '' : 's'} (hasta ${fechaAR(vence)})</div>
    </div>
  </div>
  <div class="bloque">
    <div class="fila">
      <span><b>Cliente:</b> ${esc(d.cliente || 'Consumidor Final')}</span>
      <span><b>Teléfono:</b> ${esc(d.telefono || '-')}</span>
      ${d.dni?.trim() ? `<span><b>DNI:</b> ${esc(d.dni.trim())}</span>` : ''}
      ${d.direccion?.trim() ? `<span><b>Dirección:</b> ${esc(d.direccion.trim())}</span>` : ''}
    </div>
    <div><b>Equipo:</b> ${esc(d.equipo || '-')}</div>
  </div>
  <table>
    <thead><tr><th>Descripción</th><th class="cent">Cant.</th><th class="der">P. Unit.</th><th class="der">Subtotal</th></tr></thead>
    <tbody>${filas}</tbody>
  </table>
  <div class="total"><div>TOTAL: $ ${money(total)}</div></div>
  ${informeHtml}
  ${fotosHtml}
  ${notasHtml}
  ${selloHtml}
  <div class="pie">Documento comercial. No es una factura y no lleva CAE. Los precios pueden variar una vez vencida la validez del presupuesto.</div>
</div>
</body></html>`;
}
