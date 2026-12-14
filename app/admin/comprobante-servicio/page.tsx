'use client';

// ============================================================
// app/admin/comprobante-servicio/page.tsx
// Comprobante de servicio técnico SIN datos de cliente (Consumidor Final).
// NO fiscal, sin ARCA. Se ve e imprime en formato HTML.
// ElectroGamez — Página NUEVA. No modifica nada existente.
// ============================================================

import { useState, useEffect, useRef } from 'react';
import { htmlComprobanteServicio } from '@/lib/comprobanteServicioHtml';

interface Item {
  descripcion: string;
  cantidad: number;
  precioUnitario: number;
}

const FORMAS_PAGO = ['Efectivo', 'Transferencia', 'Mercado Pago', 'Tarjeta de débito', 'Tarjeta de crédito'];

export default function ComprobanteServicioPage() {
  const [items, setItems] = useState<Item[]>([{ descripcion: '', cantidad: 1, precioUnitario: 0 }]);
  const [equipo, setEquipo] = useState('');
  const [formaPago, setFormaPago] = useState('Efectivo');
  const [garantia, setGarantia] = useState('30');
  const [notas, setNotas] = useState('');
  const [sello, setSello] = useState(true);
  const [preview, setPreview] = useState<{ html: string; numero: string } | null>(null);
  const [escala, setEscala] = useState(1);
  const [altoHoja, setAltoHoja] = useState(1100);
  const contRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Escala la hoja para que entre en pantallas chicas
  useEffect(() => {
    if (!preview) return;
    const el = contRef.current;
    if (!el) return;
    const calc = () => setEscala(Math.min(1, el.clientWidth / ANCHO_HOJA));
    calc();
    const ro = new ResizeObserver(calc);
    ro.observe(el);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setPreview(null); };
    window.addEventListener('keydown', onKey);
    return () => { ro.disconnect(); document.body.style.overflow = prevOverflow; window.removeEventListener('keydown', onKey); };
  }, [preview]);

  function medirIframe() {
    const doc = iframeRef.current?.contentDocument;
    if (!doc) return;
    setAltoHoja(Math.max(400, doc.documentElement.scrollHeight));
  }

  function imprimirPreview() {
    const w = iframeRef.current?.contentWindow;
    if (!w) { alert('No se pudo acceder a la vista previa para imprimir. Probá con "Abrir en pestaña".'); return; }
    try { w.focus(); w.print(); }
    catch { alert('El navegador no permitió imprimir desde la vista previa. Probá con "Abrir en pestaña" e imprimí desde ahí.'); }
  }

  function abrirEnPestana() {
    if (!preview) return;
    const url = URL.createObjectURL(new Blob([preview.html], { type: 'text/html' }));
    const w = window.open(url, '_blank');
    if (!w) {
      URL.revokeObjectURL(url);
      alert('El navegador bloqueó la pestaña nueva. Permití las ventanas emergentes para este sitio o usá "Imprimir / Guardar PDF" de la vista previa.');
      return;
    }
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }

  function descargarHtml() {
    if (!preview) return;
    const url = URL.createObjectURL(new Blob([preview.html], { type: 'text/html' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `Comprobante-servicio-${preview.numero}.html`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }

  const total = items.reduce((s, i) => s + (Number(i.cantidad) || 0) * (Number(i.precioUnitario) || 0), 0);
  const formatMoney = (n: number) =>
    new Intl.NumberFormat('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n || 0);

  function actualizarItem(i: number, campo: keyof Item, valor: string) {
    const copia = [...items];
    if (campo === 'descripcion') copia[i].descripcion = valor;
    else copia[i][campo] = Number(valor) as any;
    setItems(copia);
  }
  function agregarItem() { setItems([...items, { descripcion: '', cantidad: 1, precioUnitario: 0 }]); }
  function quitarItem(i: number) { if (items.length > 1) setItems(items.filter((_, idx) => idx !== i)); }

  function nroComprobante(): string {
    const d = new Date();
    return `ST-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}-${String(Date.now()).slice(-4)}`;
  }

  function generar() {
    const itemsValidos = items.filter((i) => i.descripcion.trim() && i.cantidad > 0);
    if (itemsValidos.length === 0) { alert('Cargá al menos un trabajo con descripción.'); return; }
    const numero = nroComprobante();
    const html = htmlComprobanteServicio({
      numero, fecha: new Date(), equipo, items: itemsValidos,
      formaPago, garantiaDias: Number(garantia) || 0, notas, sello,
    });
    setAltoHoja(1100);
    setPreview({ html, numero });
  }

  return (
    <div style={{ minHeight: '100vh', background: '#fff', color: '#1e293b' }}><div style={{ maxWidth: 920, margin: '0 auto', padding: 24, fontFamily: 'system-ui, sans-serif' }}>
      <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 4, color: '#0f172a' }}>🛠️ Comprobante de servicio técnico</h1>
      <p style={{ color: '#475569', marginBottom: 24 }}>
        Sin datos de cliente (sale como <b>Consumidor Final</b>). No es una factura, no lleva CAE y no se guarda en el historial de clientes.
      </p>

      <div style={card}>
        <h3 style={tit}>💻 Equipo y pago</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: 12 }}>
          <div>
            <label style={lbl}>Equipo (opcional)</label>
            <input style={inp} value={equipo} onChange={(e) => setEquipo(e.target.value)} placeholder="Ej: PlayStation 4 / Notebook HP" />
          </div>
          <div>
            <label style={lbl}>Forma de pago</label>
            <select style={inp} value={formaPago} onChange={(e) => setFormaPago(e.target.value)}>
              {FORMAS_PAGO.map((f) => <option key={f} value={f}>{f}</option>)}
              <option value="">(No mostrar)</option>
            </select>
          </div>
          <div>
            <label style={lbl}>Garantía (días)</label>
            <input style={inp} type="number" min="0" value={garantia} onChange={(e) => setGarantia(e.target.value)} />
          </div>
        </div>
      </div>

      <div style={card}>
        <h3 style={tit}>🔧 Trabajos realizados</h3>
        {items.map((item, i) => (
          <div key={i} style={{ display: 'grid', gridTemplateColumns: '3fr 1fr 1.5fr 1.5fr auto', gap: 8, marginBottom: 8, alignItems: 'end' }}>
            <div>{i === 0 && <label style={lbl}>Descripción</label>}
              <input style={inp} value={item.descripcion} onChange={(e) => actualizarItem(i, 'descripcion', e.target.value)} placeholder="Ej: Limpieza y cambio de pasta térmica" /></div>
            <div>{i === 0 && <label style={lbl}>Cant.</label>}
              <input style={inp} type="number" min="1" value={item.cantidad} onChange={(e) => actualizarItem(i, 'cantidad', e.target.value)} /></div>
            <div>{i === 0 && <label style={lbl}>P. Unitario</label>}
              <input style={inp} type="number" min="0" step="0.01" value={item.precioUnitario} onChange={(e) => actualizarItem(i, 'precioUnitario', e.target.value)} /></div>
            <div>{i === 0 && <label style={lbl}>Subtotal</label>}
              <div style={{ ...inp, background: '#f1f5f9', display: 'flex', alignItems: 'center' }}>$ {formatMoney(item.cantidad * item.precioUnitario)}</div></div>
            <button onClick={() => quitarItem(i)} style={btnQuitar} title="Quitar">✕</button>
          </div>
        ))}
        <button onClick={agregarItem} style={btnSecundario}>+ Agregar trabajo</button>
      </div>

      <div style={card}>
        <label style={lbl}>Observaciones (opcional)</label>
        <textarea style={{ ...inp, minHeight: 80, resize: 'vertical', fontFamily: 'inherit' }} value={notas}
          onChange={(e) => setNotas(e.target.value)} placeholder="Ej: Se entrega el equipo funcionando y probado." />
      </div>

      <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, fontWeight: 600, color: '#1e293b', marginBottom: 16, cursor: 'pointer' }}>
        <input type="checkbox" checked={sello} onChange={(e) => setSello(e.target.checked)} style={{ width: 18, height: 18 }} />
        Agregar sello al final (Sergio Fazzini)
      </label>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <div style={{ fontSize: 24, fontWeight: 800, color: '#0f172a' }}>TOTAL: $ {formatMoney(total)}</div>
        <button onClick={generar} style={btnPrincipal}>🛠️ Generar comprobante</button>
      </div>

      <a href="/dashboard" style={{ color: '#0369a1', fontSize: 14 }}>← Volver al panel</a>
    </div>

      {preview && (
        <div role="dialog" aria-modal="true" aria-label={`Vista previa del comprobante ${preview.numero}`}
          style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(15,23,42,.72)', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', background: '#0f172a' }}>
            <div style={{ color: '#fff', fontWeight: 700, fontSize: 15 }}>Vista previa · {preview.numero}</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button onClick={imprimirPreview} style={{ ...btnModal, background: '#0ea5e9', color: '#fff' }}>🖨️ Imprimir / Guardar PDF</button>
              <button onClick={abrirEnPestana} style={{ ...btnModal, background: '#e0f2fe', color: '#0369a1' }}>↗ Abrir en pestaña</button>
              <button onClick={descargarHtml} style={{ ...btnModal, background: '#dcfce7', color: '#15803d' }}>⬇ Descargar HTML</button>
              <button onClick={() => setPreview(null)} style={{ ...btnModal, background: '#334155', color: '#fff' }}>✕ Cerrar</button>
            </div>
          </div>
          <div ref={contRef} style={{ flex: 1, overflow: 'auto', WebkitOverflowScrolling: 'touch', padding: '12px 0' }}>
            <div style={{ width: ANCHO_HOJA * escala, height: altoHoja * escala, margin: '0 auto', overflow: 'hidden' }}>
              <iframe
                ref={iframeRef}
                title={`Comprobante ${preview.numero}`}
                srcDoc={preview.html.replace('</head>', '<style>.print-btn{display:none!important}</style></head>')}
                onLoad={medirIframe}
                scrolling="no"
                style={{ width: ANCHO_HOJA, height: altoHoja, border: 'none', background: '#e5e7eb', transform: `scale(${escala})`, transformOrigin: '0 0', display: 'block' }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Ancho de la hoja (790px + 20px de margen por lado)
const ANCHO_HOJA = 830;
const card: React.CSSProperties = { background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: 20, marginBottom: 16 };
const tit: React.CSSProperties = { fontWeight: 700, marginBottom: 12, color: '#1e293b' };
const btnModal: React.CSSProperties = { border: 'none', padding: '10px 14px', borderRadius: 8, fontSize: 14, fontWeight: 700, cursor: 'pointer' };
const lbl: React.CSSProperties = { display: 'block', fontSize: 12, color: '#334155', marginBottom: 4, fontWeight: 600 };
const inp: React.CSSProperties = { width: '100%', padding: '10px 12px', border: '1px solid #cbd5e1', borderRadius: 8, fontSize: 14, minHeight: 42, color: '#0f172a', background: '#fff' };
const btnPrincipal: React.CSSProperties = { background: '#0ea5e9', color: '#fff', border: 'none', padding: '14px 32px', borderRadius: 10, fontSize: 16, fontWeight: 700, cursor: 'pointer' };
const btnSecundario: React.CSSProperties = { background: '#e0f2fe', color: '#0369a1', border: 'none', padding: '8px 16px', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer' };
const btnQuitar: React.CSSProperties = { background: '#fee2e2', color: '#dc2626', border: 'none', width: 42, height: 42, borderRadius: 8, cursor: 'pointer', fontWeight: 700 };
