import type { EntradaOrdenVenta, OrdenVenta } from '../tipos'
export type EstadoCotizacion = 'BORRADOR' | 'ENVIADA' | 'ACEPTADA' | 'PROCESADA' | 'VENCIDA' | 'ANULADA'
export interface EntradaCotizacion extends EntradaOrdenVenta { vigencia: number }
export interface Cotizacion extends Omit<OrdenVenta, 'estado'> { vigencia: number; validaHasta: string; estado: EstadoCotizacion; ordenNumero?: string }
