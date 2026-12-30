// ============================================================
// components/AccesoBarril.tsx
// Acceso al juego EL ÚLTIMO BARRIL (página aparte: /juego).
// Va al lado de ELECTRO-MAN, que sigue igual. El juego es estático y vive en
// public/juego: no usa la base de datos ni los estilos de este sitio.
// ============================================================

export default function AccesoBarril({ conTexto = false, className = '' }: { conTexto?: boolean; className?: string }) {
  return (
    <a
      href="/juego"
      title="Jugá El último barril"
      aria-label="Jugar El último barril, juego arcade"
      className={`items-center gap-2 rounded-lg px-1.5 ${conTexto ? '' : 'py-1'} hover:bg-gray-800/50 transition-colors ${className}`}
    >
      <img src="/juego/icono.svg" alt="" width={conTexto ? 20 : 28} height={conTexto ? 20 : 28} className="flex-shrink-0 rounded" />
      {conTexto && <span className="text-xs text-gray-200">Jugá El último barril</span>}
    </a>
  )
}
