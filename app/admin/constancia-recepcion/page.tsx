'use client';

// ============================================================
// app/admin/constancia-recepcion/page.tsx
// Constancia de recepción de equipo SIN datos de cliente y SIN precio.
// Se ve e imprime en formato HTML.
// ElectroGamez — Página NUEVA. No modifica nada existente.
// ============================================================

import { useState, useEffect, useRef } from 'react';
import { htmlConstanciaRecepcion } from '@/lib/constanciaRecepcionHtml';

export default function ConstanciaRecepcionPage() {
  const [equipo, setEquipo] = useState('');
  const [serie, setSerie] = useState('');
  const [accesorios, setAccesorios] = useState('');
  const [estado, setEstado] = useState('');
  const [falla, setFalla] = useState('');
  const [duplicado, setDuplicado] = useState(true);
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
    a.download = `Constancia-recepcion-${preview.numero}.html`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }

  function nroConstancia(): string {
    const d = new Date();
    return `R-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}-${String(Date.now()).slice(-4)}`;
  }

  function generar() {
    if (!equipo.trim()) { alert('Indicá al menos el equipo que se recibe.'); return; }
    const numero = nroConstancia();
    const html = htmlConstanciaRecepcion({ numero, fecha: new Date(), equipo, serie, accesorios, estado, falla, duplicado });
    setAltoHoja(1100);
    setPreview({ html, numero });
  }

  return (
    <div style={{ minHeight: '100vh', background: '#fff', color: '#1e293b' }}><div style={{ maxWidth: 920, margin: '0 auto', padding: 24, fontFamily: 'system-ui, sans-serif' }}>
      <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 4, color: '#0f172a' }}>📥 Constancia de recepción de equipo</h1>
      <p style={{ color: '#475569', marginBottom: 24 }}>
        Constancia para el cliente de que dejó el equipo en reparación. <b>Sin datos del cliente y sin precio.</b> No se guarda en el sistema.
      </p>

      <div style={card}>
        <h3 style={tit}>💻 Equipo recibido</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12 }}>
          <div>
            <label style={lbl}>Equipo (tipo / marca / modelo)</label>
            <input style={inp} value={equipo} onChange={(e) => setEquipo(e.target.value)} placeholder="Ej: PlayStation 5 Slim / Notebook Lenovo IdeaPad 3" />
          </div>
          <div>
            <label style={lbl}>N° de serie (opcional)</label>
            <input style={inp} value={serie} onChange={(e) => setSerie(e.target.value)} placeholder="Opcional" />
          </div>
        </div>
        <div style={{ marginTop: 12 }}>
          <label style={lbl}>Accesorios que deja (opcional)</label>
          <input style={inp} value={accesorios} onChange={(e) => setAccesorios(e.target.value)} placeholder="Ej: Cargador, joystick, funda" />
        </div>
        <div style={{ marginTop: 12 }}>
          <label style={lbl}>Estado visual (opcional)</label>
          <input style={inp} value={estado} onChange={(e) => setEstado(e.target.value)} placeholder="Ej: Rayones en la tapa, falta un tornillo" />
        </div>
        <div style={{ marginTop: 12 }}>
          <label style={lbl}>Falla reportada (opcional)</label>
          <textarea style={{ ...inp, minHeight: 80, resize: 'vertical', fontFamily: 'inherit' }} value={falla}
            onChange={(e) => setFalla(e.target.value)} placeholder="Ej: No enciende / No da imagen" />
        </div>
      </div>

      <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, fontWeight: 600, color: '#1e293b', marginBottom: 16, cursor: 'pointer' }}>
        <input type="checkbox" checked={duplicado} onChange={(e) => setDuplicado(e.target.checked)} style={{ width: 18, height: 18 }} />
        Imprimir con duplicado para el taller (original + copia en la misma hoja)
      </label>

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 24 }}>
        <button onClick={generar} style={btnPrincipal}>📥 Generar constancia</button>
      </div>

      <a href="/dashboard" style={{ color: '#0369a1', fontSize: 14 }}>← Volver al panel</a>
    </div>

      {preview && (
        <div role="dialog" aria-modal="true" aria-label={`Vista previa de la constancia ${preview.numero}`}
          style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(15,23,42,.72)', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', background: '#0f172a' }}>
            <div style={{ color: '#fff', fontWeight: 700, fontSize: 15 }}>Vista previa · {preview.numero}</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button onClick={imprimirPreview} style={{ ...btnModal, background: '#16a34a', color: '#fff' }}>🖨️ Imprimir / Guardar PDF</button>
              <button onClick={abrirEnPestana} style={{ ...btnModal, background: '#e0f2fe', color: '#0369a1' }}>↗ Abrir en pestaña</button>
              <button onClick={descargarHtml} style={{ ...btnModal, background: '#dcfce7', color: '#15803d' }}>⬇ Descargar HTML</button>
              <button onClick={() => setPreview(null)} style={{ ...btnModal, background: '#334155', color: '#fff' }}>✕ Cerrar</button>
            </div>
          </div>
          <div ref={contRef} style={{ flex: 1, overflow: 'auto', WebkitOverflowScrolling: 'touch', padding: '12px 0' }}>
            <div style={{ width: ANCHO_HOJA * escala, height: altoHoja * escala, margin: '0 auto', overflow: 'hidden' }}>
              <iframe
                ref={iframeRef}
                title={`Constancia ${preview.numero}`}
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
const btnPrincipal: React.CSSProperties = { background: '#16a34a', color: '#fff', border: 'none', padding: '14px 32px', borderRadius: 10, fontSize: 16, fontWeight: 700, cursor: 'pointer' };
