import { RepositorioBase } from '@/nucleo/almacenamiento'
import type { Empresa } from './tipos'
import type { RegistroCatalogo } from './tipos'
import { definicion } from './definiciones'
export const empresas = new RepositorioBase<Empresa>('mantenimiento', 'empresa', { camposBusqueda: ['nombre', 'ruc'] })
export function repositorioCatalogo(id: string): RepositorioBase<RegistroCatalogo> {
  const def = definicion(id)
  return new RepositorioBase<RegistroCatalogo>('mantenimiento', id, { camposBusqueda: def.busqueda, camposDecimales: def.campos.filter((c) => c.tipo === 'decimal').map((c) => c.clave) })
}
