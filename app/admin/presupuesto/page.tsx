'use client';

// ============================================================
// app/admin/presupuesto/page.tsx
// Presupuesto rápido (NO fiscal, sin ARCA) con ítems libres + hasta 4 fotos JPG
// ElectroGamez — Página NUEVA. No modifica nada existente.
// ============================================================

import { useState, useEffect, useRef } from 'react';
import { htmlPresupuesto, MAX_FOTOS_PRESUPUESTO } from '@/lib/presupuestoHtml';

interface Item {
  descripcion: string;
  cantidad: number;
  precioUnitario: number;
}

export default function PresupuestoPage() {
  const [items, setItems] = useState<Item[]>([{ descripcion: '', cantidad: 1, precioUnitario: 0 }]);
  const [cliente, setCliente] = useState('');
  const [telefono, setTelefono] = useState('');
  const [validez, setValidez] = useState('7');
  const [notas, setNotas] = useState('Presupuesto válido por 7 días. No incluye repuestos no detallados.');
  const [fotos, setFotos] = useState<string[]>([]);
  const [equipo, setEquipo] = useState('');
  // Datos opcionales del cliente: solo se imprimen si tienen valor
  const [dniCliente, setDniCliente] = useState('');
  const [direccionCliente, setDireccionCliente] = useState('');
  // Sello "Sergio Fazzini / DNI" al final del presupuesto (tildado por defecto)
  const [sello, setSello] = useState(true);
  // Informe técnico opcional (destildado por defecto)
  const [incluirInforme, setIncluirInforme] = useState(false);
  const [informeTecnico, setInformeTecnico] = useState('');
  // NUEVO: datos opcionales para vincular el presupuesto al cliente
  const [clienteId, setClienteId] = useState('');
  const [cuitCliente, setCuitCliente] = useState('');
  const [guardado, setGuardado] = useState('');
  // NUEVO: edición de un presupuesto ya generado (/admin/presupuesto?editar=P-...)
  const [editando, setEditando] = useState<string | null>(null);
  const [fechaOriginal, setFechaOriginal] = useState<Date | null>(null);
  const [extraOriginal, setExtraOriginal] = useState<Record<string, any>>({});
  const [cargandoEdicion, setCargandoEdicion] = useState('');
  const [reparacion, setReparacion] = useState(''); // NUEVO: código EG-… si se presupuesta una reparación
  // Vista previa dentro de la misma página (no depende de ventanas emergentes)
  const [preview, setPreview] = useState<{ html: string; numero: string } | null>(null);
  const [escala, setEscala] = useState(1);
  const [altoHoja, setAltoHoja] = useState(1100);
  const contRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Escala la hoja (≈830px de ancho) para que entre en pantallas chicas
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
    const medir = () => setAltoHoja(Math.max(400, doc.documentElement.scrollHeight));
    medir();
    // Las fotos pueden terminar de cargar después: volver a medir
    Array.from(doc.images).forEach((img) => { if (!img.complete) img.addEventListener('load', medir); });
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
      alert('El navegador bloqueó la pestaña nueva del presupuesto. Permití las ventanas emergentes para este sitio (ícono en la barra de direcciones) o usá el botón "Imprimir / Guardar PDF" de la vista previa.');
      return;
    }
    // Liberar la URL cuando la pestaña ya la cargó
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }

  // NUEVO: si se abre desde el historial (/admin/presupuesto?id=..&cliente=..&tel=..&cuit=..) se completa solo
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.get('cliente')) setCliente(q.get('cliente') || '');
    if (q.get('tel')) setTelefono(q.get('tel') || '');
    if (q.get('id')) setClienteId(q.get('id') || '');
    if (q.get('cuit')) setCuitCliente(q.get('cuit') || '');
    if (q.get('dni')) setDniCliente(q.get('dni') || '');
    if (q.get('dir')) setDireccionCliente(q.get('dir') || '');

    // NUEVO: presupuestar una reparación desde la ficha (/admin/presupuesto?id=..&reparacion=EG-..)
    const rep = q.get('reparacion');
    const idCli = q.get('id');
    if (rep && idCli) {
      setCargandoEdicion(`Cargando reparación ${rep}…`);
      fetch('/api/historial?clientId=' + encodeURIComponent(idCli), { credentials: 'include', cache: 'no-store' })
        .then(async (r) => {
          if (r.status === 401) throw new Error('Tenés que iniciar sesión como administrador.');
          if (!r.ok) throw new Error('HTTP ' + r.status);
          return r.json();
        })
        .then((d) => {
          const c = d.cliente;
          const x = (d.reparaciones || []).find((y: any) => y.code === rep);
          if (!x) throw new Error('No se encontró la reparación ' + rep);
          setCliente(c.name || '');
          setTelefono(c.phone || '');
          setCuitCliente(c.cuit || '');
          setDireccionCliente(c.address || '');
          setEquipo(x.device || '');
          setItems([{
            descripcion: `Reparación ${x.device} — ${x.issue}`, cantidad: 1,
            precioUnitario: parseInt(String(x.cost || '').replace(/\D/g, '')) || 0,
          }]);
          setExtraOriginal({ reparacion: rep }); // queda vinculado a la reparación en el historial
          setReparacion(rep);
          setCargandoEdicion('');
        })
        .catch((e) => setCargandoEdicion('⚠️ ' + (e?.message || 'No se pudo cargar la reparación')));
    }

    // NUEVO: abrir un presupuesto ya generado para agregarle texto o fotos
    const nro = q.get('editar');
    if (nro) {
      setCargandoEdicion(`Cargando presupuesto ${nro}…`);
      fetch('/api/historial?presupuesto=' + encodeURIComponent(nro), { credentials: 'include' })
        .then(async (r) => {
          if (r.status === 401) throw new Error('Tenés que iniciar sesión como administrador.');
          if (!r.ok) throw new Error(r.status === 404 ? 'No se encontró el presupuesto ' + nro : 'HTTP ' + r.status);
          return r.json();
        })
        .then((d) => {
          const x = d.extra || {};
          setEditando(d.numero);
          setFechaOriginal(d.creado ? new Date(d.creado) : null);
          setExtraOriginal(x);
          setCliente(d.nombre === 'Consumidor Final' ? '' : d.nombre || '');
          setTelefono(d.telefono || '');
          setCuitCliente(d.cuit || '');
          if (d.clienteId) setClienteId(d.clienteId);
          const its = (d.items || []).map((i: any) => ({
            descripcion: String(i.descripcion ?? i.desc ?? ''),
            cantidad: Number(i.cantidad ?? i.qty ?? 1) || 1,
            precioUnitario: Number(i.precioUnitario ?? i.price ?? 0) || 0,
          }));
          if (its.length) setItems(its);
          if (d.notas) setNotas(d.notas);
          if (x.validez) setValidez(String(x.validez));
          if (x.equipo) setEquipo(x.equipo);
          if (typeof x.sello === 'boolean') setSello(x.sello);
          if (x.dni) setDniCliente(x.dni);
          if (x.direccion) setDireccionCliente(x.direccion);
          if (x.informeTecnico) { setIncluirInforme(true); setInformeTecnico(x.informeTecnico); }
          if (Array.isArray(x.imagenes)) setFotos(x.imagenes.slice(0, MAX_FOTOS));
          setCargandoEdicion('');
          if (Number(x.fotos) > 0 && !(Array.isArray(x.imagenes) && x.imagenes.length))
            setGuardado(`ℹ️ Este presupuesto se generó con ${x.fotos} foto(s) antes de que se guardaran en el historial: volvé a subirlas si las querés en el documento.`);
        })
        .catch((e) => setCargandoEdicion('⚠️ ' + (e?.message || 'No se pudo cargar el presupuesto')));
    }
  }, []);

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

  // Carga de fotos: máximo MAX_FOTOS (4), solo JPG, se guardan como base64 en memoria
  function cargarFoto(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    const jpgs = files.filter((f) => /^image\//.test(f.type));
    if (jpgs.length < files.length) alert('Solo se permiten imágenes (JPG, PNG, WEBP).');
    const lugar = MAX_FOTOS - fotos.length;
    if (lugar <= 0) { alert(`Máximo ${MAX_FOTOS} fotos.`); return; }
    if (jpgs.length > lugar) alert(`Máximo ${MAX_FOTOS} fotos: se agregan solo ${lugar}.`);
    jpgs.slice(0, lugar).forEach((file) => {
      const reader = new FileReader();
      reader.onload = async () => {
        let url = reader.result as string;
        // NUEVO: imágenes que no son JPG (PNG, capturas, WEBP) se convierten a JPG
        if (!/image\/(jpeg|jpg)/.test(file.type)) url = await achicarImagen(url, 2400, 0.9);
        setFotos((prev) => (prev.length >= MAX_FOTOS ? prev : [...prev, url]));
      };
      reader.readAsDataURL(file);
    });
  }
  function quitarFoto(i: number) { setFotos(fotos.filter((_, idx) => idx !== i)); }

  function nroPresupuesto(): string {
    const d = new Date();
    return `P-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}-${String(Date.now()).slice(-4)}`;
  }

  function imprimir() {
    const itemsValidos = items.filter((i) => i.descripcion.trim() && i.cantidad > 0 && i.precioUnitario > 0);
    if (itemsValidos.length === 0) { alert('Cargá al menos un ítem con descripción, cantidad y precio.'); return; }

    // NUEVO: si se está editando, se conserva el mismo número y la fecha original
    const numero = editando || nroPresupuesto();
    const fecha = editando && fechaOriginal ? fechaOriginal : new Date();
    const informeIncluido = incluirInforme && informeTecnico.trim() !== '';

    // NUEVO: resguardar el presupuesto en el historial del cliente (no bloquea la impresión).
    // Ahora también se guardan las fotos (achicadas) para poder editarlo después.
    const fotosActuales = fotos;
    (async () => {
      const imagenes = await Promise.all(fotosActuales.map((f) => achicarImagen(f, 1280, 0.72).catch(() => f)));
      const datos = {
        tipo: 'presupuesto', numero, clienteId: clienteId || undefined,
        nombre: cliente || 'Consumidor Final', telefono, cuit: cuitCliente,
        total: itemsValidos.reduce((s, i) => s + i.cantidad * i.precioUnitario, 0),
        items: itemsValidos, notas, extra: {
          ...extraOriginal,
          origen: extraOriginal.origen || 'presupuesto', validez, equipo, sello, fotos: fotos.length,
          dni: dniCliente.trim(), direccion: direccionCliente.trim(),
          incluirInforme: informeIncluido, informeTecnico: informeIncluido ? informeTecnico.trim() : '',
          imagenes,
          ...(editando ? { editado: new Date().toLocaleString('es-AR') } : {}),
        },
      };
      let body = JSON.stringify(datos);
      let sinFotos = false;
      if (body.length > 4_000_000) { // límite del servidor: se guarda sin fotos antes que no guardar
        sinFotos = true;
        body = JSON.stringify({ ...datos, extra: { ...datos.extra, imagenes: [] } });
      }
      const r = await fetch('/api/historial', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body,
      });
      if (!r.ok) throw new Error();
      setGuardado(`✅ ${numero} ${editando ? 'actualizado' : 'guardado'} en el historial del cliente${sinFotos ? ' (sin fotos: eran muy pesadas)' : ''}`);
    })().catch(() => setGuardado('⚠️ Se generó pero no se pudo guardar en el historial'));

    const html = htmlPresupuesto({
      numero, fecha, validezDias: Number(validez) || 7,
      cliente, telefono, dni: dniCliente, direccion: direccionCliente,
      equipo, items: itemsValidos, notas, fotos, sello,
      incluirInforme: informeIncluido, informeTecnico,
    });
    setAltoHoja(1100);
    setPreview({ html, numero });
  }

  return (
    <div style={{ minHeight: '100vh', background: '#fff', color: '#1e293b' }}><div style={{ maxWidth: 920, margin: '0 auto', padding: 24, fontFamily: 'system-ui, sans-serif' }}>
      <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 4, color: '#0f172a' }}>{editando ? `✏️ Editar presupuesto ${editando}` : '📄 Presupuesto rápido'}</h1>
      {reparacion && <p style={{ fontSize: 14, color: '#0369a1', margin: '0 0 12px' }}>🔧 Reparación <b>{reparacion}</b></p>}
      {cargandoEdicion && (
        <div style={{ background: '#fff7ed', border: '1px solid #fdba74', color: '#9a3412', borderRadius: 10, padding: '10px 14px', marginBottom: 12, fontSize: 14 }}>{cargandoEdicion}</div>
      )}
      {editando && (
        <div style={{ background: '#eff6ff', border: '1px solid #93c5fd', color: '#1e3a8a', borderRadius: 10, padding: '10px 14px', marginBottom: 12, fontSize: 14 }}>
          Estás editando un presupuesto ya generado. Se conserva el mismo número y la fecha de emisión
          {fechaOriginal ? ` (${fechaOriginal.toLocaleDateString('es-AR')})` : ''}. Al guardar se reemplaza en el historial del cliente.{' '}
          <a href="/admin/presupuesto" style={{ color: '#0369a1', fontWeight: 600 }}>Hacer uno nuevo</a>
        </div>
      )}
      <p style={{ color: '#475569', marginBottom: 24 }}>
        Documento comercial (no es una factura, no lleva CAE). Podés adjuntar hasta 4 fotos JPG.
      </p>

      <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: 20, marginBottom: 16 }}>
        <h3 style={{ fontWeight: 700, marginBottom: 12, color: '#1e293b' }}>👤 Cliente</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
          <div>
            <label style={lbl}>Nombre</label>
            <input style={inp} value={cliente} onChange={(e) => setCliente(e.target.value)} placeholder="Consumidor Final" />
          </div>
          <div>
            <label style={lbl}>Teléfono</label>
            <input style={inp} value={telefono} onChange={(e) => setTelefono(e.target.value)} placeholder="Opcional" />
          </div>
          <div>
            <label style={lbl}>Validez (días)</label>
            <input style={inp} type="number" min="1" value={validez}
              onChange={(e) => { setValidez(e.target.value); setNotas(`Presupuesto válido por ${e.target.value} días. No incluye repuestos no detallados.`); }} />
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 12, marginTop: 12 }}>
          <div>
            <label style={lbl}>DNI del cliente</label>
            <input style={inp} value={dniCliente} onChange={(e) => setDniCliente(e.target.value)} placeholder="Opcional" />
          </div>
          <div>
            <label style={lbl}>Dirección del cliente</label>
            <input style={inp} value={direccionCliente} onChange={(e) => setDireccionCliente(e.target.value)} placeholder="Opcional" />
          </div>
        </div>
        <div style={{ marginTop: 12 }}>
          <label style={lbl}>Equipo</label>
          <input style={inp} value={equipo} onChange={(e) => setEquipo(e.target.value)} placeholder="Ej: PlayStation 5 Slim / Notebook Lenovo IdeaPad 3" />
        </div>
      </div>

      <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: 20, marginBottom: 16 }}>
        <h3 style={{ fontWeight: 700, marginBottom: 12, color: '#1e293b' }}>📦 Detalle</h3>
        {items.map((item, i) => (
          <div key={i} style={{ display: 'grid', gridTemplateColumns: '3fr 1fr 1.5fr 1.5fr auto', gap: 8, marginBottom: 8, alignItems: 'end' }}>
            <div>{i === 0 && <label style={lbl}>Descripción</label>}
              <input style={inp} value={item.descripcion} onChange={(e) => actualizarItem(i, 'descripcion', e.target.value)} placeholder="Ej: Cambio de pantalla / Diagnóstico" /></div>
            <div>{i === 0 && <label style={lbl}>Cant.</label>}
              <input style={inp} type="number" min="1" value={item.cantidad} onChange={(e) => actualizarItem(i, 'cantidad', e.target.value)} /></div>
            <div>{i === 0 && <label style={lbl}>P. Unitario</label>}
              <input style={inp} type="number" min="0" step="0.01" value={item.precioUnitario} onChange={(e) => actualizarItem(i, 'precioUnitario', e.target.value)} /></div>
            <div>{i === 0 && <label style={lbl}>Subtotal</label>}
              <div style={{ ...inp, background: '#f1f5f9', display: 'flex', alignItems: 'center' }}>$ {formatMoney(item.cantidad * item.precioUnitario)}</div></div>
            <button onClick={() => quitarItem(i)} style={btnQuitar} title="Quitar">✕</button>
          </div>
        ))}
        <button onClick={agregarItem} style={btnSecundario}>+ Agregar ítem</button>
      </div>

      <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: 20, marginBottom: 16 }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, fontWeight: 700, color: '#1e293b', cursor: 'pointer' }}>
          <input type="checkbox" checked={incluirInforme} onChange={(e) => setIncluirInforme(e.target.checked)} style={{ width: 18, height: 18 }} />
          🛠️ Agregar informe técnico
        </label>
        {incluirInforme && (
          <div style={{ marginTop: 12 }}>
            <label style={lbl}>Informe técnico / diagnóstico</label>
            <textarea style={{ ...inp, minHeight: 140, resize: 'vertical', fontFamily: 'inherit', lineHeight: 1.45 }}
              value={informeTecnico} onChange={(e) => setInformeTecnico(e.target.value)}
              placeholder="Ej: Se realizó diagnóstico del equipo. Se detecta falla en el puerto HDMI..." />
            <p style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>Se imprime después del TOTAL y antes de las fotos. Si queda vacío, no aparece.</p>
          </div>
        )}
      </div>

      <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: 20, marginBottom: 16 }}>
        <h3 style={{ fontWeight: 700, marginBottom: 12, color: '#1e293b' }}>📷 Fotos (máx. {MAX_FOTOS}, JPG o PNG) — {fotos.length}/{MAX_FOTOS}</h3>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          {fotos.map((f, i) => (
            <div key={i} style={{ position: 'relative' }}>
              <img src={f} alt={'foto ' + (i + 1)} style={{ width: 120, height: 90, objectFit: 'cover', borderRadius: 8, border: '1px solid #cbd5e1' }} />
              <button onClick={() => quitarFoto(i)} style={{ position: 'absolute', top: -8, right: -8, background: '#dc2626', color: '#fff', border: 'none', width: 24, height: 24, borderRadius: '50%', cursor: 'pointer', fontWeight: 700 }}>✕</button>
            </div>
          ))}
          {fotos.length < MAX_FOTOS && (
            <label style={{ ...btnSecundario, display: 'inline-flex', alignItems: 'center', cursor: 'pointer' }}>
              + Subir foto
              <input type="file" accept="image/*" multiple onChange={cargarFoto} style={{ display: 'none' }} />
            </label>
          )}
        </div>
      </div>

      <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, fontWeight: 600, color: '#1e293b', marginBottom: 16, cursor: 'pointer' }}>
        <input type="checkbox" checked={sello} onChange={(e) => setSello(e.target.checked)} style={{ width: 18, height: 18 }} />
        Agregar sello al final (Sergio Fazzini)
      </label>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div style={{ fontSize: 24, fontWeight: 800, color: '#0f172a' }}>TOTAL: $ {formatMoney(total)}</div>
        <button onClick={imprimir} style={btnPrincipal} disabled={!!cargandoEdicion && !cargandoEdicion.startsWith('⚠️')}>{editando ? '💾 Guardar cambios y ver' : '📄 Generar presupuesto'}</button>
      </div>
      {guardado && <p style={{ fontSize: 13, margin: '0 0 12px', color: guardado.startsWith('✅') ? '#15803d' : '#b45309' }}>{guardado}</p>}

      <a href="/dashboard" style={{ color: '#0369a1', fontSize: 14 }}>← Volver al panel</a>
      {!editando && clienteId && (
        <a href={'/clientes.html?id=' + encodeURIComponent(clienteId)} style={{ color: '#0369a1', fontSize: 14, marginLeft: 16 }}>← Volver a la ficha del cliente</a>
      )}
      {editando && clienteId && (
        <a href="/clientes.html" style={{ color: '#0369a1', fontSize: 14, marginLeft: 16 }}>← Volver a clientes</a>
      )}
    </div>

      {preview && (
        <div role="dialog" aria-modal="true" aria-label={`Vista previa del presupuesto ${preview.numero}`}
          style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(15,23,42,.72)', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', background: '#0f172a' }}>
            <div style={{ color: '#fff', fontWeight: 700, fontSize: 15 }}>Vista previa · {preview.numero}</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button onClick={imprimirPreview} style={{ ...btnModal, background: '#f97316', color: '#fff' }}>🖨️ Imprimir / Guardar PDF</button>
              <button onClick={abrirEnPestana} style={{ ...btnModal, background: '#e0f2fe', color: '#0369a1' }}>↗ Abrir en pestaña</button>
              <button onClick={() => setPreview(null)} style={{ ...btnModal, background: '#334155', color: '#fff' }}>✕ Cerrar</button>
            </div>
          </div>
          <div ref={contRef} style={{ flex: 1, overflow: 'auto', WebkitOverflowScrolling: 'touch', padding: '12px 0' }}>
            <div style={{ width: ANCHO_HOJA * escala, height: altoHoja * escala, margin: '0 auto', overflow: 'hidden' }}>
              <iframe
                ref={iframeRef}
                title={`Presupuesto ${preview.numero}`}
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

