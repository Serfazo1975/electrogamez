'use client'

// ============================================================
// components/MenuJuegos.tsx
// Botón "Juegos" del menú superior, con la lista de juegos adentro.
//   · ELECTRO-MAN: se abre encima de la página (evento de <JuegoArcade />)
//   · El último barril: página aparte, /juego (archivos en public/juego)
// Para sumar otro juego, agregar una opción más a la lista.
// ============================================================

import { useEffect, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { EVENTO_ABRIR_JUEGO, Escena, EstiloArcade, Joystick } from '@/components/AccesoArcade'

const OPCION = 'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-gray-800 focus-visible:bg-gray-800 transition-colors'

export default function MenuJuegos() {
  const [abierto, setAbierto] = useState(false)
  const caja = useRef<HTMLDivElement>(null)
  const boton = useRef<HTMLButtonElement>(null)

  // Se cierra al tocar afuera, al salir con Tab o con Escape
  useEffect(() => {
    if (!abierto) return
    const afuera = (ev: Event) => { if (!caja.current?.contains(ev.target as Node)) setAbierto(false) }
    const tecla = (ev: KeyboardEvent) => { if (ev.key === 'Escape') { setAbierto(false); boton.current?.focus() } }
    document.addEventListener('pointerdown', afuera)
    document.addEventListener('focusin', afuera)
    document.addEventListener('keydown', tecla)
    return () => {
      document.removeEventListener('pointerdown', afuera)
      document.removeEventListener('focusin', afuera)
      document.removeEventListener('keydown', tecla)
    }
  }, [abierto])

  const abrirElectroMan = () => {
    setAbierto(false)
    window.dispatchEvent(new Event(EVENTO_ABRIR_JUEGO))
  }

  return (
    <div ref={caja} className="relative flex-shrink-0">
      <EstiloArcade />
      <button
        ref={boton}
        type="button"
        onClick={() => setAbierto(!abierto)}
        aria-expanded={abierto}
        aria-controls="lista-juegos"
        className="arc-boton flex items-center gap-1.5 rounded-lg px-1.5 py-1 text-sm text-gray-200 hover:bg-gray-800/50 transition-colors"
      >
        <Joystick />
        {/* Por debajo de 340 px y entre 768 y 859 px el menú no tiene lugar para el texto */}
        <span className="max-[339px]:sr-only md:max-[859px]:sr-only">Juegos</span>
        <ChevronDown className={`max-[389px]:hidden md:max-[859px]:hidden w-3.5 h-3.5 text-gray-400 transition-transform ${abierto ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>

      {abierto && (
        <div
          id="lista-juegos"
          className="absolute right-0 max-[339px]:-right-14 top-full mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-gray-700 bg-gray-950 p-2 shadow-2xl z-50"
        >
          <p className="px-3 pt-1 pb-2 text-xs text-gray-400">¿A cuál jugamos?</p>
          <button type="button" onClick={abrirElectroMan} className={OPCION}>
            <span className="w-[34px] flex justify-center"><Joystick /></span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-white">ELECTRO-MAN</span>
              <Escena />
            </span>
          </button>
          <a href="/juego" className={OPCION}>
            <span className="w-[34px] flex justify-center flex-shrink-0">
              <img src="/juego/icono.svg" alt="" width={30} height={30} className="rounded" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-white">El último barril</span>
              <span className="block text-xs text-gray-400">Subí por la ciudad y recuperá la cerveza</span>
            </span>
          </a>
        </div>
      )}
    </div>
  )
}
