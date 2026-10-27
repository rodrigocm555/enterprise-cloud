import { consultarComprobantes } from '@/modulos/ventas'
import { consultarOrdenesCompra } from '@/modulos/compras'
import { consultarKardex } from '@/modulos/inventario'
import { todosCatalogo } from '@/modulos/mantenimiento'
/** Proyección de lectura: ninguna colección propia ni acceso a almacenamiento. */
export async function consultarFuentesReportes() {
  const [ventas, compras, movimientos, productos, almacenes, categorias] = await Promise.all([consultarComprobantes(), consultarOrdenesCompra(), consultarKardex(), todosCatalogo('productos'), todosCatalogo('almacenes'), todosCatalogo('categorias')])
  return { ventas, compras, movimientos, productos, almacenes, categorias }
}
export type FuentesReportes = Awaited<ReturnType<typeof consultarFuentesReportes>>
