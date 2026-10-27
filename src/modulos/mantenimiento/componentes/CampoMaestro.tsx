import { useQuery } from '@tanstack/react-query'
import { SelectorModal } from '@/compartido/ui/SelectorModal'
import { todosCatalogo } from '../servicio'
import type { RegistroCatalogo } from '../tipos'

export function CampoMaestro({ catalogo, etiqueta, valor, alCambiar, error, ocupado }: { catalogo: string; etiqueta: string; valor: string; alCambiar: (id: string) => void; error?: string; ocupado?: boolean }) {
  const consulta = useQuery({ queryKey: ['mantenimiento', catalogo, 'relaciones'], queryFn: () => todosCatalogo(catalogo) })
  return <div>{consulta.error && <p role="alert" className="field-error">{consulta.error.message}</p>}<SelectorModal<RegistroCatalogo> entidad={etiqueta} modulo="mantenimiento" coleccion={catalogo} valor={consulta.data?.find((r) => r.id === valor) ?? null} alCambiar={(r) => alCambiar(r?.id ?? '')} error={error} deshabilitado={ocupado || consulta.isPending || !!consulta.error} buscar={async (busqueda) => {
    const termino = busqueda.trim().toLocaleLowerCase('es-PE')
    return (await todosCatalogo(catalogo)).filter((r) => r.activo && ['codigo', 'nombre', 'documento', 'ruc', 'sku'].some((c) => String(r[c] ?? '').toLocaleLowerCase('es-PE').includes(termino)))
  }} columnas={[{ key: 'codigo', label: 'Código', render: (r) => r.codigo }, { key: 'nombre', label: 'Nombre', render: (r) => r.nombre }, { key: 'documento', label: 'Documento / SKU', render: (r) => r.documento || r.ruc || r.sku || '—' }]} /></div>
}
