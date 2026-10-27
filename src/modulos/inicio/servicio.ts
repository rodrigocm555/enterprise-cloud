import { ADMINISTRADOR } from '@/nucleo/datos-iniciales/semillas'
import { esperarLatencia } from '@/nucleo/tiempo-real/configuracion'
import { guardarSesion, obtenerSesion, obtenerUsuarios } from './repositorio'
import type { SesionDemo } from './tipos'

export async function consultarSesion(): Promise<SesionDemo | null> {
  await esperarLatencia()
  return obtenerSesion()
}
export async function iniciarSesion(correo: string, clave: string): Promise<SesionDemo> {
  await esperarLatencia()
  if (correo.trim().toLowerCase() !== ADMINISTRADOR.correo || clave !== ADMINISTRADOR.clave) {
    throw new Error('El correo o la contraseña no son correctos.')
  }
  const usuario = (await obtenerUsuarios()).find((item) => item.correo === ADMINISTRADOR.correo && item.activo)
  if (!usuario) throw new Error('No se encontró el administrador activo.')
  const sesion = { usuario, iniciadaEn: new Date().toISOString() }
  await guardarSesion(sesion)
  return sesion
}
export async function cerrarSesion(): Promise<void> { await guardarSesion(null) }
export const credencialesDemo = ADMINISTRADOR
