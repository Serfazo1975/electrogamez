// ============================================================
// lib/factura-arca-print.ts — ARCHIVO NUEVO
// Impresión de la Factura C en formato legal ARCA (con QR oficial).
// Es una COPIA del formato que usa /admin/facturacion (esa pantalla
// no se tocó), para poder imprimir/reimprimir desde Reparaciones.
// ============================================================

export const EMISOR = {
  razonSocial: 'FAZZINI SERGIO FEDERICO',
  fantasia: 'ELECTROGAMEZ SERVICIO TECNICO RG',
  domicilio: 'Los Pozos 458 - Rio Gallegos, Santa Cruz',
  cuit: '20214293286',
  iibb: '1-28775',
  inicio: '01/04/2017',
  condIva: 'Responsable Monotributo',
  leyenda: 'Somos un Grupo de Tecnicos dedicados a la informatica. Atencion a Empresas y Usuarios.',
};

type ItemImpresion = { descripcion: string; cantidad: number; precioUnitario: number };

const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' } as Record<string, string>)[c]);

export const formatMoney = (n: number) =>
  new Intl.NumberFormat('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n || 0);

// Fecha AFIP 'YYYYMMDD' -> 'DD/MM/YYYY'
export function fFecha(f?: string): string {
  if (!f || f.length !== 8) return '';
  return `${f.slice(6, 8)}/${f.slice(4, 6)}/${f.slice(0, 4)}`;
}

// Genera la cadena del QR oficial de ARCA (JSON en base64)
function qrArca(f: any): string {
  const datos = {
    ver: 1,
    fecha: `${f.fechaCbte.slice(0, 4)}-${f.fechaCbte.slice(4, 6)}-${f.fechaCbte.slice(6, 8)}`,
    cuit: Number(EMISOR.cuit),
    ptoVta: f.ptoVta,
    tipoCmp: f.cbteTipo,
    nroCmp: f.cbteNro,
    importe: f.total,
    moneda: 'PES',
    ctz: 1,
    tipoDocRec: f.docTipo,
    nroDocRec: f.docNro,
    tipoCodAut: 'E',
    codAut: Number(f.cae),
  };
  const b64 = btoa(JSON.stringify(datos));
  return 'https://www.afip.gob.ar/fe/qr/?p=' + b64;
}

// Abre el comprobante en formato legal ARCA, con QR real
// Arma el HTML completo del comprobante. Con qrImg (imagen ya generada) no
// depende del script externo del QR: se usa para armar el PDF de WhatsApp.
function htmlFacturaArca(f: any, qrImg?: string): string {
  const urlQR = qrArca(f);
  const filas = (f.itemsEmitidos || [])
    .map((it: ItemImpresion) =>
      `<tr>
        <td class="c">&nbsp;</td>
        <td>${esc(it.descripcion)}</td>
        <td class="cent">${formatMoney(it.cantidad)}</td>
        <td class="cent">unidades</td>
        <td class="der">${formatMoney(it.precioUnitario)}</td>
        <td class="der">0,00</td>
        <td class="der">0,00</td>
        <td class="der">${formatMoney(it.cantidad * it.precioUnitario)}</td>
      </tr>`
    ).join('');

  const conceptoLabel = f.concepto === 2 ? 'Servicios' : f.concepto === 3 ? 'Productos y Servicios' : 'Productos';
  const bloquePeriodo = (f.concepto === 2 || f.concepto === 3)
    ? `<div class="fila-periodo">
         <span><b>Período Facturado Desde:</b> ${fFecha(f.fechaServDesde)}</span>
         <span><b>Hasta:</b> ${fFecha(f.fechaServHasta)}</span>
         <span><b>Fecha de Vto. para el pago:</b> ${fFecha(f.fechaVtoPago)}</span>
       </div>`
    : '';

  return (`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Factura C ${String(f.ptoVta).padStart(5,'0')}-${String(f.cbteNro).padStart(8,'0')}</title>
  ${qrImg ? '' : '<script src="https://cdn.jsdelivr.net/npm/qrcodejs@1.0.0/qrcode.min.js"><\/script>'}
  <style>
    *{margin:0;padding:0;box-sizing:border-box;font-family:Arial,Helvetica,sans-serif;color:#000}
    html{-webkit-text-size-adjust:100%;text-size-adjust:100%}
    body{padding:24px;background:#eee}
    .hoja{max-width:800px;margin:0 auto 20px;background:#fff;border:1px solid #000}
    .tit{text-align:center;font-size:15px;font-weight:bold;padding:4px;border-bottom:1px solid #000}
    .cab{display:grid;grid-template-columns:1fr 62px 1fr;border-bottom:1px solid #000}
    .cab-izq{padding:10px 12px}
    .fant{text-align:center;font-size:13px;font-weight:bold;margin-bottom:10px}
    .cab-izq p,.cab-der p{font-size:10.5px;margin-bottom:5px}
    .cab-c{border-left:1px solid #000;border-right:1px solid #000;text-align:center;padding-top:8px}
    .cab-c .letra{font-size:34px;font-weight:bold;line-height:1}
    .cab-c .cod{font-size:9px;font-weight:bold}
    .cab-der{padding:10px 12px}
    .cab-der .factura{font-size:20px;font-weight:bold;margin-bottom:8px}
    .fila-periodo{display:flex;justify-content:space-between;padding:5px 12px;border-bottom:1px solid #000;font-size:10.5px}
    .cliente{padding:6px 12px;border-bottom:1px solid #000;font-size:10.5px}
    .cliente p{margin-bottom:3px;font-size:10.5px}
    table{width:100%;border-collapse:collapse}
    th{padding:4px 6px;font-size:10px;border-right:1px solid #000;border-bottom:1px solid #000;text-align:left}
    th.cent,td.cent{text-align:center}th.der,td.der{text-align:right}
    td{padding:6px;font-size:10.5px;border-right:1px solid #ddd}
    td.c{width:40px}
    .tot-wrap{border-top:1px solid #000;padding:10px 12px;display:flex;justify-content:flex-end}
    .tot{border:1px solid #000;padding:8px 14px;min-width:260px}
    .tot .r{display:flex;justify-content:space-between;font-size:11px;margin-bottom:4px;font-weight:bold}
    .tot .r.big{font-size:13px}
    .leyenda{border-top:1px solid #000;text-align:center;padding:8px;font-size:10.5px;font-style:italic}
    .pie{display:grid;grid-template-columns:100px 1fr auto;align-items:center;padding:10px 12px;gap:12px;border-top:1px solid #000}
    .pie .qr{width:90px;height:90px}
    .pie .arca{font-size:15px;font-weight:bold;letter-spacing:1px}
    .pie .arca-sub{font-size:7px;color:#444}
    .pie .aut{font-size:11px;font-weight:bold;font-style:italic;margin-top:6px}
    .pie .disc{font-size:7.5px;font-weight:bold;font-style:italic;color:#333;margin-top:2px}
    .pie .cae{text-align:right}
    .pie .cae p{font-size:11px}
    .print-btn{position:fixed;top:14px;left:20px;background:#333;color:#fff;border:none;padding:10px 20px;border-radius:6px;cursor:pointer;font-weight:bold}
    @page{size:A4 portrait;margin:10mm}@media print{.print-btn{display:none}html,body{height:auto}body{padding:0;background:#fff}.hoja{border:1px solid #000;margin:0;max-width:none;width:190mm;break-inside:avoid;page-break-inside:avoid}}
  </style></head><body>
  <button class="print-btn" onclick="window.print()">Imprimir / Guardar PDF</button>
  <div class="hoja">
    <div class="tit">${f.copia ? 'DUPLICADO' : 'ORIGINAL'}</div>
    <div class="cab">
      <div class="cab-izq">
        <div class="fant">${EMISOR.fantasia}</div>
        <p><b>Razón Social:</b> ${EMISOR.razonSocial}</p>
        <p><b>Domicilio Comercial:</b> ${EMISOR.domicilio}</p>
        <p><b>Condición frente al IVA:</b> ${EMISOR.condIva}</p>
      </div>
      <div class="cab-c">
        <div class="letra">C</div>
        <div class="cod">COD. 011</div>
      </div>
      <div class="cab-der">
        <div class="factura">FACTURA</div>
        <p><b>Punto de Venta: ${String(f.ptoVta).padStart(5,'0')}</b> &nbsp; <b>Comp. Nro: ${String(f.cbteNro).padStart(8,'0')}</b></p>
        <p><b>Fecha de Emisión:</b> ${fFecha(f.fechaCbte)}</p>
        <p><b>CUIT:</b> ${EMISOR.cuit}</p>
        <p><b>Ingresos Brutos:</b> ${EMISOR.iibb}</p>
        <p><b>Fecha de Inicio de Actividades:</b> ${EMISOR.inicio}</p>
      </div>
    </div>
    ${bloquePeriodo}
    <div class="cliente">
      <p><b>CUIT:</b> ${f.docTipo === 99 ? '0' : f.docNro} &nbsp;&nbsp; <b>Apellido y Nombre / Razón Social:</b> ${esc(f.clienteNombre)}</p>
      <p><b>Condición de IVA:</b> ${esc(f.condIvaCliente || 'Consumidor Final')} &nbsp;&nbsp; <b>Domicilio:</b> ${esc(f.direccionCliente || '—')}</p>
      <p><b>Condición de venta:</b> Contado</p>
    </div>
    <table>
      <thead><tr>
        <th>Código</th><th>Producto / Servicio</th><th class="cent">Cantidad</th>
        <th class="cent">U. Medida</th><th class="der">Precio Unit.</th>
        <th class="der">% Bonif</th><th class="der">Imp. Bonif.</th><th class="der">Subtotal</th>
      </tr></thead>
      <tbody>${filas}</tbody>
    </table>
    <div class="tot-wrap">
      <div class="tot">
        <div class="r"><span>Subtotal: $</span><span>${formatMoney(f.total)}</span></div>
        <div class="r"><span>Importe Otros Tributos: $</span><span>0,00</span></div>
        <div class="r big"><span>Importe Total: $</span><span>${formatMoney(f.total)}</span></div>
      </div>
    </div>
    <div class="leyenda">"${EMISOR.leyenda}"</div>
    <div class="pie">
      <div class="qr" id="qrbox">${qrImg ? `<img src="${qrImg}" width="90" height="90" alt="QR ARCA">` : ''}</div>
      <div>
        <div class="arca">ARCA</div>
        <div class="arca-sub">AGENCIA DE RECAUDACIÓN Y CONTROL ADUANERO</div>
        <div class="aut">Comprobante Autorizado</div>
        <div class="disc">Esta Agencia no se responsabiliza por los datos ingresados en el detalle de la operación</div>
      </div>
      <div class="cae">
        <p>Pág. 1/1</p>
        <p style="margin-top:8px"><b>CAE N°:</b> ${f.cae}</p>
        <p><b>Fecha de Vto. de CAE:</b> ${fFecha(f.caeVto)}</p>
      </div>
    </div>
  </div>
  ${qrImg ? '' : `<script>
    new QRCode(document.getElementById("qrbox"), { text: ${JSON.stringify(urlQR)}, width: 90, height: 90, correctLevel: QRCode.CorrectLevel.M });
  <\/script>`}
  </body></html>`);
}

export function imprimirFacturaArca(f: any) {
  const w = window.open('', '_blank', 'width=850,height=1000');
  if (!w) return;
  w.document.write(htmlFacturaArca(f));
  w.document.close();
}

export const nombreArchivoFactura = (f: any) =>
  `FacturaC-${String(f.ptoVta).padStart(5, '0')}-${String(f.cbteNro).padStart(8, '0')}.pdf`;

// NUEVO: la misma factura (formato ARCA + QR) convertida a PDF, para mandarla por WhatsApp.
// Se dibuja en un marco oculto para no mezclar sus estilos con los del panel.
export async function pdfFacturaArca(f: any) {
  const [{ default: html2canvas }, { default: jsPDF }, QR] = await Promise.all([
    import('html2canvas'), import('jspdf'), import('qrcode'),
  ]);
  const qrImg = await QR.toDataURL(qrArca(f), { width: 180, margin: 0, errorCorrectionLevel: 'M' });
  const frame = document.createElement('iframe');
  frame.style.cssText = 'position:fixed;left:-10000px;top:0;width:850px;height:1200px;border:0;';
  document.body.appendChild(frame);
  try {
    const d = frame.contentDocument!;
    d.open(); d.write(htmlFacturaArca(f, qrImg)); d.close();
    const img = d.querySelector('#qrbox img') as HTMLImageElement | null;
    if (img && !img.complete) await new Promise(r => { img.onload = r; img.onerror = r; });
    const hoja = d.querySelector('.hoja') as HTMLElement;
    const canvas = await html2canvas(hoja, { scale: 2, backgroundColor: '#ffffff', logging: false });
    const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
    const margin = 10;
    const w = pdf.internal.pageSize.getWidth() - margin * 2;
    const h = (canvas.height * w) / canvas.width;
    pdf.addImage(canvas.toDataURL('image/jpeg', 0.95), 'JPEG', margin, margin, w, Math.min(h, pdf.internal.pageSize.getHeight() - margin * 2));
    return pdf;
  } finally {
    frame.remove();
  }
}

// Teléfono para wa.me (Argentina): 2966123456 → 5492966123456
export function telWhatsapp(tel?: string) {
  let d = String(tel || '').replace(/\D/g, '');
  if (!d) return '';
  if (d.startsWith('00')) d = d.slice(2);
  if (d.startsWith('54')) return d;
  if (d.startsWith('0')) d = d.slice(1);
  return d.length === 10 ? '549' + d : d;
}

export function textoWhatsappFactura(f: any) {
  const nro = `${String(f.ptoVta).padStart(5, '0')}-${String(f.cbteNro).padStart(8, '0')}`;
  return [
    `*${EMISOR.fantasia}*`,
    `Hola ${f.clienteNombre || ''}, te enviamos tu *Factura C N° ${nro}*.`,
    `Fecha: ${fFecha(f.fechaCbte)}`,
    `*Total: $ ${formatMoney(f.total)}*`,
    `CAE: ${f.cae} (vto. ${fFecha(f.caeVto)})`,
    '',
    `Verificala en ARCA: ${qrArca(f)}`,
    '',
    '¡Gracias por tu confianza!',
  ].join('\n');
}
