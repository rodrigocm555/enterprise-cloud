import { ColeccionDocumentos } from '@/nucleo/documentos'
import type { OrdenCompra, Recepcion } from './tipos'
export const ordenes = new ColeccionDocumentos<OrdenCompra>('compras', 'ordenes')
export const recepciones = new ColeccionDocumentos<Recepcion>('compras', 'recepciones')
