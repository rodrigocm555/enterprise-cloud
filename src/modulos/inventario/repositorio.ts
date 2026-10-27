import { ColeccionDocumentos } from '@/nucleo/documentos'
import { leer } from '@/nucleo/almacenamiento/local'
import type { Transaccion } from '@/nucleo/transaccion'
import type { DocumentoInventario, Existencia, MovimientoInventario } from './tipos'
export const documentos = new ColeccionDocumentos<DocumentoInventario>('inventario', 'documentos')
export async function existencias(tx?: Transaccion): Promise<Existencia[]> { return tx ? tx.leer('inventario', 'existencias', []) : leer('inventario', 'existencias', []) }
export async function movimientos(tx?: Transaccion): Promise<MovimientoInventario[]> { return tx ? tx.leer('inventario', 'movimientos', []) : leer('inventario', 'movimientos', []) }
