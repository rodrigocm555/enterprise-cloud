import { flexRender, getCoreRowModel, useReactTable, type ColumnDef, type SortingState } from '@tanstack/react-table'
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from './primitives/button'
import { EmptyState, Skeleton } from './States'

interface Props<T> {
  data: T[]; columns: ColumnDef<T>[]; total: number; page: number; pageSize: number
  sorting: SortingState; onSorting: (sorting: SortingState) => void
   onPage: (page: number) => void; onPageSize: (size: number) => void; loading?: boolean; filtered?: boolean; onClear?: () => void
}
export function DataTable<T extends { id: string }>({ data, columns, total, page, pageSize, sorting, onSorting, onPage, onPageSize, loading, filtered, onClear }: Props<T>) {
  const table = useReactTable({ data, columns, getCoreRowModel: getCoreRowModel(), getRowId: (row) => row.id, manualPagination: true, manualSorting: true, rowCount: total,
    state: { sorting, pagination: { pageIndex: page - 1, pageSize } },
    onSortingChange: (updater) => onSorting(typeof updater === 'function' ? updater(sorting) : updater),
  })
  const pages = Math.max(1, Math.ceil(total / pageSize))
  return <div aria-busy={loading}>
    <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="border-y bg-background text-xs text-muted">{table.getHeaderGroups().map((group) => <tr key={group.id}>{group.headers.map((header) => <th key={header.id} className="px-5 py-3 font-medium">{header.isPlaceholder ? null : header.column.getCanSort() ? <button className="flex items-center gap-2" onClick={header.column.getToggleSortingHandler()} aria-label={`Ordenar por ${String(header.column.columnDef.header)}`}>
      {flexRender(header.column.columnDef.header, header.getContext())}{header.column.getIsSorted() === 'asc' ? <ArrowUp size={14} /> : header.column.getIsSorted() === 'desc' ? <ArrowDown size={14} /> : <ArrowUpDown size={14} />}
    </button> : flexRender(header.column.columnDef.header, header.getContext())}</th>)}</tr>)}</thead>
      <tbody>{loading ? Array.from({ length: 5 }, (_, i) => <tr key={i}>{columns.map((_, j) => <td className="px-5 py-4" key={j}><Skeleton className="h-5 w-24" /></td>)}</tr>) : table.getRowModel().rows.map((row) => <tr key={row.id} className="border-b last:border-0 hover:bg-background/70">{row.getVisibleCells().map((cell) => <td key={cell.id} className="px-5 py-3">{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>)}</tr>)}</tbody>
    </table></div>
    {!loading && data.length === 0 && <EmptyState title={filtered ? 'No encontramos resultados' : 'Aún no hay registros'} description={filtered ? 'Prueba con otra búsqueda o cambia los filtros.' : 'Usa el botón de nuevo registro para comenzar.'} />}
    {!loading && data.length === 0 && onClear && <div className="pb-5 text-center"><Button variant="outline" onClick={onClear}>Limpiar filtros</Button></div>}
    <div className="flex flex-wrap items-center justify-between gap-4 border-t px-5 py-4 text-xs text-muted"><p>{total === 0 ? '0 registros' : `${Math.min((page - 1) * pageSize + 1, total)}–${Math.min(page * pageSize, total)} de ${total} registros`}</p><div className="flex items-center gap-3"><label htmlFor="page-size" className="text-xs">Filas</label><select id="page-size" className="h-8 w-20" value={pageSize} onChange={(event) => onPageSize(Number(event.target.value))}>{[10, 25, 50].map((size) => <option key={size}>{size}</option>)}</select><span>Página {page} de {pages}</span><Button variant="outline" size="icon" disabled={page <= 1 || loading} aria-label="Primera página" onClick={() => onPage(1)}>«</Button><Button variant="outline" size="icon" disabled={page <= 1 || loading} aria-label="Página anterior" onClick={() => onPage(page - 1)}><ChevronLeft size={16} /></Button><Button variant="outline" size="icon" disabled={page >= pages || loading} aria-label="Página siguiente" onClick={() => onPage(page + 1)}><ChevronRight size={16} /></Button><Button variant="outline" size="icon" disabled={page >= pages || loading} aria-label="Última página" onClick={() => onPage(pages)}>»</Button></div></div>
  </div>
}
