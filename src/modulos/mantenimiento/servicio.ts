import { empresas } from './repositorio'
import { repositorioCatalogo } from './repositorio'
import { conBloqueo } from '@/nucleo/almacenamiento/bloqueos'
import { leer, escribir } from '@/nucleo/almacenamiento/local'
import { definicion, valoresIniciales } from './definiciones'
import type { RegistroCatalogo } from './tipos'
export async function consultarEmpresa() { return (await empresas.listar({ tamano: 1 })).datos[0] ?? null }

export async function todosCatalogo(id: string): Promise<RegistroCatalogo[]> {
  return (await repositorioCatalogo(id).listar({ tamano: Number.MAX_SAFE_INTEGER })).datos
}
export function validarRegistro(id: string, entrada: Record<string, string>, existentes: RegistroCatalogo[], editarId?: string): Record<string, string> {
  const def = definicion(id)
  const resultado = def.esquema.safeParse({ ...valoresIniciales(def), ...entrada })
  if (!resultado.success) throw new Error(resultado.error.issues.map((e) => `${e.path.join('.')}: ${e.message}`).join(' · '))
  const datos = resultado.data
  for (const clave of def.unicos) {
    if (datos[clave] && existentes.some((r) => r.id !== editarId && String(r[clave] ?? '').toLocaleUpperCase('es-PE') === datos[clave].toLocaleUpperCase('es-PE'))) throw new Error(`${clave}: ya existe un registro con este valor.`)
  }
  if (!editarId && def.unico && existentes.length) throw new Error('Empresa es un registro único; edita el existente.')
  return datos
}
export async function validarRelaciones(id: string, datos: Record<string, string>, anterior?: RegistroCatalogo): Promise<void> {
  for (const c of definicion(id).campos.filter((c) => c.catalogo && datos[c.clave])) {
    const relacionado = (await todosCatalogo(c.catalogo!)).find((r) => r.id === datos[c.clave])
    if (!relacionado || (!relacionado.activo && anterior?.[c.clave] !== datos[c.clave])) throw new Error(`${c.etiqueta}: selecciona un registro activo.`)
  }
}
export async function reservarCodigo(id: string): Promise<string> {
  return conBloqueo('catalogos-escritura', () => {
    const def = definicion(id)
    const contadores = leer<Record<string, number>>('mantenimiento', 'codigos', {})
    let numero = contadores[id] ?? 0
    const existentes = leer<RegistroCatalogo[]>('mantenimiento', id, [])
    let codigo: string
    do { numero++; codigo = `${def.prefijo}-${String(numero).padStart(4, '0')}` } while (existentes.some((r) => r.codigo === codigo))
    escribir('mantenimiento', 'codigos', { ...contadores, [id]: numero })
    return codigo
  })
}
export async function guardarCatalogo(id: string, entrada: Record<string, string>, editarId?: string): Promise<RegistroCatalogo> {
  return conBloqueo('catalogos-escritura', async () => {
    const existentes = await todosCatalogo(id)
    const anterior = editarId ? existentes.find((r) => r.id === editarId) : undefined
    if (editarId && !anterior) throw new Error('El registro ya no existe.')
    if (anterior?.protegido) throw new Error('CLIENTES VARIOS está protegido.')
    if (anterior && anterior.codigo !== entrada.codigo) throw new Error('El código no se puede modificar.')
    const datos = validarRegistro(id, entrada, existentes, editarId)
    await validarRelaciones(id, datos, anterior)
    if (id === 'series-comprobante' && anterior && anterior.correlativoActual !== '0' && anterior.correlativoActual !== datos.correlativoActual) throw new Error('No se puede modificar un correlativo que ya fue utilizado.')
    const repo = repositorioCatalogo(id)
    const registro = { ...datos, activo: datos.activo === 'true', actualizadoEn: new Date().toISOString() }
    const resultado = editarId ? await repo.actualizar(editarId, registro) : await repo.crear({ ...registro, codigo: datos.codigo, nombre: datos.nombre, creadoEn: new Date().toISOString() })
    if (id === 'almacenes' && datos.principal === 'true') {
      for (const otro of existentes.filter((r) => r.id !== resultado.id && r.sucursalId === datos.sucursalId && String(r.principal) === 'true')) await repo.actualizar(otro.id, { principal: 'false' })
    }
    return resultado
  })
}
export async function cambiarEstado(id: string, registroId: string): Promise<void> {
  await conBloqueo('catalogos-escritura', async () => {
    const repo = repositorioCatalogo(id)
    const fila = await repo.obtener(registroId)
    await repo.actualizar(registroId, { activo: !fila.activo, actualizadoEn: new Date().toISOString() })
  })
}
