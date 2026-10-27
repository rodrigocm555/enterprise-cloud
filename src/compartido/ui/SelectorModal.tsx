import * as Dialog from '@radix-ui/react-dialog'
import { useQuery } from '@tanstack/react-query'
import { useId, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Search, X } from 'lucide-react'
import { cn } from '@/compartido/utilidades/clases'
import { Button } from './primitives/button'
import { EmptyState, ErrorState, LoadingState } from './States'

export interface OpcionSelector { id: string; codigo?: string; nombre: string }
export interface SelectorColumn<T> { key: string; label: string; render: (item: T) => ReactNode; numeric?: boolean }
interface Props<T extends OpcionSelector> {
  entidad: string; modulo: string; coleccion: string; valor: T | null
  alCambiar: (valor: T | null) => void; buscar: (busqueda: string) => Promise<T[]>
  columnas: SelectorColumn<T>[]; error?: string; deshabilitado?: boolean
  alCrear?: () => void
}
export function SelectorModal<T extends OpcionSelector>({ entidad, modulo, coleccion, valor, alCambiar, buscar, columnas, error, deshabilitado, alCrear }: Props<T>) {
  const id = useId()
  const [abierto, setAbierto] = useState(false)
  const [busqueda, setBusqueda] = useState('')
  const [pagina, setPagina] = useState(1)
  const [activo, setActivo] = useState(0)
  const consulta = useQuery({ queryKey: [modulo, coleccion, 'selector', busqueda], queryFn: () => buscar(busqueda), enabled: abierto })
  const todas = consulta.data ?? []
  const paginas = Math.max(1, Math.ceil(todas.length / 5))
  const actual = Math.min(pagina, paginas)
  const filas = todas.slice((actual - 1) * 5, actual * 5)
  const indice = Math.min(activo, Math.max(0, filas.length - 1))
  const elegir = (fila: T) => { alCambiar(fila); setAbierto(false) }
  const abrir = () => { setBusqueda(''); setPagina(1); setActivo(0); setAbierto(true) }
  const teclado = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const siguiente = indice + (e.key === 'ArrowDown' ? 1 : -1)
      if (siguiente >= filas.length && actual < paginas) { setPagina(actual + 1); setActivo(0) }
      else if (siguiente < 0 && actual > 1) { setPagina(actual - 1); setActivo(4) }
      else setActivo(Math.max(0, Math.min(filas.length - 1, siguiente)))
    } else if (e.key === 'Enter') { e.preventDefault(); if (filas[indice]) elegir(filas[indice]) }
  }
  return <div className="field"><label htmlFor={id}>{entidad}</label><div className="flex gap-2"><input id={id} readOnly disabled={deshabilitado} onClick={abrir} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrir() } }} value={valor ? [valor.codigo, valor.nombre].filter(Boolean).join(' · ') : ''} placeholder="Seleccionar…" aria-invalid={!!error} /><Button type="button" variant="outline" disabled={deshabilitado} onClick={abrir}><Search size={16} />{valor ? 'Cambiar selección' : 'Elegir'}</Button>{valor && <Button type="button" variant="ghost" size="icon" disabled={deshabilitado} aria-label={`Quitar ${entidad}`} onClick={() => alCambiar(null)}><X size={16} /></Button>}</div>{error && <p role="alert" className="field-error">{error}</p>}
    <Dialog.Root open={abierto} onOpenChange={setAbierto}><Dialog.Portal><Dialog.Overlay className="fixed inset-0 z-[60] bg-sidebar/40" /><Dialog.Content className="fixed left-1/2 top-1/2 z-[70] flex max-h-[85vh] w-[calc(100%-2rem)] max-w-4xl -translate-x-1/2 -translate-y-1/2 flex-col rounded-xl border bg-surface shadow-2xl">
      <div className="flex justify-between border-b p-5"><div><Dialog.Title className="text-xl font-semibold">Seleccionar {entidad.toLowerCase()}</Dialog.Title><Dialog.Description className="mt-1 text-sm text-muted">Busca por código, nombre o documento. Elige con clic o flechas y Enter.</Dialog.Description></div><Dialog.Close asChild><Button type="button" variant="ghost" size="icon" aria-label="Cerrar selector"><X size={18} /></Button></Dialog.Close></div>
      <div className="flex gap-3 p-5"><input aria-label={`Buscar ${entidad}`} value={busqueda} onChange={(e) => { setBusqueda(e.target.value); setPagina(1); setActivo(0) }} onKeyDown={teclado} placeholder="Buscar desde la primera letra…" maxLength={100} />{alCrear && <Button type="button" onClick={() => { setAbierto(false); alCrear() }}>Crear nuevo</Button>}</div>
      <div className="min-h-48 overflow-auto px-5 pb-5">{consulta.isPending ? <LoadingState /> : consulta.error ? <ErrorState message={consulta.error.message} retry={() => { void consulta.refetch() }} /> : filas.length === 0 ? <EmptyState title="Sin resultados" description="Cambia la búsqueda o registra el maestro en Mantenimiento." /> : <table className="w-full text-left text-sm"><thead><tr>{columnas.map((c) => <th key={c.key} className="p-3">{c.label}</th>)}</tr></thead><tbody onKeyDown={teclado}>{filas.map((fila, i) => <tr key={fila.id} tabIndex={i === indice ? 0 : -1} aria-selected={i === indice} onFocus={() => setActivo(i)} onClick={() => elegir(fila)} className={cn('cursor-pointer border-b hover:bg-background', i === indice && 'bg-primary/10')}>{columnas.map((c) => <td key={c.key} className={cn('p-3', c.numeric && 'text-right')}>{c.render(fila)}</td>)}</tr>)}</tbody></table>}</div>
      <div className="flex items-center justify-between gap-3 border-t p-4 text-sm"><span>{todas.length} resultados · Página {actual} de {paginas} · 5 por página</span><div className="flex gap-2"><Button type="button" variant="outline" disabled={actual <= 1} onClick={() => { setPagina(actual - 1); setActivo(0) }}>Anterior</Button><Button type="button" variant="outline" disabled={actual >= paginas} onClick={() => { setPagina(actual + 1); setActivo(0) }}>Siguiente</Button></div></div>
    </Dialog.Content></Dialog.Portal></Dialog.Root>
  </div>
}
