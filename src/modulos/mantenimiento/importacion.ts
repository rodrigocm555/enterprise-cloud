import { todosCatalogo } from './servicio'
export async function resolverMaestro(catalogo: string, valor: string, campo?: string) {
  const buscado = valor?.trim().toUpperCase()
  const encontrado = (await todosCatalogo(catalogo)).find((r) => r.activo && (campo ? String(r[campo] ?? '').toUpperCase() === buscado : [r.id, r.codigo, r.nombre].some((v) => v.toUpperCase() === buscado)))
  if (!buscado || !encontrado) throw new Error(`${catalogo}: no se encontró «${valor ?? ''}». Registra el maestro activo en Mantenimiento.`)
  return encontrado
}
