import type { Entidad } from '@/nucleo/almacenamiento'
export interface Empresa extends Entidad { nombre: string; ruc: string }
export interface RegistroCatalogo extends Entidad {
  codigo: string
  nombre: string
  [campo: string]: string | boolean | undefined
}
