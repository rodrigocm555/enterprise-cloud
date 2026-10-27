import { guardarCatalogo, reservarCodigo, todosCatalogo, type RegistroCatalogo } from '@/modulos/mantenimiento'
import { crearOrdenCompra, recibirOrden, consultarOrdenesCompra } from '@/modulos/compras'
import { crearOrdenVenta, emitirComprobante, registrarCobranza, consultarOrdenesVenta } from '@/modulos/ventas'
import { consultarKardex } from '@/modulos/inventario'
import { Decimal } from '@/compartido/utilidades/formato'
import { fechaUTC, hoyLima } from '@/compartido/utilidades/documentos'
import { conBloqueo } from '@/nucleo/almacenamiento/bloqueos'
import { planDemo, rucDemo } from './plan-demo'
export interface ProgresoDemo { completadas: number; total: number; mensaje: string; aviso: string }
export function usoLocalBytes() {
  let bytes = 0
  for (let i = 0; i < localStorage.length; i++) { const clave = localStorage.key(i)!; bytes += (clave.length + (localStorage.getItem(clave)?.length ?? 0)) * 2 }
  return bytes
}
const ceder = () => new Promise<void>((resolve) => setTimeout(resolve, 0))
export async function cargarDatosEjemplo(cantidad: 50 | 150 | 300, progreso: (p: ProgresoDemo) => void, hoy = hoyLima()) {
  return conBloqueo('carga-demo', async () => {
    if (![50, 150, 300].includes(cantidad)) throw new Error('Elige 50, 150 o 300 ventas.')
    if ((await todosCatalogo('productos')).length || (await todosCatalogo('proveedores')).length || (await todosCatalogo('clientes')).some((c) => !c.protegido) || (await consultarOrdenesVenta()).length || (await consultarOrdenesCompra()).length || (await consultarKardex()).length) throw new Error('La carga requiere una demo vacía. Usa Restablecer demo antes de cargar; se conservó tu información.')
    let completadas = 0
    const informar = async (mensaje: string) => {
      const bytes = usoLocalBytes()
      if (bytes > 4.4 * 1024 * 1024) throw new Error('Carga detenida: el almacenamiento local se acerca al límite (4.4 MiB estimados). Los documentos ya registrados se conservan; restablece la demo o usa un volumen menor.')
      progreso({ completadas, total: cantidad, mensaje, aviso: bytes > 3.5 * 1024 * 1024 ? 'El almacenamiento local supera 3.5 MiB; se está acercando al límite del navegador.' : '' }); await ceder()
    }
    const crear = async (catalogo: string, datos: Record<string, string>) => guardarCatalogo(catalogo, { activo: 'true', codigo: await reservarCodigo(catalogo), ...datos })
    const activo = async (catalogo: string, datos: Record<string, string>) => (await todosCatalogo(catalogo)).find((r) => r.activo) ?? crear(catalogo, datos)
    await informar('Preparando maestros de ejemplo…')
    const sucursal = await activo('sucursales', { nombre: 'Principal demo' })
    const almacen = (await todosCatalogo('almacenes')).find((r) => r.activo && r.sucursalId === sucursal.id) ?? await crear('almacenes', { nombre: 'Almacén demo', sucursalId: sucursal.id, principal: 'true' })
    const unidad = await activo('unidades-medida', { nombre: 'Unidad', simbolo: 'und' })
    const impuesto = await activo('impuestos', { nombre: 'IGV 18 %', tasa: '18' })
    const contado = (await todosCatalogo('formas-pago')).find((r) => r.activo && String(r.dias) === '0') ?? await crear('formas-pago', { nombre: 'Contado demo', dias: '0' })
    const credito = await crear('formas-pago', { nombre: 'Crédito demo 15 días', dias: '15' })
    const categorias: RegistroCatalogo[] = [], marcas: RegistroCatalogo[] = [], productos: RegistroCatalogo[] = [], clientes: RegistroCatalogo[] = [], proveedores: RegistroCatalogo[] = []
    for (let i = 0; i < 4; i++) { categorias.push(await crear('categorias', { nombre: `Categoría demo ${i + 1}` })); marcas.push(await crear('marcas', { nombre: `Marca demo ${i + 1}` })) }
    for (let i = 0; i < 20; i++) clientes.push(await crear('clientes', { nombre: `Cliente de ejemplo ${String(i + 1).padStart(2, '0')}`, tipoDocumento: i % 2 ? 'DNI' : 'RUC', documento: i % 2 ? String(70000000 + i) : rucDemo(i), limiteCredito: '1000000', direccion: 'Lima · datos ficticios' }))
    for (let i = 0; i < 3; i++) proveedores.push(await crear('proveedores', { nombre: `Proveedor de ejemplo ${i + 1}`, tipoDocumento: 'RUC', documento: rucDemo(100 + i) }))
    for (let i = 0; i < 24; i++) productos.push(await crear('productos', { nombre: `Producto demo ${String(i + 1).padStart(2, '0')}`, sku: `DEMO-${String(i + 1).padStart(3, '0')}`, categoriaId: categorias[i % 4].id, marcaId: marcas[i % 4].id, unidadMedidaId: unidad.id, impuestoId: impuesto.id, precioVenta: new Decimal(i).mul(3).plus(12).toFixed(2), stockMinimo: '20' }))
    const plan = planDemo(cantidad, hoy)
    const requeridas = productos.map((_, i) => plan.flatMap((v) => v.lineas).filter((l) => l.producto === i).reduce((s, l) => s.plus(l.cantidad), new Decimal(10)))
    const fechaCompra = new Date(new Date(fechaUTC(hoy)).getTime() - 160 * 86400000).toISOString().slice(0, 10)
    for (let i = 0; i < 3; i++) {
      await informar(`Registrando compra y recepción ${i + 1}/3…`)
      const lineas = productos.flatMap((p, j) => j % 3 === i ? [{ productoId: p.id, cantidad: requeridas[j].toFixed(), precio: new Decimal(String(p.precioVenta)).mul('0.6').toFixed(4) }] : [])
      const oc = await crearOrdenCompra({ solicitudId: `demo:oc:${i}`, proveedorId: proveedores[i].id, sucursalId: sucursal.id, almacenId: almacen.id, formaPagoId: contado.id, moneda: 'PEN', fecha: fechaCompra, descuento: '0', observaciones: 'Compra de ejemplo reproducible', lineas })
      await recibirOrden({ solicitudId: `demo:rc:${i}`, ordenNumero: oc.numero, almacenId: almacen.id, fecha: fechaCompra, serieProveedor: 'D001', numeroProveedor: String(i + 1), lineas: lineas.map(({ productoId, cantidad }) => ({ productoId, cantidad })) })
    }
    for (const v of [...plan].sort((a, b) => a.fecha.localeCompare(b.fecha) || a.indice - b.indice)) {
      await informar(`Registrando venta ${completadas + 1}/${cantidad}…`)
      const cliente = clientes[v.cliente]
      const ov = await crearOrdenVenta({ solicitudId: `demo:ov:${v.indice}`, clienteId: cliente.id, sucursalId: sucursal.id, almacenId: almacen.id, formaPagoId: v.credito ? credito.id : contado.id, moneda: 'PEN', fecha: v.fecha, vencimiento: new Date(new Date(fechaUTC(v.fecha)).getTime() + 15 * 86400000).toISOString(), descuento: '0', observaciones: 'Venta de ejemplo reproducible', confirmar: true, lineas: v.lineas.map((l) => ({ productoId: productos[l.producto].id, cantidad: l.cantidad, precio: l.precio })) })
      const cp = await emitirComprobante({ solicitudId: `demo:cp:${v.indice}`, ordenNumero: ov.numero, fecha: v.fecha, tipo: cliente.tipoDocumento === 'RUC' ? 'FACTURA' : 'BOLETA', cobrarAhora: false, medio: 'Efectivo', operacion: '' })
      if (!v.credito || v.pago !== 'PENDIENTE') await registrarCobranza({ solicitudId: `demo:cb:${v.indice}`, comprobanteNumero: cp.numero, fecha: v.fecha, importe: v.credito && v.pago === 'PARCIAL' ? new Decimal(cp.total).div(2).toFixed(2) : cp.total, medio: v.indice % 2 ? 'Transferencia' : 'Efectivo', operacion: `DEMO-${v.indice + 1}` })
      completadas++
    }
    await informar('Registrando reposición del mes actual…')
    const reposicion = await crearOrdenCompra({ solicitudId: 'demo:oc:reposicion', proveedorId: proveedores[0].id, sucursalId: sucursal.id, almacenId: almacen.id, formaPagoId: contado.id, moneda: 'PEN', fecha: hoy, descuento: '0', observaciones: 'Reposición demo del mes actual', lineas: productos.map((p) => ({ productoId: p.id, cantidad: '2', precio: new Decimal(String(p.precioVenta)).mul('0.6').toFixed(4) })) })
    await recibirOrden({ solicitudId: 'demo:rc:reposicion', ordenNumero: reposicion.numero, almacenId: almacen.id, fecha: hoy, serieProveedor: 'D001', numeroProveedor: '4', lineas: productos.map((p) => ({ productoId: p.id, cantidad: '2' })) })
    await informar(`Carga completada: ${cantidad} ventas, 4 compras recibidas, 20 clientes, 3 proveedores y 24 productos.`)
    return { ventas: cantidad, bytes: usoLocalBytes() }
  }).catch((error: unknown) => {
    if (error instanceof Error && (error.name === 'QuotaExceededError' || /quota/i.test(error.message))) throw new Error('El navegador agotó el espacio local. La última transacción se revirtió; conserva las operaciones anteriores. Restablece la demo y carga un volumen menor.')
    throw error
  })
}
