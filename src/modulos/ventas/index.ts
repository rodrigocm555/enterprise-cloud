export const cargarPaginaVentas = () => import('./paginas/VentasPage')
export { consultarOrdenesVenta, consultarComprobantes, consultarCobranzas, consultarOrdenVenta, consultarComprobante, consultarCobranza, consultarCredito, crearOrdenVenta, confirmarOrdenVenta, emitirComprobante, registrarCobranza, anularOrdenVenta, anularComprobante, anularCobranza } from './servicio'
export type { OrdenVenta, Comprobante, Cobranza } from './tipos'
