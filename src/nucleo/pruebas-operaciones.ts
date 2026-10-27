import { escribir } from './almacenamiento/local'
import { inicializarDemo } from './datos-iniciales/semillas'
export async function prepararOperaciones() {
  await inicializarDemo()
  const base = { activo: true }
  escribir('mantenimiento', 'sucursales', [{ ...base, id: 's', codigo: 'S', nombre: 'Lima' }])
  escribir('mantenimiento', 'almacenes', [{ ...base, id: 'a', codigo: 'ALM-0001', nombre: 'Principal', sucursalId: 's' }, { ...base, id: 'b', codigo: 'ALM-0002', nombre: 'Secundario', sucursalId: 's' }])
  escribir('mantenimiento', 'formas-pago', [{ ...base, id: 'contado', codigo: 'PAG-1', nombre: 'Contado', dias: '0' }, { ...base, id: 'credito', codigo: 'PAG-2', nombre: 'Crédito', dias: '30' }])
  escribir('mantenimiento', 'impuestos', [{ ...base, id: 'igv', codigo: 'IGV', nombre: 'IGV', tasa: '18' }])
  escribir('mantenimiento', 'productos', [{ ...base, id: 'p', codigo: 'PRD-1', sku: 'SKU-1', nombre: 'Producto prueba', precioVenta: '10', stockMinimo: '5', impuestoId: 'igv' }, { ...base, id: 'p2', codigo: 'PRD-2', sku: 'SKU-2', nombre: 'Otro producto', impuestoId: 'igv' }])
  escribir('mantenimiento', 'proveedores', [{ ...base, id: 'pr', codigo: 'PRV-1', nombre: 'Proveedor prueba', documento: '20100070970' }])
  escribir('mantenimiento', 'clientes', [{ ...base, id: 'cl', codigo: 'CLI-1', nombre: 'Cliente prueba', tipoDocumento: 'RUC', documento: '20100070970', limiteCredito: '100' }, { ...base, id: 'varios', codigo: 'CLI-0000', nombre: 'CLIENTES VARIOS', protegido: true }])
}
