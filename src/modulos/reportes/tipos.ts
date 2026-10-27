export type ReporteId = 'ventas-periodo' | 'ventas-cliente' | 'ventas-producto' | 'cuentas-cobrar' | 'stock-valorizado' | 'compras-proveedor'
export interface FiltrosReporte { desde: string; hasta: string; clienteId: string; productoId: string; proveedorId: string; almacenId: string }
export interface FilaReporte { id: string; [clave: string]: string }
export interface ColumnaReporte { clave: string; titulo: string; numero?: boolean; dinero?: boolean; total?: boolean }
export interface ResultadoReporte { filas: FilaReporte[]; columnas: ColumnaReporte[]; totales: Record<string, string> }
