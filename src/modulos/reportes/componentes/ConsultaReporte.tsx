import { lazy, Suspense, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import type { ColumnDef, SortingState } from '@tanstack/react-table'
import { DataTable } from '@/compartido/ui/DataTable'
import { ErrorState, EmptyState } from '@/compartido/ui/States'
import { Button } from '@/compartido/ui/primitives/button'
import { SeleccionMaestro } from '@/modulos/mantenimiento'
import { hoyLima } from '@/compartido/utilidades/documentos'
import { Decimal, moneda } from '@/compartido/utilidades/formato'
import { exportarArchivo } from '@/compartido/importar-exportar'
import { consultarReporte } from '../servicio'
import type { FilaReporte, FiltrosReporte, ReporteId } from '../tipos'
const Grafico = lazy(() => import('./GraficoReporte'))
export function ConsultaReporte({ reporte, titulo }: { reporte: ReporteId; titulo: string }) {
  const hoy = hoyLima()
  const [f, setFiltros] = useState<FiltrosReporte>({ desde: `${hoy.slice(0, 7)}-01`, hasta: new Date(Date.UTC(Number(hoy.slice(0, 4)), Number(hoy.slice(5, 7)), 0)).toISOString().slice(0, 10), clienteId: '', productoId: '', proveedorId: '', almacenId: '' })
  const [orden, setOrden] = useState<SortingState>([]), [pagina, setPagina] = useState(1), [tamano, setTamano] = useState(10), [exportando, setExportando] = useState(false), [error, setError] = useState('')
  const [nombres, setNombres] = useState<Record<string, string>>({})
  const q = useQuery({ queryKey: ['reportes', reporte, f], queryFn: () => consultarReporte(reporte, f) })
  const cambiar = (campo: keyof FiltrosReporte, valor: string) => { setFiltros({ ...f, [campo]: valor }); setPagina(1) }
  const cols = q.data?.columnas ?? [], criterio = cols.find((c) => c.clave === orden[0]?.id)
  const filas = [...q.data?.filas ?? []].sort((a, b) => criterio ? (criterio.numero ? new Decimal(a[criterio.clave]).cmp(b[criterio.clave]) : a[criterio.clave].localeCompare(b[criterio.clave], 'es-PE', { numeric: true })) * (orden[0].desc ? -1 : 1) : 0)
  const actual = Math.min(pagina, Math.max(1, Math.ceil(filas.length / tamano)))
  const columnas: ColumnDef<FilaReporte>[] = cols.map((c) => ({ id: c.clave, accessorKey: c.clave, header: c.titulo, cell: ({ row }) => c.dinero ? moneda(row.original[c.clave]) : row.original[c.clave] }))
  const exportar = async (formato: 'csv' | 'xlsx') => {
    setExportando(true); setError('')
    try {
      const datos = filas.map((r) => Object.fromEntries(cols.map((c) => [c.titulo, r[c.clave]])))
      datos.push(Object.fromEntries(cols.map((c, i) => [c.titulo, q.data?.totales[c.clave] ?? (i === 0 ? 'TOTALES' : '')])))
      await exportarArchivo(formato, `${reporte}_${f.desde}_${f.hasta}`, cols.map((c) => c.titulo), datos)
    } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo exportar.') } finally { setExportando(false) }
  }
  const importe = reporte === 'cuentas-cobrar' ? 'saldo' : reporte === 'stock-valorizado' ? 'valor' : reporte === 'ventas-producto' ? 'base' : 'total'
  const etiqueta = reporte === 'ventas-cliente' ? 'cliente' : reporte === 'ventas-producto' || reporte === 'stock-valorizado' ? 'producto' : reporte === 'cuentas-cobrar' ? 'tramo' : reporte === 'compras-proveedor' ? 'proveedor' : 'fecha'
  const grupos = new Map<string, Decimal>()
  filas.forEach((r) => grupos.set(r[etiqueta], (grupos.get(r[etiqueta]) ?? new Decimal(0)).plus(r[importe])))
  const grafico = [...grupos].sort((a, b) => b[1].cmp(a[1])).slice(0, 10).map(([nombre, valor]) => ({ nombre, valor: valor.toFixed(2) }))
  return <article className="reporte-imprimible space-y-5"><h2 className="text-xl font-semibold">{titulo}</h2>
    <div className="no-print grid gap-4 sm:grid-cols-2 xl:grid-cols-3 card p-4">
      <div className="field"><label htmlFor="reporte-desde">Desde</label><input id="reporte-desde" type="date" value={f.desde} onChange={(e) => cambiar('desde', e.target.value)} /></div>
      <div className="field"><label htmlFor="reporte-hasta">Hasta</label><input id="reporte-hasta" type="date" value={f.hasta} onChange={(e) => cambiar('hasta', e.target.value)} /></div>
      <SeleccionMaestro catalogo="almacenes" etiqueta="Almacén (vacío: todos)" valor={f.almacenId} alCambiar={(v, r) => { cambiar('almacenId', v); setNombres({ ...nombres, almacen: r ? `Almacén: ${r.nombre}` : '' }) }} />
      {['ventas-periodo', 'ventas-cliente', 'cuentas-cobrar'].includes(reporte) && <SeleccionMaestro catalogo="clientes" etiqueta="Cliente (vacío: todos)" valor={f.clienteId} alCambiar={(v, r) => { cambiar('clienteId', v); setNombres({ ...nombres, cliente: r ? `Cliente: ${r.nombre}` : '' }) }} />}
      {['ventas-producto', 'stock-valorizado'].includes(reporte) && <SeleccionMaestro catalogo="productos" etiqueta="Producto (vacío: todos)" valor={f.productoId} alCambiar={(v, r) => { cambiar('productoId', v); setNombres({ ...nombres, producto: r ? `Producto: ${r.nombre}` : '' }) }} />}
      {reporte === 'compras-proveedor' && <SeleccionMaestro catalogo="proveedores" etiqueta="Proveedor (vacío: todos)" valor={f.proveedorId} alCambiar={(v, r) => { cambiar('proveedorId', v); setNombres({ ...nombres, proveedor: r ? `Proveedor: ${r.nombre}` : '' }) }} />}
      <Button variant="outline" onClick={() => { setFiltros({ ...f, clienteId: '', productoId: '', proveedorId: '', almacenId: '' }); setNombres({}); setPagina(1) }}>Limpiar maestros</Button>
    </div>
    <p className="text-sm text-muted">Período: {f.desde} a {f.hasta}. {reporte === 'stock-valorizado' ? 'Saldo acumulado al cierre de Hasta; Desde no limita el saldo inicial. Incluye reversas para neutralizar anulaciones.' : reporte === 'cuentas-cobrar' ? `Emisiones del período; saldo actual y antigüedad al ${hoy} (Lima). Incluye vencimiento de hoy en Por vencer.` : reporte === 'compras-proveedor' ? 'Órdenes en PEN y avance de recepción; se excluye USD sin tipo de cambio.' : 'Importes netos de descuento; excluye comprobantes anulados.'}</p>
    <p className="text-sm text-muted">{Object.values(nombres).filter(Boolean).join(' · ') || 'Todos los maestros'}</p>
    <div className="grid gap-3 sm:grid-cols-3"><div className="card p-4">Filas<strong className="block text-xl">{filas.length}</strong></div>{cols.filter((c) => c.dinero && c.total).slice(-2).map((c) => <div className="card p-4" key={c.clave}>{c.titulo}<strong className="block text-xl">{moneda(q.data?.totales[c.clave] ?? '0')}</strong></div>)}</div>
    <div className="no-print flex flex-wrap gap-2"><Button disabled={exportando || !q.data || q.isFetching} onClick={() => void exportar('csv')}>Exportar CSV</Button><Button disabled={exportando || !q.data || q.isFetching} onClick={() => void exportar('xlsx')}>{exportando ? 'Exportando…' : 'Exportar Excel'}</Button><Button variant="outline" disabled={!q.data || q.isFetching} onClick={() => window.print()}>Imprimir</Button></div>
    {error && <p role="alert" className="field-error">{error}</p>}{q.error ? <ErrorState message={q.error.message} /> : <><div className="no-print card overflow-hidden"><DataTable data={filas.slice((actual - 1) * tamano, actual * tamano)} columns={columnas} total={filas.length} page={actual} pageSize={tamano} sorting={orden} onSorting={setOrden} onPage={setPagina} onPageSize={(v) => { setTamano(v); setPagina(1) }} loading={q.isPending} filtered /></div>
    {!q.isPending && !filas.length && <EmptyState title="Sin datos para este reporte" description="Registra operaciones o amplía el período y limpia los filtros de maestros." />}
    <div className="solo-print"><table><thead><tr>{cols.map((c) => <th key={c.clave}>{c.titulo}</th>)}</tr></thead><tbody>{filas.map((r) => <tr key={r.id}>{cols.map((c) => <td key={c.clave}>{c.dinero ? moneda(r[c.clave]) : r[c.clave]}</td>)}</tr>)}</tbody></table></div>
    <div className="card p-4"><h3 className="font-semibold">Totales del filtro completo</h3><div className="flex flex-wrap gap-5">{cols.filter((c) => c.total).map((c) => <p key={c.clave}>{c.titulo}: <strong>{c.dinero ? moneda(q.data?.totales[c.clave] ?? '0') : q.data?.totales[c.clave] ?? '0'}</strong></p>)}</div></div>
    {grafico.length > 0 && <div className="no-print card p-4"><h3>Importes por {etiqueta} · hasta 10 grupos principales</h3><Suspense fallback={<p>Cargando gráfico…</p>}><Grafico datos={grafico} /></Suspense></div>}</>}
  </article>
}
