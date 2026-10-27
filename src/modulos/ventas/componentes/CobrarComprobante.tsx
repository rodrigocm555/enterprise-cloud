import { useState } from 'react'
import { OperacionModal } from '@/compartido/ui/OperacionModal'
import { hoyLima } from '@/compartido/utilidades/documentos'
import { moneda } from '@/compartido/utilidades/formato'
import { registrarCobranza, mediosCobranza } from '../servicio'
import type { Comprobante } from '../tipos'
export function CobrarComprobante({ comprobante, alCerrar, alGuardar }: { comprobante: Comprobante; alCerrar: () => void; alGuardar: (numero: string) => void }) {
  const [solicitudId] = useState(() => crypto.randomUUID()), [importe, setImporte] = useState(comprobante.saldo), [medio, setMedio] = useState('Efectivo'), [operacion, setOperacion] = useState(''), [fecha, setFecha] = useState(hoyLima())
  return <OperacionModal titulo={`Cobrar ${comprobante.numero}`} resumen={`${comprobante.cliente} · Saldo: ${moneda(comprobante.saldo)} · Abono: S/ ${importe} · ${medio}.`} ejecutar={() => registrarCobranza({ solicitudId, comprobanteNumero: comprobante.numero, importe, medio, operacion, fecha })} alCerrar={alCerrar} alGuardar={alGuardar} etiqueta="Registrar pago"><div className="grid gap-4 sm:grid-cols-2"><div className="field"><label htmlFor="cobro-importe">Importe (entre 0.01 y {comprobante.saldo})</label><input id="cobro-importe" inputMode="decimal" value={importe} onChange={(e) => setImporte(e.target.value)} /></div><div className="field"><label htmlFor="cobro-medio">Medio de pago</label><select id="cobro-medio" value={medio} onChange={(e) => setMedio(e.target.value)}>{mediosCobranza.map((m) => <option key={m}>{m}</option>)}</select></div><div className="field"><label htmlFor="cobro-operacion">Número de operación (opcional)</label><input id="cobro-operacion" value={operacion} onChange={(e) => setOperacion(e.target.value)} /></div><div className="field"><label htmlFor="cobro-fecha">Fecha</label><input id="cobro-fecha" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} /></div></div></OperacionModal>
}
