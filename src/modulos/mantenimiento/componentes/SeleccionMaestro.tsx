import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { SelectorModal } from '@/compartido/ui/SelectorModal'
import { definicion } from '../definiciones'
import { reservarCodigo, todosCatalogo } from '../servicio'
import type { RegistroCatalogo } from '../tipos'
import { EditorCatalogo } from './EditorCatalogo'

export function SeleccionMaestro({ catalogo, valor, alCambiar, etiqueta, filtro, adicional }: { catalogo: string; valor: string; alCambiar: (id: string, registro?: RegistroCatalogo) => void; etiqueta?: string; filtro?: (r: RegistroCatalogo) => boolean; adicional?: (r: RegistroCatalogo) => string }) {
  const [codigo, setCodigo] = useState<string | null>(null)
  const [error, setError] = useState('')
  const consulta = useQuery({ queryKey: ['mantenimiento', catalogo, 'seleccion'], queryFn: () => todosCatalogo(catalogo) })
  const def = definicion(catalogo)
  return <><SelectorModal entidad={etiqueta ?? def.singular} modulo="mantenimiento" coleccion={catalogo} valor={consulta.data?.find((r) => r.id === valor) ?? null} alCambiar={(r) => alCambiar(r?.id ?? '', r ?? undefined)} buscar={async (q) => (await todosCatalogo(catalogo)).filter((r) => r.activo && (!filtro || filtro(r)) && Object.values(r).some((v) => String(v).toLowerCase().includes(q.toLowerCase())))} columnas={[{ key: 'codigo', label: 'Código / SKU', render: (r) => String(r.sku ?? r.codigo) }, { key: 'nombre', label: 'Nombre', render: (r) => r.nombre }, { key: 'documento', label: adicional ? 'Disponible' : 'Documento', render: (r) => adicional ? adicional(r) : String(r.documento ?? '') }]} error={consulta.error?.message ?? error} alCrear={() => { void reservarCodigo(catalogo).then(setCodigo).catch((e: Error) => setError(e.message)) }} />
    {codigo && <EditorCatalogo def={def} codigo={codigo} alCerrar={() => setCodigo(null)} alGuardar={(r) => { alCambiar(r.id, r); setCodigo(null); void consulta.refetch() }} />}</>
}
