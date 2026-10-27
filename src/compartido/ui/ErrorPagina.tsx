import { Button } from './primitives/button'
import { rutaModulo } from '@/app/navigation'
export function ErrorPagina() {
  return <main className="mx-auto my-12 max-w-xl card space-y-5 p-8" role="alert"><h1 className="text-2xl font-semibold">No pudimos mostrar esta página</h1><p className="text-muted">Ocurrió un error al cargar la vista. Recarga la aplicación para volver a intentar.</p><Button onClick={() => window.location.reload()}>Recargar</Button><Button variant="outline" asChild><a href={rutaModulo('inicio')}>Volver a Inicio</a></Button></main>
}
export function NoEncontrada() {
  return <section className="card space-y-4 p-8"><p className="font-semibold text-primary">404</p><h1 className="text-2xl font-semibold">Página no encontrada</h1><p className="text-muted">Revisa la dirección o vuelve al inicio.</p><Button asChild><a href={rutaModulo('inicio')}>Ir a Inicio</a></Button></section>
}
