import { useState } from 'react'
import { useQueries, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ColumnDef, SortingState } from '@tanstack/react-table'
import { Plus, Pencil, ArrowLeft, Download, Upload } from 'lucide-react'
import { DataTable } from '@/compartido/ui/DataTable'
import { StatusBadge } from '@/compartido/ui/StatusBadge'
import { Button } from '@/compartido/ui/primitives/button'
import { ErrorState, LoadingState } from '@/compartido/ui/States'
import { exportarArchivo } from '@/compartido/importar-exportar'
import { catalogos, definicion } from '../definiciones'
import { cambiarEstado, reservarCodigo, todosCatalogo } from '../servicio'
import { repositorioCatalogo } from '../repositorio'
import type { RegistroCatalogo } from '../tipos'
import { EditorCatalogo } from '../componentes/EditorCatalogo'
import { CampoMaestro } from '../componentes/CampoMaestro'
import { ImportadorCatalogo } from '../componentes/ImportadorCatalogo'
import { DemoEmpresa } from '../componentes/DemoEmpresa'

function ListaCatalogo({ id, alVolver }: { id: string; alVolver: () => void }) {
  const def = definicion(id)
  const cliente = useQueryClient()
  const [busqueda, setBusqueda] = useState('')
  const [filtros, setFiltros] = useState<Record<string, string>>({ activo: 'true' })
  const [pagina, setPagina] = useState(1)
  const [tamano, setTamano] = useState(10)
  const [orden, setOrden] = useState<SortingState>([{ id: 'codigo', desc: false }])
  const [editor, setEditor] = useState<{ codigo: string; registro?: RegistroCatalogo } | null>(null)
  const [importar, setImportar] = useState(false)
  const [aviso, setAviso] = useState('')
  const [error, setError] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const relaciones = useQueries({ queries: def.campos.filter((c) => c.catalogo).map((c) => ({ queryKey: ['mantenimiento', c.catalogo!, 'relaciones'], queryFn: () => todosCatalogo(c.catalogo!) })) })
  const camposRelacion = def.campos.filter((c) => c.catalogo)
  const filtrosRepo = Object.fromEntries(Object.entries(filtros).filter(([, v]) => v !== '').map(([k, v]) => [k, k === 'activo' ? v === 'true' : v]))
  const parametros = { busqueda, filtros: filtrosRepo, pagina, tamano, orden: orden[0] ? { campo: orden[0].id, direccion: orden[0].desc ? 'desc' as const : 'asc' as const } : undefined }
  const consulta = useQuery({ queryKey: ['mantenimiento', id, parametros], queryFn: () => repositorioCatalogo(id).listar(parametros) })
  const total = useQuery({ queryKey: ['mantenimiento', id, 'contador'], queryFn: () => repositorioCatalogo(id).contar() })
  const ejecutar = async (accion: () => Promise<void>) => {
    if (ocupado) return
    setOcupado(true); setError('')
    try { await accion() } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo completar la operación.') } finally { setOcupado(false) }
  }
  const textoCelda = (fila: RegistroCatalogo, clave: string) => {
    const indice = camposRelacion.findIndex((c) => c.clave === clave)
    return indice >= 0 ? relaciones[indice].data?.find((r) => r.id === fila[clave])?.nombre ?? (fila[clave] ? 'No disponible' : '—') : String(fila[clave] ?? '—')
  }
  const columnas: ColumnDef<RegistroCatalogo>[] = [...def.columnas.map((clave): ColumnDef<RegistroCatalogo> => ({ accessorKey: clave, header: clave === 'codigo' ? 'Código' : def.campos.find((c) => c.clave === clave)?.etiqueta ?? clave, cell: ({ row }) => textoCelda(row.original, clave) })),
    { accessorKey: 'activo', header: 'Estado', cell: ({ row }) => <StatusBadge active={row.original.activo} /> },
    { id: 'acciones', header: 'Acciones', enableSorting: false, cell: ({ row }) => row.original.protegido ? <span className="text-xs text-muted">Protegido</span> : <div className="flex gap-2"><Button variant="ghost" size="icon" aria-label={`Editar ${row.original.nombre}`} disabled={ocupado} onClick={() => setEditor({ codigo: row.original.codigo, registro: row.original })}><Pencil size={16} /></Button><Button variant="ghost" disabled={ocupado} onClick={() => { void ejecutar(async () => { await cambiarEstado(id, row.original.id); setAviso('Estado actualizado.'); setPagina(1) }) }}>{row.original.activo ? 'Desactivar' : 'Activar'}</Button></div> },
  ]
  const limpiar = () => { setBusqueda(''); setFiltros({ activo: '' }); setPagina(1) }
  return <div className="space-y-5"><Button variant="ghost" onClick={alVolver}><ArrowLeft size={16} />Todos los catálogos</Button><div className="flex flex-wrap items-start justify-between gap-4"><div><h2 className="text-2xl font-semibold">{def.titulo} <span className="text-muted">({total.data ?? '…'})</span></h2><p className="mt-1 text-sm text-muted">Administra tus maestros y sus estados.</p></div><div className="flex flex-wrap gap-2"><Button variant="outline" disabled={ocupado} onClick={() => setImportar(true)}><Upload size={16} />Importar</Button>{(['csv', 'xlsx'] as const).map((formato) => <Button key={formato} variant="outline" disabled={ocupado} onClick={() => { void ejecutar(async () => {
    const filas = await todosCatalogo(id)
    const claves = ['codigo', ...def.campos.map((c) => c.clave), 'activo']
    const datos = filas.map((f) => Object.fromEntries(claves.map((c) => {
      const indice = camposRelacion.findIndex((campo) => campo.clave === c)
      return [c, indice >= 0 ? relaciones[indice].data?.find((r) => r.id === f[c])?.codigo ?? String(f[c] ?? '') : String(f[c] ?? '')]
    })))
    await exportarArchivo(formato, def.id, claves, datos); setAviso(`Exportación ${formato.toUpperCase()} descargada (${filas.length} registros).`)
  }) }}><Download size={16} />{formato === 'csv' ? 'CSV' : 'Excel'}</Button>)}<Button disabled={ocupado || (def.unico && total.data !== 0)} onClick={() => { void ejecutar(async () => { setEditor({ codigo: await reservarCodigo(id) }) }) }}><Plus size={16} />Nuevo</Button></div></div>
    {aviso && <p role="status" className="rounded-lg bg-[var(--success-bg)] p-3 text-sm text-[var(--success-text)]">{aviso}</p>}{error && <ErrorState message={error} />}
    <section className="card"><div className="grid gap-4 p-5 md:grid-cols-3"><div className="field"><label htmlFor="buscar-catalogo">Buscar</label><input id="buscar-catalogo" value={busqueda} placeholder="Código, nombre, documento o SKU…" onChange={(e) => { setBusqueda(e.target.value); setPagina(1) }} /></div>
      {def.filtros.map((clave) => { const c = def.campos.find((c) => c.clave === clave); return c?.catalogo ? <CampoMaestro key={clave} catalogo={c.catalogo} etiqueta={`Filtrar ${c.etiqueta.toLowerCase()}`} valor={filtros[clave] ?? ''} alCambiar={(v) => { setFiltros({ ...filtros, [clave]: v }); setPagina(1) }} /> : <div className="field" key={clave}><label htmlFor={`filtro-${clave}`}>{c?.etiqueta ?? 'Estado'}</label><select id={`filtro-${clave}`} value={filtros[clave] ?? ''} onChange={(e) => { setFiltros({ ...filtros, [clave]: e.target.value }); setPagina(1) }}><option value="">Todos</option>{(clave === 'activo' ? ['true', 'false'] : c?.opciones ?? []).map((o) => <option key={o} value={o}>{clave === 'activo' ? o === 'true' ? 'Activos' : 'Inactivos' : o}</option>)}</select></div> })}
    </div>{consulta.error ? <ErrorState message={consulta.error.message} retry={() => { void consulta.refetch() }} /> : <DataTable data={consulta.data?.datos ?? []} columns={columnas} total={consulta.data?.total ?? 0} page={pagina} pageSize={tamano} sorting={orden} onSorting={(v) => { setOrden(v); setPagina(1) }} onPage={setPagina} onPageSize={(v) => { setTamano(v); setPagina(1) }} loading={consulta.isPending} filtered={!!busqueda || Object.values(filtros).some(Boolean)} onClear={limpiar} />}</section>
    {editor && <EditorCatalogo def={def} registro={editor.registro} codigo={editor.codigo} alCerrar={() => setEditor(null)} alGuardar={() => { setEditor(null); setAviso('Catálogo actualizado. Registro guardado correctamente.'); setPagina(1); void cliente.invalidateQueries({ queryKey: ['mantenimiento', id] }) }} />}
    {importar && <ImportadorCatalogo def={def} alCerrar={() => setImportar(false)} alImportar={setAviso} />}
    {id === 'empresa' && <DemoEmpresa />}
  </div>
}

export function MantenimientoPage() {
  const [seleccion, setSeleccion] = useState<string | null>(null)
  const consultas = useQueries({ queries: catalogos.map((c) => ({ queryKey: ['mantenimiento', c.id, 'contador'], queryFn: () => repositorioCatalogo(c.id).contar() })) })
  if (seleccion) return <ListaCatalogo key={seleccion} id={seleccion} alVolver={() => setSeleccion(null)} />
  return <div className="space-y-6"><div><h1 className="text-2xl font-semibold">Mantenimiento</h1><p className="mt-2 text-muted">Catálogos de tu empresa · {catalogos.length} catálogos disponibles</p></div>{consultas.some((c) => c.isPending) && <LoadingState />}<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{catalogos.map((c, i) => <button key={c.id} className="card p-5 text-left transition hover:border-primary hover:bg-primary/5" onClick={() => setSeleccion(c.id)}><span className="text-lg font-semibold">{c.titulo}</span><span className="mt-2 block text-sm text-muted">{consultas[i].error ? 'Error al leer · abrir para reintentar' : `${consultas[i].data ?? '…'} registros`} · Administrar →</span></button>)}</div></div>
}
