import { ColeccionDocumentos } from '@/nucleo/documentos'
import type { Cotizacion } from './tipos'
export const cotizaciones = new ColeccionDocumentos<Cotizacion>('ventas', 'cotizaciones')
