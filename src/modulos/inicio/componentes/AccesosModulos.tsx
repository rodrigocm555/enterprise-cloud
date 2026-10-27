import { Link } from 'react-router-dom'
import { navigation } from '@/app/navigation'

export function AccesosModulos() {
  return <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{navigation.filter((modulo) => modulo.id !== 'inicio').map((modulo) => {
    const Icono = modulo.icono
    return <Link key={modulo.id} to={modulo.ruta} className="card flex items-center gap-4 p-6 transition-colors hover:border-primary"><span className="rounded-xl bg-primary/10 p-3 text-primary"><Icono size={24} /></span><div><h2 className="font-semibold">{modulo.titulo}</h2><p className="mt-1 text-sm text-muted">Abrir módulo</p></div></Link>
  })}</div>
}
