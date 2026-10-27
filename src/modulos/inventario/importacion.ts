import type { FilaArchivo } from '@/compartido/importar-exportar'
import { agruparFilas } from '@/compartido/importar-exportar/documentos'
import { resolverMaestro } from '@/modulos/mantenimiento'
import { decimal, hoyLima } from '@/compartido/utilidades/documentos'
import type { EntradaAjuste } from './tipos'
export function prepararStockInicial(filas: FilaArchivo[]) {
  return agruparFilas(filas, async ([f]): Promise<EntradaAjuste> => {
    const producto = await resolverMaestro('productos', f.datos.sku, 'sku')
    const almacen = await resolverMaestro('almacenes', f.datos.almacen)
    decimal(f.datos.cantidad, 'Cantidad'); decimal(f.datos.costo, 'Costo', 4, true)
    return { solicitudId: crypto.randomUUID(), tipo: 'ENTRADA', almacenId: almacen.id, fecha: hoyLima(), motivo: 'Stock inicial importado', lineas: [{ productoId: producto.id, cantidad: f.datos.cantidad, costo: f.datos.costo }] }
  }, false)
}
