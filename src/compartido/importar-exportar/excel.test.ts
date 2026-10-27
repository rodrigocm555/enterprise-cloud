import { afterEach, expect, it, vi } from 'vitest'
import { read, utils, write } from 'xlsx'
import { exportarArchivo, leerArchivo } from './index'
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks() })
it('lee Excel conservando ceros y rechaza fórmulas', async () => {
  const libro = utils.book_new(), hoja = utils.aoa_to_sheet([['documento', 'precio'], ['00123456', '10.25']])
  utils.book_append_sheet(libro, hoja, 'Datos')
  const archivo = () => new File([write(libro, { type: 'array', bookType: 'xlsx' })], 'datos.xlsx')
  expect((await leerArchivo(archivo()))[0].datos).toEqual({ documento: '00123456', precio: '10.25' })
  hoja.B2 = { t: 'n', v: 10, f: '5+5' }
  await expect(leerArchivo(archivo())).rejects.toThrow('fórmulas')
})
it('exporta todas las filas y totales como texto literal sin ejecutar fórmulas', async () => {
  let blob: Blob | null = null
  vi.spyOn(URL, 'createObjectURL').mockImplementation((contenido) => { blob = contenido as Blob; return 'blob:prueba' })
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined)
  const click = vi.fn()
  vi.stubGlobal('document', { createElement: () => ({ click, href: '', download: '' }) })
  await exportarArchivo('xlsx', 'reporte', ['Cliente', 'Total'], [{ Cliente: '=1+1', Total: '11.80' }, { Cliente: 'TOTALES', Total: '11.80' }])
  expect(click).toHaveBeenCalledOnce()
  const libro = read(await (blob as unknown as Blob).arrayBuffer(), { type: 'array' }), hoja = libro.Sheets.Datos
  expect(hoja.A2).toMatchObject({ t: 's', v: '=1+1' }); expect(hoja.A2.f).toBeUndefined()
  expect(hoja.B3.v).toBe('11.80')
})
