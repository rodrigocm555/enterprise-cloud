import Decimal from 'decimal.js'
import { z } from 'zod'

export interface CampoCatalogo {
  clave: string; etiqueta: string; esquema: z.ZodType<string>; inicial?: string
  tipo?: 'texto' | 'decimal' | 'opciones' | 'maestro'; opciones?: string[]; catalogo?: string
}
export interface DefinicionCatalogo {
  id: string; titulo: string; singular: string; prefijo: string; campos: CampoCatalogo[]
  columnas: string[]; filtros: string[]; busqueda: string[]; unicos: string[]
  esquema: z.ZodType<Record<string, string>>; unico?: boolean
}
const texto = (max = 120) => z.string().trim().max(max, `Máximo ${max} caracteres.`)
const requerido = (max = 120) => texto(max).min(1, 'Este campo es obligatorio.')
const decimal = (escala = 4, max = '9999999999.9999') => z.string().trim().refine((v) => {
  try { const n = new Decimal(v); return /^\d+(\.\d+)?$/.test(v) && n.isFinite() && n.gte(0) && n.lte(max) && n.decimalPlaces() <= escala } catch { return false }
}, `Ingresa un decimal no negativo (hasta ${escala} decimales y máximo ${max}).`).transform((v) => new Decimal(v).toFixed())
const entero = z.string().regex(/^\d+$/, 'Ingresa un entero no negativo.').refine((v) => new Decimal(v).lte('2147483647'), 'Máximo 2147483647.')
export function errorDocumento(tipo: string, numero: string): string | undefined {
  if (tipo === 'DNI') return /^\d{8}$/.test(numero) ? undefined : 'El DNI debe tener 8 dígitos.'
  if (tipo === 'RUC') {
    if (!/^(10|15|16|17|20)\d{9}$/.test(numero)) return 'El RUC debe tener 11 dígitos y un prefijo válido.'
    const suma = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2].reduce((s, peso, i) => s + Number(numero[i]) * peso, 0)
    const digito = 11 - suma % 11
    return Number(numero[10]) === (digito === 10 ? 0 : digito === 11 ? 1 : digito) ? undefined : 'El dígito verificador del RUC no es válido.'
  }
  return /^[A-Za-z0-9]{6,12}$/.test(numero) ? undefined : 'Usa entre 6 y 12 caracteres alfanuméricos.'
}
const campo = (clave: string, etiqueta: string, esquema: z.ZodType<string> = texto(), inicial = ''): CampoCatalogo => ({ clave, etiqueta, esquema, inicial })
const nombre = campo('nombre', 'Nombre / razón social', requerido())
const opciones = (clave: string, etiqueta: string, valores: [string, ...string[]]): CampoCatalogo => ({ clave, etiqueta, esquema: z.enum(valores), inicial: valores[0], tipo: 'opciones', opciones: valores })
const maestro = (clave: string, etiqueta: string, catalogo: string, obligatorio = true): CampoCatalogo => ({ clave, etiqueta, catalogo, tipo: 'maestro', esquema: obligatorio ? requerido() : texto(), inicial: '' })
const importe = (clave: string, etiqueta: string, esquema = decimal()): CampoCatalogo => ({ ...campo(clave, etiqueta, esquema, '0'), tipo: 'decimal' })
const contacto = [campo('direccion', 'Dirección', texto(250)), campo('telefono', 'Teléfono', texto(30)), campo('email', 'Correo electrónico', texto(254).refine((v) => !v || z.string().email().safeParse(v).success, 'Ingresa un correo válido.'))]
const identidad = [opciones('tipoDocumento', 'Tipo de documento', ['DNI', 'RUC', 'CE', 'PASAPORTE']), campo('documento', 'Número de documento', requerido(12)), nombre]
const socio = [...identidad, campo('nombreComercial', 'Nombre comercial'), ...contacto, campo('diasCredito', 'Días de crédito', entero, '0')]

function definir(id: string, titulo: string, singular: string, prefijo: string, campos: CampoCatalogo[], columnas: string[], extras: Partial<Pick<DefinicionCatalogo, 'unico' | 'unicos' | 'filtros'>> = {}): DefinicionCatalogo {
  const forma: Record<string, z.ZodType<string>> = { codigo: requerido(50), activo: z.enum(['true', 'false']) }
  campos.forEach((c) => { forma[c.clave] = c.esquema })
  const esquema = z.object(forma).superRefine((v, ctx) => {
    const mensaje = v.documento ? errorDocumento(v.tipoDocumento, v.documento) : undefined
    if (mensaje) ctx.addIssue({ code: 'custom', path: ['documento'], message: mensaje })
    if (v.serie) {
      if (!/^[A-Z0-9]{4}$/.test(v.serie)) ctx.addIssue({ code: 'custom', path: ['serie'], message: 'Usa 4 letras mayúsculas o números.' })
      const prefijo = v.tipoDocumento === 'BOLETA' ? 'B' : v.tipoDocumento === 'FACTURA' ? 'F' : ''
      if (prefijo && !v.serie.startsWith(prefijo)) ctx.addIssue({ code: 'custom', path: ['serie'], message: `La serie debe empezar con ${prefijo}.` })
    }
  })
  return { id, titulo, singular, prefijo, campos, columnas: ['codigo', ...columnas], filtros: ['activo', ...campos.filter((c) => c.tipo === 'maestro' || c.tipo === 'opciones').map((c) => c.clave)], busqueda: ['codigo', ...campos.map((c) => c.clave)], unicos: ['codigo', ...(campos.some((c) => c.clave === 'documento') ? ['documento'] : []), ...(campos.some((c) => c.clave === 'ruc') ? ['ruc'] : [])], esquema, ...extras }
}

