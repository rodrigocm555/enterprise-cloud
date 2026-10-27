export const cargarPaginaCompras = () => import('./paginas/ComprasPage')
export { consultarOrdenesCompra, consultarOrdenCompra, consultarRecepciones, consultarRecepcion, crearOrdenCompra, recibirOrden, anularOrdenCompra, anularRecepcion } from './servicio'
export type { OrdenCompra, Recepcion, EntradaOrdenCompra } from './tipos'
