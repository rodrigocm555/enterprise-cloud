import { useRef } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ModalFormulario } from '@/compartido/ui/ModalFormulario'
import { Button } from '@/compartido/ui/primitives/button'
import { valoresIniciales, type DefinicionCatalogo } from '../definiciones'
import { guardarCatalogo } from '../servicio'
import type { RegistroCatalogo } from '../tipos'
import { CampoMaestro } from './CampoMaestro'

export function EditorCatalogo({ def, registro, codigo, alCerrar, alGuardar }: { def: DefinicionCatalogo; registro?: RegistroCatalogo; codigo: string; alCerrar: () => void; alGuardar: (registro: RegistroCatalogo) => void }) {
  const bloqueo = useRef(false)
  const iniciales = { ...valoresIniciales(def), ...Object.fromEntries(Object.entries(registro ?? {}).map(([k, v]) => [k, String(v ?? '')])), codigo }
  const { register, handleSubmit, watch, setValue, setError, formState: { errors, isSubmitting } } = useForm<Record<string, string>>({ resolver: zodResolver(def.esquema), defaultValues: iniciales })
  const valores = watch()
  const mensaje = (clave: string) => typeof errors[clave]?.message === 'string' ? errors[clave].message : undefined
  return <ModalFormulario titulo={`${registro ? 'Editar' : 'Nuevo'} ${def.singular.toLowerCase()}`} abierto alCerrar={alCerrar} ocupado={isSubmitting} descripcion="El código se genera automáticamente. Cancelar, X o Esc descartan los cambios.">
    <form noValidate className="space-y-5" onSubmit={handleSubmit(async (datos) => {
      if (bloqueo.current) return
      bloqueo.current = true
      try { const creado = await guardarCatalogo(def.id, datos, registro?.id); alGuardar(creado) }
      catch (e) { setError('root', { message: e instanceof Error ? e.message : 'No se pudo guardar.' }) }
      finally { bloqueo.current = false }
    })}>
      <fieldset disabled={isSubmitting} className="grid gap-4 sm:grid-cols-2">
        <div className="field"><label htmlFor="codigo">Código generado</label><input id="codigo" readOnly {...register('codigo')} className="bg-background font-mono" /></div>
        <div className="field"><label htmlFor="activo">Estado</label><select id="activo" {...register('activo')}><option value="true">Activo</option><option value="false">Inactivo</option></select></div>
        {def.campos.map((c) => c.tipo === 'maestro' && c.catalogo ? <CampoMaestro key={c.clave} catalogo={c.catalogo} etiqueta={c.etiqueta} valor={valores[c.clave] ?? ''} alCambiar={(v) => setValue(c.clave, v, { shouldValidate: true, shouldDirty: true })} error={mensaje(c.clave)} ocupado={isSubmitting} /> : <div key={c.clave} className="field"><label htmlFor={c.clave}>{c.etiqueta}</label>{c.tipo === 'opciones' ? <select id={c.clave} {...register(c.clave)}>{c.opciones?.map((o) => <option key={o} value={o}>{o === 'true' ? 'Sí' : o === 'false' ? 'No' : o}</option>)}</select> : <input id={c.clave} {...register(c.clave)} inputMode={c.tipo === 'decimal' ? 'decimal' : undefined} readOnly={c.clave === 'correlativoActual' && !!registro && registro.correlativoActual !== '0'} aria-invalid={!!errors[c.clave]} aria-describedby={errors[c.clave] ? `${c.clave}-error` : undefined} />}{mensaje(c.clave) && <p id={`${c.clave}-error`} role="alert" className="field-error">{mensaje(c.clave)}</p>}</div>)}
      </fieldset>
      {errors.root?.message && <p role="alert" className="field-error">{errors.root.message}</p>}
      <div className="flex justify-end gap-3 border-t pt-4"><Button type="button" variant="outline" disabled={isSubmitting} onClick={alCerrar}>Cancelar</Button><Button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Guardando…' : 'Guardar'}</Button></div>
    </form>
  </ModalFormulario>
}