// Un catálogo o campo nuevo se declara únicamente aquí.
export const catalogos: DefinicionCatalogo[] = [
  definir('clientes', 'Clientes', 'Cliente', 'CLI', [...socio, importe('limiteCredito', 'Límite de crédito S/', decimal(2, '999999999999'))], ['nombre', 'documento', 'telefono']),
  definir('proveedores', 'Proveedores', 'Proveedor', 'PRV', socio.map((c) => c.clave === 'tipoDocumento' ? { ...c, inicial: 'RUC' } : c).concat(campo('contacto', 'Persona de contacto')), ['nombre', 'documento', 'contacto']),
  definir('productos', 'Productos', 'Producto', 'PRD', [campo('sku', 'SKU', requerido(50).regex(/^[A-Z0-9][A-Z0-9_.-]*$/, 'Usa mayúsculas, números, punto, guion o guion bajo.')), nombre, campo('codigoBarras', 'Código de barras', texto(50)), campo('descripcion', 'Descripción', texto(1000)), maestro('categoriaId', 'Categoría', 'categorias'), maestro('marcaId', 'Marca', 'marcas', false), maestro('unidadMedidaId', 'Unidad de medida', 'unidades-medida'), maestro('impuestoId', 'Impuesto', 'impuestos'), importe('precioVenta', 'Precio de venta S/ (sin IGV)'), importe('stockMinimo', 'Stock mínimo')], ['nombre', 'sku', 'categoriaId', 'precioVenta'], { unicos: ['codigo', 'sku'] }),
  definir('categorias', 'Categorías', 'Categoría', 'CAT', [nombre, campo('descripcion', 'Descripción', texto(500))], ['nombre', 'descripcion']),
  definir('marcas', 'Marcas', 'Marca', 'MAR', [nombre], ['nombre']),
  definir('unidades-medida', 'Unidades de medida', 'Unidad de medida', 'UND', [nombre, campo('simbolo', 'Símbolo', requerido(10))], ['nombre', 'simbolo']),
  definir('vendedores', 'Vendedores', 'Vendedor', 'VEN', [...identidad, ...contacto, maestro('sucursalId', 'Sucursal', 'sucursales'), importe('comisionPct', 'Comisión %', decimal(4, '100'))], ['nombre', 'documento', 'sucursalId', 'comisionPct']),
  definir('sucursales', 'Sucursales', 'Sucursal', 'SUC', [nombre, ...contacto.filter((c) => c.clave !== 'email')], ['nombre', 'direccion', 'telefono']),
  definir('almacenes', 'Almacenes', 'Almacén', 'ALM', [nombre, maestro('sucursalId', 'Sucursal', 'sucursales'), opciones('principal', 'Almacén principal', ['false', 'true'])], ['nombre', 'sucursalId', 'principal']),
  definir('formas-pago', 'Formas de pago', 'Forma de pago', 'PAG', [nombre, opciones('tipo', 'Tipo', ['EFECTIVO', 'TARJETA', 'TRANSFERENCIA', 'BILLETERA_DIGITAL', 'OTRO']), opciones('requiereReferencia', 'Requiere referencia', ['false', 'true']), campo('dias', 'Días de crédito', entero, '0')], ['nombre', 'tipo', 'dias']),
  definir('impuestos', 'Impuestos', 'Impuesto', 'IMP', [nombre, importe('tasa', 'Tasa %', decimal(4, '100'))], ['nombre', 'tasa']),
  definir('series-comprobante', 'Series de comprobantes', 'Serie de comprobante', 'SER', [nombre, opciones('tipoDocumento', 'Tipo de comprobante', ['BOLETA', 'FACTURA', 'ORDEN_VENTA', 'ORDEN_COMPRA', 'RECEPCION', 'AJUSTE', 'TRANSFERENCIA', 'COBRANZA']), campo('serie', 'Serie', requerido(4)), maestro('sucursalId', 'Sucursal', 'sucursales'), campo('correlativoActual', 'Correlativo actual', entero, '0')], ['nombre', 'serie', 'tipoDocumento', 'sucursalId'], { unicos: ['codigo', 'serie'] }),
  definir('empresa', 'Empresa', 'Empresa', 'EMP', [nombre, campo('ruc', 'RUC', requerido(11).refine((v) => !errorDocumento('RUC', v), 'Ingresa un RUC válido.')), campo('nombreComercial', 'Nombre comercial'), ...contacto], ['nombre', 'ruc', 'direccion'], { unico: true }),
]
export function definicion(id: string): DefinicionCatalogo {
  const resultado = catalogos.find((c) => c.id === id)
  if (!resultado) throw new Error('Catálogo desconocido.')
  return resultado
}
export function valoresIniciales(def: DefinicionCatalogo): Record<string, string> {
  return Object.fromEntries([['codigo', ''], ['activo', 'true'], ...def.campos.map((c) => [c.clave, c.inicial ?? ''])])
}
