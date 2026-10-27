import type { ReactNode } from 'react'
import { Button } from './primitives/button'

export function Field({ label, id, error, children, hint }: { label: string; id: string; error?: string; hint?: string; children: ReactNode }) {
  return <div className="field"><label htmlFor={id}>{label}</label>{children}{hint && <p className="text-xs text-muted">{hint}</p>}{error && <p id={`${id}-error`} role="alert" className="field-error">{error}</p>}</div>
}
export function FormFooter({ busy, error, onCancel }: { busy: boolean; error?: string; onCancel: () => void }) {
  return <div className="space-y-4 border-t pt-5">{error && <p role="alert" className="text-sm text-danger">{error}</p>}<div className="flex justify-end gap-3"><Button variant="outline" onClick={onCancel} disabled={busy}>Cancelar</Button><Button type="submit" disabled={busy}>{busy ? 'Guardando…' : 'Guardar cambios'}</Button></div></div>
}
