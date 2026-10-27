import { useState, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import type { ColumnDef, SortingState } from '@tanstack/react-table'
import { SeleccionMaestro, todosCatalogo } from '@/modulos/mantenimiento'
import { Decimal } from '@/compartido/utilidades/formato'
import { DataTable } from './DataTable'
import { ErrorState } from './States'
export interface ColumnaLocal<T> { clave: string; titulo: string; valor: (r: T) => string; render?: (r: T) => ReactNode; decimal?: boolean }
function FiltroAlmacen({ valor, cambiar }: { valor: string; cambiar: (nombre: string) => void }) {
  const q = useQuery({ queryKey: ['mantenimiento', 'almacenes', 'filtro-local'], queryFn: () => todosCatalogo('almacenes') })
  return <div className="min-w-52"><SeleccionMaestro catalogo="almacenes" etiqueta="Almacén (vacío: todos)" valor={q.data?.find((r) => r.nombre === valor)?.id ?? ''} alCambiar={(_, registro) => cambiar(registro?.nombre ?? '')} /></div>
}
export function ListaLocal<T extends { id: string }>({ filas, columnas, cargando, error, fecha = false, filtros = [] }: { filas: T[]; columnas: ColumnaLocal<T>[]; cargando?: boolean; error?: Error | null; fecha?: boolean; filtros?: { etiqueta: string; valor: (r: T) => string }[] }) {
  const [busqueda, setBusqueda] = useState(''), [dia, setDia] = useState(''), [seleccion, setSeleccion] = useState<Record<string, string>>({})
  const [pagina, setPagina] = useState(1), [tamano, setTamano] = useState(10), [orden, setOrden] = useState<SortingState>([])
  if (error) return <ErrorState message={error.message} />
  const datos = filas.filter((r) => columnas.some((c) => c.valor(r).toLowerCase().includes(busqueda.toLowerCase())) && (!dia || columnas.find((c) => c.clave === 'fecha')?.valor(r).startsWith(dia)) && filtros.every((f) => !seleccion[f.etiqueta] || f.valor(r) === seleccion[f.etiqueta]))
  const criterio = columnas.find((c) => c.clave === orden[0]?.id)
  if (criterio) datos.sort((a, b) => (criterio.decimal ? new Decimal(criterio.valor(a)).cmp(criterio.valor(b)) : criterio.valor(a).localeCompare(criterio.valor(b), 'es-PE', { numeric: true })) * (orden[0].desc ? -1 : 1))
  const actual = Math.min(pagina, Math.max(1, Math.ceil(datos.length / tamano)))
  const defs: ColumnDef<T>[] = columnas.map((c) => ({ id: c.clave, accessorFn: c.valor, header: c.titulo, cell: ({ row }) => c.render ? c.render(row.original) : c.valor(row.original), enableSorting: c.clave !== 'acciones' }))
  const seleccionar = (etiqueta: string, valor: string) => { setSeleccion({ ...seleccion, [etiqueta]: valor }); setPagina(1) }
  return <div className="card overflow-hidden"><div className="flex flex-wrap items-end gap-3 p-4">
    <input className="max-w-sm" aria-label="Buscar documentos o productos" placeholder="Buscar por número, producto o tercero…" value={busqueda} onChange={(e) => { setBusqueda(e.target.value); setPagina(1) }} />
    {fecha && <input className="max-w-44" aria-label="Filtrar fecha" type="date" value={dia} onChange={(e) => { setDia(e.target.value); setPagina(1) }} />}
    {filtros.map((f) => f.etiqueta === 'Almacén' ? <FiltroAlmacen key={f.etiqueta} valor={seleccion[f.etiqueta] ?? ''} cambiar={(v) => seleccionar(f.etiqueta, v)} /> : <select key={f.etiqueta} className="max-w-52" aria-label={f.etiqueta} value={seleccion[f.etiqueta] ?? ''} onChange={(e) => seleccionar(f.etiqueta, e.target.value)}><option value="">{f.etiqueta}: todos</option>{[...new Set(filas.map(f.valor))].filter(Boolean).map((v) => <option key={v}>{v}</option>)}</select>)}
  </div><DataTable data={datos.slice((actual - 1) * tamano, actual * tamano)} columns={defs} total={datos.length} page={actual} pageSize={tamano} sorting={orden} onSorting={setOrden} onPage={setPagina} onPageSize={(n) => { setTamano(n); setPagina(1) }} loading={cargando} filtered={!!busqueda || !!dia || Object.values(seleccion).some(Boolean)} /></div>
}