const MAX_FOTOS = MAX_FOTOS_PRESUPUESTO;

// NUEVO: achica una imagen (dataURL) a JPG para guardarla en el historial sin que pese tanto
function achicarImagen(dataUrl: string, maxLado: number, calidad: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, maxLado / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      const ctx = c.getContext('2d');
      if (!ctx) return resolve(dataUrl);
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      resolve(c.toDataURL('image/jpeg', calidad));
    };
    img.onerror = reject;
    img.src = dataUrl;
  });
}
// Ancho de la hoja del presupuesto (790px + 20px de margen por lado)
const ANCHO_HOJA = 830;
const btnModal: React.CSSProperties = { border: 'none', padding: '10px 14px', borderRadius: 8, fontSize: 14, fontWeight: 700, cursor: 'pointer' };
const lbl: React.CSSProperties = { display: 'block', fontSize: 12, color: '#334155', marginBottom: 4, fontWeight: 600 };
const inp: React.CSSProperties = { width: '100%', padding: '10px 12px', border: '1px solid #cbd5e1', borderRadius: 8, fontSize: 14, minHeight: 42, color: '#0f172a', background: '#fff' };
const btnPrincipal: React.CSSProperties = { background: '#f97316', color: '#fff', border: 'none', padding: '14px 32px', borderRadius: 10, fontSize: 16, fontWeight: 700, cursor: 'pointer' };
const btnSecundario: React.CSSProperties = { background: '#e0f2fe', color: '#0369a1', border: 'none', padding: '8px 16px', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer' };
const btnQuitar: React.CSSProperties = { background: '#fee2e2', color: '#dc2626', border: 'none', width: 42, height: 42, borderRadius: 8, cursor: 'pointer', fontWeight: 700 };
