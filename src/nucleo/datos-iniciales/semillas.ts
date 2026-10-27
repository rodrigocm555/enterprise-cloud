import { limpiarDatosDemo, leer, escribir } from '@/nucleo/almacenamiento/local'
import type { Serie } from '@/nucleo/almacenamiento/series'
import { conBloqueo } from '@/nucleo/almacenamiento/bloqueos'

export const ADMINISTRADOR = { correo: 'admin@salesia.demo', clave: 'Demo1234', nombre: 'Administrador' }
const registro = (datos: Record<string, string | boolean>) => ({ id: crypto.randomUUID(), activo: true, ...datos })

function sembrarSiFalta(coleccion: string, datos: unknown): void {
  if (leer<unknown>('mantenimiento', coleccion, null) === null) escribir('mantenimiento', coleccion, datos)
}

export async function inicializarDemo(): Promise<void> {
  await conBloqueo('inicializacion', () => {
    sembrarSiFalta('empresa', [registro({ codigo: 'EMP-0001', nombre: 'Empresa Demo S.A.C.', ruc: '20100070970' })])
    sembrarSiFalta('impuestos', [registro({ codigo: 'IGV', nombre: 'IGV 18 %', tasa: '18' })])
    sembrarSiFalta('unidades-medida', ['Unidad', 'Kilogramo', 'Litro', 'Metro'].map((nombre, i) => registro({ codigo: ['UND', 'KG', 'LT', 'MT'][i], simbolo: ['und', 'kg', 'l', 'm'][i], nombre })))
    sembrarSiFalta('formas-pago', [registro({ nombre: 'Contado', dias: '0' }), registro({ nombre: 'Crédito 30 días', dias: '30' })])
    sembrarSiFalta('sucursales', [registro({ codigo: 'SUC-0001', nombre: 'Principal' })])
    const sucursal = leer<{ id: string }[]>('mantenimiento', 'sucursales', [])[0]
    sembrarSiFalta('almacenes', [registro({ codigo: 'ALM-0001', nombre: 'Principal', sucursalId: sucursal.id, principal: true })])
    sembrarSiFalta('clientes', [registro({ codigo: 'CLI-0000', nombre: 'CLIENTES VARIOS', protegido: true, generico: true })])
    sembrarSiFalta('proveedores', [])
    sembrarSiFalta('productos', [])
    for (const coleccion of ['categorias', 'marcas', 'vendedores', 'series-comprobante']) sembrarSiFalta(coleccion, [])
    // Completar las semillas del Bloque 0 sin reemplazar registros del estudiante.
    for (const [coleccion, prefijo] of [['empresa', 'EMP'], ['unidades-medida', 'UND'], ['formas-pago', 'PAG']]) {
      const filas = leer<Record<string, string | boolean>[]>('mantenimiento', coleccion, [])
      if (filas.some((f) => !f.codigo)) escribir('mantenimiento', coleccion, filas.map((f, i) => ({ ...f, codigo: f.codigo || `${prefijo}-${String(i + 1).padStart(4, '0')}`, ...(coleccion === 'unidades-medida' && !f.simbolo ? { simbolo: ['und', 'kg', 'l', 'm'][i] ?? 'und' } : {}) })))
    }
    const series: Serie[] = [
      ...['CLI', 'PRV', 'PRD'].map((codigo) => ({ codigo, prefijo: codigo, longitud: 4, ultimo: '0' })),
      ...['OC01', 'RC01', 'OV01', 'AJ01', 'TR01', 'CB01'].map((codigo) => ({ codigo, prefijo: codigo, longitud: 6, ultimo: '0' })),
      ...['B001', 'F001'].map((codigo) => ({ codigo, prefijo: codigo, longitud: 8, ultimo: '0' })),
    ]
    sembrarSiFalta('series', series)
    if (leer<unknown>('inicio', 'usuarios', null) === null) {
      escribir('inicio', 'usuarios', [registro({ correo: ADMINISTRADOR.correo, nombre: ADMINISTRADOR.nombre, rol: 'Administrador', protegido: true })])
    }
  })
}

export async function restablecerDemo(): Promise<void> {
  await conBloqueo('carga-demo', async () => {
    limpiarDatosDemo()
    await inicializarDemo()
  })
}
