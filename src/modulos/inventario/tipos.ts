export interface Existencia { id: string; productoId: string; almacenId: string; cantidad: string; costoPromedio: string; valor: string }
export interface MovimientoInventario {
  id: string; numero: string; documento: string; operacion: string; fecha: string; productoId: string; producto: string; almacenId: string; almacen: string; tercero: string
  cantidad: string; costo: string; valor: string; saldo: string; saldoValor: string; originalId?: string; motivo?: string
}
export interface EntradaMovimiento { documento: string; numero: string; operacion: string; fecha: string; productoId: string; almacenId: string; cantidad: string; costo?: string; tercero?: string; motivo?: string }
export interface LineaAjuste { productoId: string; nombre?: string; cantidad: string; costo: string }
export interface EntradaAjuste { solicitudId: string; tipo: 'ENTRADA' | 'SALIDA' | 'TRANSFERENCIA'; almacenId: string; destinoId?: string; fecha: string; motivo: string; lineas: LineaAjuste[] }
export interface DocumentoInventario extends EntradaAjuste { id: string; numero: string; almacen: string; destino: string; estado: 'REGISTRADO' | 'ANULADO'; huella: string; motivoAnulacion?: string }
