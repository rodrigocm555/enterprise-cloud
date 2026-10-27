import { Decimal } from '@/compartido/utilidades/formato'
import { fechaUTC } from '@/compartido/utilidades/documentos'
/** El plan comercial depende exclusivamente de semilla, cantidad y fecha base. */
export function planDemo(cantidad: number, hoy: string, semilla = 42026) {
  let estado = semilla >>> 0
  const siguiente = (maximo: number) => { estado = (Math.imul(1664525, estado) + 1013904223) >>> 0; return estado % maximo }
  return Array.from({ length: cantidad }, (_, i) => {
    const antiguedad = i % 3 === 0 ? siguiente(8) : siguiente(151)
    const fecha = new Date(new Date(fechaUTC(hoy)).getTime() - antiguedad * 86400000).toISOString().slice(0, 10)
    const inicio = siguiente(24), longitud = 1 + siguiente(3)
    return { indice: i, cliente: siguiente(20), credito: i % 3 !== 0, fecha, pago: i % 4 === 0 ? 'PENDIENTE' : i % 4 === 1 ? 'PARCIAL' : 'TOTAL', lineas: Array.from({ length: longitud }, (_, j) => ({ producto: (inicio + j) % 24, cantidad: new Decimal(1 + siguiente(5)).toFixed(), precio: new Decimal((inicio + j) % 24).mul(3).plus(12).toFixed(2) })) }
  })
}
export function rucDemo(indice: number) {
  const base = `20${String(80000000 + indice).padStart(8, '0')}`
  const suma = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2].reduce((s, p, i) => s + Number(base[i]) * p, 0)
  const digito = 11 - suma % 11
  return base + (digito === 10 ? 0 : digito === 11 ? 1 : digito)
}
