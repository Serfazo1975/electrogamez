'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, ImageIcon, Truck } from 'lucide-react'

// ============================================================
// components/CarruselProductos.tsx — NUEVO
// Carrusel compacto que da la vuelta sin fin con todos los productos.
// Lo usan la portada (ProductosDestacados) y la página /tienda.
// ============================================================

export interface ItemCarrusel {
  id: string
  nombre: string
  categoria: string
  precio: number
  imagen: string
  stock?: boolean
}

const money = (n: number) => '$' + Number(n || 0).toLocaleString('es-AR')
const AUTOPLAY_MS = 3000
const MIN_PARA_GIRAR = 4 // con menos productos queda quieto, sin repetirlos

const flecha = 'absolute top-1/2 -translate-y-1/2 z-10 grid w-9 h-9 place-items-center rounded-full border border-gray-700 bg-gray-950/85 text-gray-200 hover:text-white hover:border-cyan-500 transition'

export default function CarruselProductos({ items, onElegir }: {
  items: ItemCarrusel[]
  /** Si no se pasa, cada producto es un link a /tienda. */
  onElegir?: (id: string) => void
}) {
  const pista = useRef<HTMLDivElement>(null)
  const pausado = useRef(false)
  const quieto = useRef<ReturnType<typeof setTimeout>>()
  const [copias, setCopias] = useState(3)

  const gira = items.length >= MIN_PARA_GIRAR
  const vueltas = gira ? copias : 1

  // paso = distancia entre dos tarjetas; vuelta = ancho de la lista completa
  const medidas = useCallback(() => {
    const el = pista.current
    if (!el || el.children.length < 2) return null
    const paso = (el.children[1] as HTMLElement).offsetLeft - (el.children[0] as HTMLElement).offsetLeft
    return paso > 0 ? { el, paso, vuelta: paso * items.length } : null
  }, [items.length])

  // La lista se repite y siempre se vuelve a la segunda copia: como las copias
  // son iguales, el salto no se ve y el carrusel nunca llega a un final.
  const recentrar = useCallback(() => {
    const m = medidas()
    if (!m || !gira) return
    const { el, vuelta } = m
    if (el.scrollLeft < vuelta || el.scrollLeft >= vuelta * 2) {
      el.scrollTo({ left: (el.scrollLeft % vuelta) + vuelta, behavior: 'instant' as ScrollBehavior })
    }
  }, [medidas, gira])

  useEffect(() => {
    const ajustar = () => {
      const m = medidas()
      if (!m) return
      setCopias(2 + Math.ceil(m.el.clientWidth / m.vuelta))
      recentrar()
    }
    ajustar()
    window.addEventListener('resize', ajustar)
    return () => {
      window.removeEventListener('resize', ajustar)
      clearTimeout(quieto.current)
    }
  }, [medidas, recentrar])

  const onScroll = () => {
    clearTimeout(quieto.current)
    quieto.current = setTimeout(recentrar, 140)
  }

  const mover = useCallback((dir: 1 | -1) => {
    recentrar()
    const m = medidas()
    if (m) m.el.scrollBy({ left: dir * m.paso, behavior: 'smooth' })
  }, [medidas, recentrar])

  // Avanza solo. Se frena al tocarlo o pasar el mouse, y respeta
  // "reducir movimiento" del sistema.
  useEffect(() => {
    if (!gira || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const t = setInterval(() => { if (!pausado.current && !document.hidden) mover(1) }, AUTOPLAY_MS)
    return () => clearInterval(t)
  }, [gira, mover])

  if (items.length === 0) return null

  const pausar = () => { pausado.current = true }
  const seguir = () => { pausado.current = false }

  return (
    <div className="relative" onMouseEnter={pausar} onMouseLeave={seguir} onTouchStart={pausar} onTouchEnd={seguir} onTouchCancel={seguir} onFocus={pausar} onBlur={seguir}>
      {gira && (
        <>
          <button type="button" onClick={() => mover(-1)} aria-label="Producto anterior" className={`${flecha} left-1`}><ChevronLeft className="w-4 h-4" /></button>
          <button type="button" onClick={() => mover(1)} aria-label="Producto siguiente" className={`${flecha} right-1`}><ChevronRight className="w-4 h-4" /></button>
        </>
      )}
      <div
        ref={pista}
        onScroll={onScroll}
        role="region"
        aria-roledescription="carrusel"
        aria-label="Todos los productos"
        className="relative flex gap-3 overflow-x-auto snap-x py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {Array.from({ length: vueltas }, (_, v) => items.map(p => {
          const repetido = v > 0
          return (
            <a
              key={`${v}-${p.id}`}
              href="/tienda"
              onClick={onElegir ? e => { e.preventDefault(); onElegir(p.id) } : undefined}
              aria-hidden={repetido || undefined}
              tabIndex={repetido ? -1 : undefined}
              aria-label={`${p.nombre}, ${money(p.precio)}${p.stock === false ? ', sin stock' : ''}. Ver en la tienda`}
              className="group snap-start shrink-0 w-[38vw] max-w-[138px] bg-gray-900/60 border border-gray-800 rounded-xl overflow-hidden flex flex-col hover:border-cyan-700 transition-colors"
            >
              <div className="aspect-[4/3] bg-gray-950 relative grid place-items-center overflow-hidden">
                {p.imagen
                  ? <img src={p.imagen} alt="" loading="lazy" draggable={false} className="w-full h-full object-cover" />
                  : <ImageIcon className="w-6 h-6 text-gray-700" />}
                {p.stock === false
                  ? <span className="absolute inset-0 bg-gray-950/70 grid place-items-center text-gray-300 text-[11px] font-semibold">Sin stock</span>
                  : <span className="absolute top-1 left-1 flex items-center gap-1 px-1.5 py-0.5 bg-gray-950/80 border border-emerald-800/50 text-emerald-400 rounded-full text-[9px] font-semibold"><Truck className="w-2 h-2" /> Envío gratis</span>}
              </div>
              <div className="p-2 flex flex-col gap-0.5 flex-1">
                {p.categoria && <span className="text-[9px] font-semibold tracking-wide uppercase text-cyan-400 truncate">{p.categoria}</span>}
                <h3 className="text-[11px] font-semibold leading-tight line-clamp-2 group-hover:text-cyan-400 transition-colors">{p.nombre}</h3>
                <div className="font-mono font-bold text-xs mt-auto pt-0.5">{money(p.precio)}</div>
              </div>
            </a>
          )
        }))}
      </div>
    </div>
  )
}
