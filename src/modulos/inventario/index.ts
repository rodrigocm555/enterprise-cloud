export const cargarPaginaInventario = () => import('./paginas/InventarioPage')
export { registrarEntrada, registrarSalida, revertirMovimientos, obtenerDisponible, consultarStock, consultarExistencias, consultarKardex, consultarDocumentosInventario, consultarDocumentoInventario, registrarAjuste, anularDocumentoInventario } from './servicio'
export type { Existencia, MovimientoInventario, EntradaMovimiento, EntradaAjuste, DocumentoInventario } from './tipos'
