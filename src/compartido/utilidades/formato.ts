import Decimal from 'decimal.js'

Decimal.set({ precision: 40, rounding: Decimal.ROUND_HALF_UP })
export { Decimal }

export function moneda(valor: string): string {
  const [entero, fraccion] = new Decimal(valor).toFixed(2).split('.')
  const negativo = entero.startsWith('-')
  const agrupado = entero.replace('-', '').replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return `${negativo ? '-' : ''}S/ ${agrupado}.${fraccion}`
}

export function fechaLima(valor: string | Date = new Date()): string {
  return new Intl.DateTimeFormat('es-PE', { timeZone: 'America/Lima', day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(valor))
}
export function horaLima(valor: string | Date = new Date()): string {
  return new Intl.DateTimeFormat('es-PE', { timeZone: 'America/Lima', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(valor))
}
