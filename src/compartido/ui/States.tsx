import { AlertCircle, Inbox, LoaderCircle } from 'lucide-react'
import { Button } from './primitives/button'

export function Skeleton({ className = '' }: { className?: string }) {
  return <div aria-hidden className={`animate-pulse rounded-md bg-border ${className}`} />
}
export function LoadingState() { return <div className="flex min-h-48 items-center justify-center gap-3 text-muted" role="status"><LoaderCircle className="animate-spin" size={20} />Cargando información…</div> }
export function EmptyState({ title = 'Aún no hay registros', description = 'Crea el primer registro para comenzar.' }: { title?: string; description?: string }) {
  return <div className="flex min-h-64 flex-col items-center justify-center px-6 text-center"><div className="mb-4 rounded-2xl bg-background p-4"><Inbox size={28} className="text-muted" /></div><h3 className="font-semibold">{title}</h3><p className="mt-2 max-w-sm text-sm text-muted">{description}</p></div>
}
export function ErrorState({ message, retry }: { message: string; retry?: () => void }) {
  return <div role="alert" className="flex flex-col items-center gap-3 px-6 py-10 text-center"><AlertCircle className="text-danger" /><p className="max-w-lg text-sm">{message}</p>{retry && <Button variant="outline" onClick={retry}>Volver a intentar</Button>}</div>
}
