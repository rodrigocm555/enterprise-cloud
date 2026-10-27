import * as AlertDialog from '@radix-ui/react-alert-dialog'
import { Button } from './primitives/button'

export function ConfirmDialog({ open, title, description, busy, error, onCancel, onConfirm }: { open: boolean; title: string; description: string; busy: boolean; error?: string; onCancel: () => void; onConfirm: () => void }) {
  return <AlertDialog.Root open={open} onOpenChange={(value) => { if (!value && !busy) onCancel() }}><AlertDialog.Portal>
    <AlertDialog.Overlay className="fixed inset-0 z-50 bg-sidebar/40" />
    <AlertDialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl bg-surface p-6 shadow-xl">
      <AlertDialog.Title className="text-lg font-semibold">{title}</AlertDialog.Title><AlertDialog.Description className="mt-3 text-sm leading-relaxed text-muted">{description}</AlertDialog.Description>
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
      <div className="mt-6 flex justify-end gap-3"><AlertDialog.Cancel asChild><Button variant="outline" disabled={busy}>Cancelar</Button></AlertDialog.Cancel><Button variant="danger" disabled={busy} onClick={onConfirm}>{busy ? 'Procesando…' : 'Confirmar'}</Button></div>
    </AlertDialog.Content>
  </AlertDialog.Portal></AlertDialog.Root>
}
