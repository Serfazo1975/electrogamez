'use client'

import { useEffect, useState } from 'react'
import { ShoppingCart } from 'lucide-react'
import CarruselProductos, { type ItemCarrusel } from '@/components/CarruselProductos'

// ============================================================
// components/ProductosDestacados.tsx
// Sección de la tienda en la portada: carrusel compacto con TODOS los
// productos. Lee /api/productos/carrusel. Los marcados con ⭐ en
// /tienda?admin=1 salen primero.
// Si todavía no hay productos, la sección no se muestra (no queda vacía).
// ============================================================

export default function ProductosDestacados() {
  const [items, setItems] = useState<ItemCarrusel[]>([])

  useEffect(() => {
    let vivo = true
    fetch('/api/productos/carrusel')
      .then(r => r.json())
      .then(d => { if (vivo && Array.isArray(d)) setItems(d) })
      .catch(() => {})
    return () => { vivo = false }
  }, [])

  if (items.length === 0) return null

  return (
    <section aria-label="Productos de la tienda" className="px-4 py-8 relative overflow-hidden">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-end justify-between gap-3 mb-3">
          <div>
            <p className="text-cyan-400 text-[10px] font-medium uppercase tracking-widest mb-1">Tienda ElectroGamez</p>
            <h2 className="text-base font-bold leading-tight">Todos nuestros productos</h2>
            <p className="text-gray-400 mt-0.5 text-[11px]">
              Accesorios gaming y tecnología con envío a domicilio sin cargo.
            </p>
          </div>
          <a
            href="/tienda"
            className="shrink-0 inline-flex items-center gap-1.5 px-3 h-8 rounded-full bg-gradient-to-r from-blue-500 to-cyan-400 text-gray-950 text-[11px] font-semibold hover:brightness-110 transition"
          >
            <ShoppingCart className="w-3 h-3" /> Ver toda la tienda
          </a>
        </div>
        <CarruselProductos items={items} />
      </div>
    </section>
  )
}
