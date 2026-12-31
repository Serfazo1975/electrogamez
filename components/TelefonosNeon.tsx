// Teléfonos con efecto neon que estaban en el menú de la portada.
// Hoy no se muestran (repetían los de BarraSuperior); se conservan por si se quieren volver a usar.
export default function TelefonosNeon() {
  return (
    <div className="hidden min-[1100px]:flex items-center gap-3">
      {/* dangerouslySetInnerHTML: evita que el CSS se escape distinto en servidor y navegador (error de hidratación) */}
      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes navNeon {
          0%   { color: #38bdf8; text-shadow: 0 0 6px #38bdf8, 0 0 14px #38bdf8; }
          33%  { color: #a78bfa; text-shadow: 0 0 6px #a78bfa, 0 0 14px #a78bfa; }
          66%  { color: #34d399; text-shadow: 0 0 6px #34d399, 0 0 14px #34d399; }
          100% { color: #38bdf8; text-shadow: 0 0 6px #38bdf8, 0 0 14px #38bdf8; }
        }
        @keyframes navBlink {
          0%, 19%, 21%, 23%, 100% { opacity: 1; }
          20%, 22% { opacity: 0.7; }
        }
        .nav-neon {
          animation: navNeon 3s linear infinite, navBlink 7s step-end infinite;
          font-family: 'Courier New', monospace;
          font-weight: 900;
          font-size: 14px;
          letter-spacing: 2px;
        }
        .nav-neon-2 {
          animation: navNeon 3s linear infinite 1.5s, navBlink 7s step-end infinite 1s;
          font-family: 'Courier New', monospace;
          font-weight: 900;
          font-size: 13px;
          letter-spacing: 1.5px;
        }
      ` }} />
      <a href="tel:+542966383251" style={{ textDecoration: 'none', display: 'flex', flexDirection: 'column' as const, alignItems: 'center', lineHeight: 1.2 }}>
        <span style={{ color: '#475569', fontSize: 9, letterSpacing: 1, textTransform: 'uppercase' as const }}>📞 Río Gallegos</span>
        <span className="nav-neon">2966-383251</span>
      </a>
      <div style={{ width: 1, height: 28, background: 'rgba(148,163,184,0.15)' }} />
      <a href="https://wa.me/5491156975880" target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none', display: 'flex', flexDirection: 'column' as const, alignItems: 'center', lineHeight: 1.2 }}>
        <span style={{ color: '#475569', fontSize: 9, letterSpacing: 1, textTransform: 'uppercase' as const }}>💬 WhatsApp</span>
        <span className="nav-neon-2">11 5697-5880</span>
      </a>
    </div>
  )
}
