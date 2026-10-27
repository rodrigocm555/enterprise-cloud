export const cargarPaginaInicio = () => import('./paginas/InicioPage')
export const cargarPaginaLogin = () => import('./paginas/LoginPage')
export { consultarSesion, iniciarSesion, cerrarSesion } from './servicio'
export type { SesionDemo, UsuarioDemo } from './tipos'
export { consultarPanel } from './panel'
