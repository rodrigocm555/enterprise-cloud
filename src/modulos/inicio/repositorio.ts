import { leer, escribir } from '@/nucleo/almacenamiento/local'
import type { SesionDemo, UsuarioDemo } from './tipos'

export async function obtenerUsuarios(): Promise<UsuarioDemo[]> { return leer<UsuarioDemo[]>('inicio', 'usuarios', []) }
export async function obtenerSesion(): Promise<SesionDemo | null> {
  const sesion = leer<SesionDemo | null>('inicio', 'sesion', null)
  if (sesion === null) return null
  const usuario = (await obtenerUsuarios()).find((item) => item.activo && item.id === sesion.usuario?.id && item.rol === 'Administrador')
  return usuario ? { ...sesion, usuario } : null
}
export async function guardarSesion(sesion: SesionDemo | null): Promise<void> { escribir('inicio', 'sesion', sesion) }
