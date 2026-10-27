import { Boxes, CircleGauge, ClipboardList, FileBarChart2, Settings2, ShoppingCart, type LucideIcon } from 'lucide-react'

export type ModuloId = 'inicio' | 'ventas' | 'compras' | 'inventario' | 'reportes' | 'mantenimiento'
export interface ModuloNavegacion {
  id: ModuloId
  titulo: string
  ruta: string
  icono: LucideIcon
  seccion: 'OPERACIONES' | 'ANÁLISIS' | 'ADMINISTRACIÓN' | null
  permiso: 'administrador'
  vistas: { titulo: string; ruta: string; disponible: boolean }[]
}

export const rutasAcceso = { login: '/login', raiz: '/' }
export const navigation: ModuloNavegacion[] = [
  { id: 'inicio', titulo: 'Inicio', ruta: '/inicio', icono: CircleGauge, seccion: null, permiso: 'administrador', vistas: [] },
  { id: 'ventas', titulo: 'Ventas', ruta: '/ventas', icono: ShoppingCart, seccion: 'OPERACIONES', permiso: 'administrador', vistas: [{ titulo: 'Cotizaciones', ruta: 'cotizaciones', disponible: true }, { titulo: 'Órdenes de venta', ruta: 'ordenes', disponible: true }, { titulo: 'Comprobantes', ruta: 'comprobantes', disponible: true }, { titulo: 'Cobranzas', ruta: 'cobranzas', disponible: true }] },
  { id: 'compras', titulo: 'Compras', ruta: '/compras', icono: ClipboardList, seccion: 'OPERACIONES', permiso: 'administrador', vistas: [{ titulo: 'Órdenes de compra', ruta: 'ordenes', disponible: true }, { titulo: 'Recepciones', ruta: 'recepciones', disponible: true }] },
  { id: 'inventario', titulo: 'Inventario', ruta: '/inventario', icono: Boxes, seccion: 'OPERACIONES', permiso: 'administrador', vistas: [{ titulo: 'Stock', ruta: 'stock', disponible: true }, { titulo: 'Kardex', ruta: 'kardex', disponible: true }, { titulo: 'Ajustes', ruta: 'ajustes', disponible: true }, { titulo: 'Transferencias', ruta: 'transferencias', disponible: true }] },
  { id: 'reportes', titulo: 'Reportes', ruta: '/reportes', icono: FileBarChart2, seccion: 'ANÁLISIS', permiso: 'administrador', vistas: [{ titulo: 'Ventas por período', ruta: 'ventas-periodo', disponible: true }, { titulo: 'Ventas por cliente', ruta: 'ventas-cliente', disponible: true }, { titulo: 'Ventas por producto', ruta: 'ventas-producto', disponible: true }, { titulo: 'Cuentas por cobrar', ruta: 'cuentas-cobrar', disponible: true }, { titulo: 'Stock valorizado', ruta: 'stock-valorizado', disponible: true }, { titulo: 'Compras por proveedor', ruta: 'compras-proveedor', disponible: true }] },
  { id: 'mantenimiento', titulo: 'Mantenimiento', ruta: '/mantenimiento', icono: Settings2, seccion: 'ADMINISTRACIÓN', permiso: 'administrador', vistas: [] },
]

export function rutaModulo(id: ModuloId): string {
  return navigation.find((modulo) => modulo.id === id)!.ruta
}
export function navegacionActual(ruta: string): ModuloNavegacion | undefined {
  return navigation.find((modulo) => ruta === modulo.ruta || ruta.startsWith(`${modulo.ruta}/`))
}
