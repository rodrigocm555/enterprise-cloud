import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { BarChart3 } from 'lucide-react'
import { useSesion } from '@/app/sesion-contexto'
import { Button } from '@/compartido/ui/primitives/button'
import { Field } from '@/compartido/ui/FormParts'
import { credencialesDemo } from '../servicio'

const esquema = z.object({ correo: z.string().trim().email('Ingresa un correo válido.'), clave: z.string().min(1, 'Ingresa la contraseña.') })
type Acceso = z.infer<typeof esquema>

export function LoginPage() {
  const { entrar } = useSesion()
  const [error, setError] = useState('')
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Acceso>({ resolver: zodResolver(esquema) })
  return <main className="flex min-h-screen items-center justify-center px-4 py-10"><section className="card w-full max-w-md p-8"><div className="mb-7 flex items-center gap-3"><span className="rounded-xl bg-primary p-3 text-white"><BarChart3 size={28} /></span><div><h1 className="text-2xl font-semibold">SalesIA Demo</h1><p className="text-sm text-muted">Gestión empresarial</p></div></div><h2 className="text-xl font-semibold">Iniciar sesión</h2><p className="mb-6 mt-2 text-sm text-muted">Tus datos se guardan en este navegador.</p>
    <form className="space-y-5" onSubmit={(evento) => { void handleSubmit(async ({ correo, clave }) => { setError(''); try { await entrar(correo, clave) } catch (fallo) { setError(fallo instanceof Error ? fallo.message : 'No se pudo iniciar sesión.') } })(evento) }}>
      <Field label="Correo electrónico" id="correo" error={errors.correo?.message}><input id="correo" type="email" autoComplete="username" aria-invalid={!!errors.correo} {...register('correo')} /></Field>
      <Field label="Contraseña" id="clave" error={errors.clave?.message}><input id="clave" type="password" autoComplete="current-password" aria-invalid={!!errors.clave} {...register('clave')} /></Field>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}<Button type="submit" className="w-full" disabled={isSubmitting}>{isSubmitting ? 'Ingresando…' : 'Ingresar'}</Button>
    </form><div className="mt-6 rounded-lg bg-background p-4 text-sm"><p className="mb-2 font-semibold">Credenciales de demostración</p><p>Correo: <span className="select-all">{credencialesDemo.correo}</span></p><p>Contraseña: <span className="select-all">{credencialesDemo.clave}</span></p></div></section></main>
}
