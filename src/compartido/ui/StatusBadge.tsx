export function StatusBadge({ active }: { active: boolean }) {
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${active ? 'bg-[var(--success-bg)] text-[var(--success-text)]' : 'bg-background text-muted'}`}><span className="h-1.5 w-1.5 rounded-full bg-current" />{active ? 'Activo' : 'Inactivo'}</span>
}
