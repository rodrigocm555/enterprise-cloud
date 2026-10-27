import { navigation, type ModuloId } from '@/app/navigation'
import { Button } from './primitives/button'
export function PestanasModulo({ modulo, valor, alCambiar }: { modulo: ModuloId; valor: string; alCambiar: (valor: string) => void }) {
  return <div className="flex flex-wrap gap-2 border-b pb-3" role="tablist" aria-label="Vistas del módulo">{navigation.find((m) => m.id === modulo)?.vistas.map((v) => <Button key={v.ruta} role="tab" aria-selected={valor === v.ruta} variant={valor === v.ruta ? 'default' : 'ghost'} onClick={() => alCambiar(v.ruta)}>{v.titulo}</Button>)}</div>
}
