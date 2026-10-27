import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { LogOut } from 'lucide-react'
import { useSesion } from '@/app/sesion-contexto'
import { navegacionActual } from '@/app/navigation'
import { consultarEmpresa } from '@/modulos/mantenimiento'
import { cn } from '@/compartido/utilidades/clases'
import { Sidebar } from './Sidebar'
import { Button } from './primitives/button'
import { ErrorState } from './States'

export function Layout() {
  const { sesion, salir } = useSesion()
  const { pathname } = useLocation()
  const modulo = navegacionActual(pathname)
  useEffect(() => { document.title = `${modulo?.titulo ?? 'Página no encontrada'} · SalesIA Demo` }, [modulo?.titulo])
  const [colapsado, setColapsado] = useState(() => window.matchMedia('(max-width: 1023px)').matches)
  const [error, setError] = useState('')
  const empresa = useQuery({ queryKey: ['mantenimiento', 'empresa', 'contexto'], queryFn: consultarEmpresa })
  return <div className="min-h-screen"><a href="#contenido" className="sr-only z-50 rounded bg-surface p-3 focus:not-sr-only focus:fixed focus:left-3 focus:top-3">Saltar al contenido</a>
    <Sidebar colapsado={colapsado} alternar={() => setColapsado(!colapsado)} />
    <div className={cn('transition-[margin]', colapsado ? 'ml-20' : 'ml-64')}><header className="sticky top-0 z-20 flex min-h-20 flex-wrap items-center justify-between gap-3 border-b bg-surface/95 px-4 py-3 backdrop-blur md:px-8">
      <div className="min-w-0 flex-1">{empresa.isPending ? <p role="status">Cargando empresa…</p> : empresa.error ? <ErrorState message={empresa.error.message} /> : <><p className="text-sm font-semibold">{empresa.data?.nombre ?? 'Empresa sin configurar'}</p><p className="mt-1 text-xs text-muted">RUC: {empresa.data?.ruc ?? '—'}<span className="mx-2">·</span>Principal</p></>}
        <nav aria-label="Ruta de navegación" className="mt-2 text-xs text-muted">{modulo && <Link to={modulo.ruta} aria-current="page" className="hover:text-primary">{modulo.titulo}</Link>}</nav>
      </div>
      <div className="flex shrink-0 items-center gap-3"><div className="hidden text-right lg:block"><p className="text-xs font-semibold">{sesion?.usuario.nombre}</p><p className="mt-0.5 text-[11px] text-muted">Administrador</p></div><div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">AD</div><Button variant="ghost" size="icon" aria-label="Cerrar sesión" title="Cerrar sesión" onClick={() => { void salir().catch((fallo: unknown) => setError(fallo instanceof Error ? fallo.message : 'No se pudo cerrar la sesión.')) }}><LogOut size={17} /></Button></div>
    </header>{error && <ErrorState message={error} />}<main id="contenido" className="mx-auto max-w-[1800px] px-4 py-8 md:px-8"><Outlet /></main><footer className="mx-4 flex flex-wrap justify-between gap-2 border-t py-5 text-[11px] text-muted md:mx-8"><span>SalesIA Demo</span><span>Perú · PEN · Hora de Lima</span></footer></div>
  </div>
}
