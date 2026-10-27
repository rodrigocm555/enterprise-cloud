import { createContext, useContext } from 'react'
import type { SesionDemo } from '@/modulos/inicio'

interface ContextoSesion {
  sesion: SesionDemo | null
  entrar: (correo: string, clave: string) => Promise<void>
  salir: () => Promise<void>
}
export const SesionContexto = createContext<ContextoSesion | null>(null)
export function useSesion(): ContextoSesion {
  const contexto = useContext(SesionContexto)
  if (!contexto) throw new Error('La sesión debe usarse dentro de su proveedor.')
  return contexto
}
