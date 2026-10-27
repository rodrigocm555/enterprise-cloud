import { useEffect, useState, type ReactNode } from 'react'
import { QueryClient, QueryClientProvider, useQuery, useQueryClient } from '@tanstack/react-query'
import { consultarSesion, iniciarSesion, cerrarSesion } from '@/modulos/inicio'
import { inicializarDemo } from '@/nucleo/datos-iniciales/semillas'
import { restablecerDemo } from '@/nucleo/almacenamiento'
import { useTiempoReal } from '@/nucleo/tiempo-real/useTiempoReal'
import { ErrorState, LoadingState } from '@/compartido/ui/States'
import { Button } from '@/compartido/ui/primitives/button'
import { SesionContexto } from './sesion-contexto'

const consultas = new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false }, mutations: { retry: false } } })

function SesionProvider({ children }: { children: ReactNode }) {
  const cliente = useQueryClient()
  useTiempoReal()
  const sesion = useQuery({ queryKey: ['inicio', 'sesion'], queryFn: consultarSesion })
  if (sesion.isPending) return <LoadingState />
  if (sesion.error) return <ErrorState message={sesion.error.message} retry={() => { void sesion.refetch() }} />
  return <SesionContexto.Provider value={{ sesion: sesion.data,
    entrar: async (correo, clave) => { const actual = await iniciarSesion(correo, clave); cliente.setQueryData(['inicio', 'sesion'], actual) },
    salir: async () => { await cerrarSesion(); cliente.clear(); cliente.setQueryData(['inicio', 'sesion'], null) },
  }}>{children}</SesionContexto.Provider>
}

export function Providers({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<'cargando' | 'listo' | 'error'>('cargando')
  const [error, setError] = useState('')
  const preparar = async (restablecer = false) => {
    setEstado('cargando')
    try { await (restablecer ? restablecerDemo() : inicializarDemo()); setEstado('listo') }
    catch (fallo) { setError(fallo instanceof Error ? fallo.message : 'No se pudo iniciar la demo.'); setEstado('error') }
  }
  useEffect(() => { void preparar() }, [])
  if (estado === 'cargando') return <LoadingState />
  if (estado === 'error') return <main className="mx-auto max-w-lg p-8"><ErrorState message={error} retry={() => { void preparar() }} /><Button variant="outline" onClick={() => { if (window.confirm('Se borrarán los datos de esta demo. ¿Continuar?')) void preparar(true) }}>Restablecer demo</Button></main>
  return <QueryClientProvider client={consultas}><SesionProvider>{children}</SesionProvider></QueryClientProvider>
}
