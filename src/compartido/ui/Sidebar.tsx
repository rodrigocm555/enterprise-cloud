import { Fragment } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { BarChart3, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { navigation, rutaModulo } from '@/app/navigation'
import { cn } from '@/compartido/utilidades/clases'

export function Sidebar({ colapsado, alternar }: { colapsado: boolean; alternar: () => void }) {
  return <aside className={cn('fixed inset-y-0 left-0 z-30 flex flex-col bg-sidebar text-white transition-[width]', colapsado ? 'w-20' : 'w-64')}>
    <Link to={rutaModulo('inicio')} className={cn('flex h-20 shrink-0 items-center border-b border-white/10', colapsado ? 'justify-center' : 'gap-3 px-6')} aria-label="SalesIA Demo"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary"><BarChart3 size={25} /></span>{!colapsado && <span><span className="block text-xl font-semibold tracking-tight">SalesIA</span><span className="block text-[9px] tracking-[0.25em] text-white/60">DEMO</span></span>}</Link>
    <nav aria-label="Navegación principal" className="min-h-0 flex-1 overflow-y-auto px-3 py-5">{navigation.map((modulo, indice) => {
      const Icono = modulo.icono
      return <Fragment key={modulo.id}>{modulo.seccion && modulo.seccion !== navigation[indice - 1]?.seccion && <p className={cn('mb-2 mt-5 px-3 text-[10px] font-semibold tracking-[0.15em] text-white/50', colapsado && 'sr-only')}>{modulo.seccion}</p>}
        <NavLink to={modulo.ruta} aria-label={modulo.titulo} title={colapsado ? modulo.titulo : undefined} className={({ isActive }) => cn('mb-1 flex h-11 items-center gap-3 rounded-lg px-3 text-sm', isActive ? 'bg-primary text-white' : 'text-white/75 hover:bg-white/5 hover:text-white', colapsado && 'justify-center px-0')}><Icono size={19} aria-hidden />{!colapsado && modulo.titulo}</NavLink>
      </Fragment>
    })}</nav>
    <div className="border-t border-white/10 p-3"><button className="flex h-10 w-full items-center justify-center gap-2 rounded-lg text-xs text-white/65 hover:bg-white/5" onClick={alternar} aria-label={colapsado ? 'Expandir menú' : 'Colapsar menú'}>{colapsado ? <PanelLeftOpen size={19} /> : <><PanelLeftClose size={19} />Colapsar menú</>}</button></div>
  </aside>
}
