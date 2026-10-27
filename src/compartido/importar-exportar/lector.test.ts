import { describe, expect, it } from 'vitest'
import { leerCSV, validarFilas } from './index'

describe('Lector CSV compartido', () => {
  it.each([',', ';'])('detecta separador %s y conserva documentos con ceros', (s) => {
    expect(leerCSV(`\uFEFFnombre${s}documento\r\nAna${s}00123456\r\n`)).toEqual([{ fila: 2, datos: { nombre: 'Ana', documento: '00123456' } }])
  })
  it('interpreta comillas, separadores y saltos de línea dentro de una celda', () => {
    expect(leerCSV('nombre,descripcion\n"ACME, SAC","Una ""marca""\nperuana"')[0].datos).toEqual({ nombre: 'ACME, SAC', descripcion: 'Una "marca"\nperuana' })
  })
  it('conserva celdas vacías, omite filas vacías y detecta anchos inválidos', () => {
    const filas = leerCSV('nombre;correo\nAna;\n;\nLuis;correo;extra')
    expect(filas[0].datos.correo).toBe('')
    expect(filas).toHaveLength(2)
    expect(filas[1].error).toContain('cantidad de celdas')
  })
  it('rechaza cabeceras repetidas y marca comillas sin cerrar', () => {
    expect(() => leerCSV('nombre,nombre\nAna,Ana')).toThrow('repetidas')
    expect(leerCSV('nombre,nota\nAna,"sin cierre')[0].error).toContain('CSV:')
  })
  it('mantiene la fila inválida y pasa solo las aceptadas a la validación siguiente', async () => {
    const resultado = await validarFilas(leerCSV('codigo,nombre\nA,Uno\nA,Dos\nB,\nC,Tres'), (datos, aceptadas) => {
      if (!datos.nombre) throw new Error('Nombre obligatorio')
      if (aceptadas.some((f) => f.codigo === datos.codigo)) throw new Error('Código duplicado')
      return datos
    })
    expect(resultado.map((f) => f.valida)).toEqual([true, false, false, true])
    expect(resultado[1].motivo).toBe('Código duplicado')
  })
})
