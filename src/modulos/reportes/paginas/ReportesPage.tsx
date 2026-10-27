import { useState } from 'react'
import { navigation } from '@/app/navigation'
import { Button } from '@/compartido/ui/primitives/button'
import { ConsultaReporte } from '../componentes/ConsultaReporte'
import type { ReporteId } from '../tipos'
export function ReportesPage() {
  const [activo, setActivo] = useState<ReporteId | null>(null)
  const vistas = navigation.find((m) => m.id === 'reportes')!.vistas
  const titulo = vistas.find((v) => v.ruta === activo)?.titulo ?? ''
  return <section className="space-y-5"><header className="no-print"><h1 className="text-2xl font-semibold">Reportes</h1><p className="text-muted">Consultas locales en PEN, sin documentos anulados.</p></header>{activo ? <><Button className="no-print" variant="outline" onClick={() => setActivo(null)}>Volver a reportes</Button><ConsultaReporte key={activo} reporte={activo} titulo={titulo} /></> : <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{vistas.map((v) => <article className="card space-y-4 p-5" key={v.ruta}><h2 className="font-semibold">{v.titulo}</h2><Button variant="outline" onClick={() => setActivo(v.ruta as ReporteId)}>Consultar reporte</Button></article>)}</div>}</section>
}
