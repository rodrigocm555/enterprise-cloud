import { ColeccionDocumentos } from '@/nucleo/documentos'
import type { OrdenVenta, Comprobante, Cobranza } from './tipos'
export const ordenes = new ColeccionDocumentos<OrdenVenta>('ventas', 'ordenes')
export const comprobantes = new ColeccionDocumentos<Comprobante>('ventas', 'comprobantes')
export const cobranzas = new ColeccionDocumentos<Cobranza>('ventas', 'cobranzas')
