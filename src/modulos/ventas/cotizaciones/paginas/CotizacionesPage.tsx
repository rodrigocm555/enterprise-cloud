import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { ListaLocal } from '@/compartido/ui/ListaLocal'
import { Button } from '@/compartido/ui/primitives/button'
import { OperacionModal } from '@/compartido/ui/OperacionModal'
import { AnularModal } from '@/compartido/ui/AnularModal'
import { moneda } from '@/compartido/utilidades/formato'
import { rutaModulo } from '@/app/navigation'
import { consultarCotizaciones, estadoCotizacion, cambiarEstadoCotizacion, generarOrdenCotizacion } from '../servicio'
import { FormularioCotizacion } from '../componentes/FormularioCotizacion'
import type { Cotizacion, EstadoCotizacion } from '../tipos'
const estados: EstadoCotizacion[] = ['BORRADOR', 'ENVIADA', 'ACEPTADA', 'PROCESADA', 'VENCIDA', 'ANULADA']
export function CotizacionesPage({ alVer }: { alVer: (numero: string) => void }) {
  const q = useQuery({ queryKey: ['ventas', 'cotizaciones'], queryFn: consultarCotizaciones, refetchInterval: 60000 })
  const [editar, setEditar] = useState<Cotizacion | 'nueva' | null>(null), [anular, setAnular] = useState(''), [aviso, setAviso] = useState('')
  const [accion, setAccion] = useState<{ numero: string; tipo: 'enviar' | 'aceptar' | 'rechazar' | 'generar' } | null>(null)
  const filas = (q.data ?? []).map((c) => ({ ...c, estado: estadoCotizacion(c) }))
  const cerrar = (numero: string) => { setEditar(null); setAccion(null); setAnular(''); setAviso(`Operación registrada: ${numero}`) }
  return <div className="space-y-4">
    <div className="flex flex-wrap justify-between gap-3"><p className="text-muted">Propuestas sin reserva de stock.</p><Button onClick={() => setEditar('nueva')}>Nueva cotización</Button></div>
    {aviso && <p role="status">{aviso}</p>}
    <div className="grid grid-cols-2 gap-2 lg:grid-cols-6">{estados.map((e) => <div className="card p-3 text-sm" key={e}>{e}<strong className="block text-xl">{filas.filter((c) => c.estado === e).length}</strong></div>)}</div>
    <ListaLocal filas={filas} cargando={q.isPending} error={q.error} fecha filtros={[{ etiqueta: 'Estado', valor: (c) => c.estado }]} columnas={[
      { clave: 'numero', titulo: 'Cotización', valor: (c) => c.numero },
      { clave: 'fecha', titulo: 'Fecha', valor: (c) => c.fecha.slice(0, 10) },
      { clave: 'cliente', titulo: 'Cliente / documento', valor: (c) => `${c.cliente} ${c.documentoCliente}` },
      { clave: 'vigencia', titulo: 'Válida hasta', valor: (c) => c.validaHasta.slice(0, 10) },
      { clave: 'total', titulo: 'Total', valor: (c) => c.total, decimal: true, render: (c) => c.moneda === 'PEN' ? moneda(c.total) : `US$ ${c.total}` },
      { clave: 'estado', titulo: 'Estado', valor: (c) => c.estado },
      { clave: 'orden', titulo: 'Orden vinculada', valor: (c) => c.ordenNumero ?? '—', render: (c) => c.ordenNumero ? <Link className="text-primary underline" to={`${rutaModulo('ventas')}/${c.ordenNumero}`}>{c.ordenNumero}</Link> : '—' },
      { clave: 'acciones', titulo: 'Acciones', valor: () => '', render: (c) => <div className="flex flex-wrap gap-1">
        <Button variant="ghost" onClick={() => alVer(c.numero)}>Ver</Button>
        {c.estado === 'BORRADOR' && <><Button variant="ghost" onClick={() => setEditar(c)}>Editar</Button><Button variant="outline" onClick={() => setAccion({ numero: c.numero, tipo: 'enviar' })}>Enviar</Button></>}
        {c.estado === 'ENVIADA' && <Button onClick={() => setAccion({ numero: c.numero, tipo: 'aceptar' })}>Aceptó</Button>}
        {['ENVIADA', 'ACEPTADA'].includes(c.estado) && <Button variant="ghost" onClick={() => setAccion({ numero: c.numero, tipo: 'rechazar' })}>No aceptó</Button>}
        {c.estado === 'ACEPTADA' && <Button onClick={() => setAccion({ numero: c.numero, tipo: 'generar' })}>Generar orden de venta</Button>}
        {!['ANULADA', 'PROCESADA'].includes(c.estado) && <Button variant="ghost" onClick={() => setAnular(c.numero)}>Anular</Button>}
      </div> },
    ]} />
    {editar && <FormularioCotizacion actual={editar === 'nueva' ? undefined : editar} alCerrar={() => setEditar(null)} alGuardar={cerrar} />}
    {accion && <OperacionModal titulo={`${accion.numero}: ${accion.tipo}`} resumen={accion.tipo === 'generar' ? 'Se creará una OV CONFIRMADA sin mover stock, validando disponibilidad. El vínculo será atómico.' : 'Confirma el cambio de estado. Enviar registra el estado local; no envía correos.'} ejecutar={() => accion.tipo === 'generar' ? generarOrdenCotizacion(accion.numero) : cambiarEstadoCotizacion(accion.numero, accion.tipo)} alCerrar={() => setAccion(null)} alGuardar={cerrar}><p>Se verifica la vigencia antes de aceptar y generar la orden.</p></OperacionModal>}
    {anular && <AnularModal numero={anular} ejecutar={(m) => cambiarEstadoCotizacion(anular, 'anular', m)} alCerrar={() => setAnular('')} alGuardar={cerrar} />}
  </div>
}
