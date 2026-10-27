import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from './primitives/button'

export function ModalFormulario({ titulo, descripcion = 'Completa los campos y guarda los cambios.', abierto, alCerrar, ocupado, children, amplio = false }: { titulo: string; descripcion?: string; abierto: boolean; alCerrar: () => void; ocupado?: boolean; children: ReactNode; amplio?: boolean }) {
  return <Dialog.Root open={abierto} onOpenChange={(v) => { if (!v && !ocupado) alCerrar() }}><Dialog.Portal><Dialog.Overlay className="fixed inset-0 z-40 bg-sidebar/40 backdrop-blur-[2px]" /><Dialog.Content onInteractOutside={(e) => e.preventDefault()} className={`fixed left-1/2 top-1/2 z-50 flex max-h-[90vh] w-[calc(100%-2rem)] ${amplio ? 'max-w-5xl' : 'max-w-3xl'} -translate-x-1/2 -translate-y-1/2 flex-col rounded-xl border bg-surface shadow-2xl`}><div className="flex items-start justify-between border-b p-5"><div><Dialog.Title className="text-xl font-semibold">{titulo}</Dialog.Title><Dialog.Description className="mt-1 text-sm text-muted">{descripcion}</Dialog.Description></div><Dialog.Close asChild><Button type="button" variant="ghost" size="icon" disabled={ocupado} aria-label="Cerrar formulario"><X size={20} /></Button></Dialog.Close></div><div className="overflow-y-auto p-5">{children}</div></Dialog.Content></Dialog.Portal></Dialog.Root>
}
