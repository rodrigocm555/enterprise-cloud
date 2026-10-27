import { Navigate, Outlet } from 'react-router-dom'
import { useSesion } from './sesion-contexto'
import { rutasAcceso, rutaModulo } from './navigation'

export function RequiereSesion() {
  const { sesion } = useSesion()
  return sesion?.usuario.rol === 'Administrador' ? <Outlet /> : <Navigate to={rutasAcceso.login} replace />
}
export function SoloVisitante() {
  const { sesion } = useSesion()
  return sesion ? <Navigate to={rutaModulo('inicio')} replace /> : <Outlet />
}
