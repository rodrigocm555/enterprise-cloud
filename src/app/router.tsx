import { lazy, Suspense } from 'react'
import { createBrowserRouter, Navigate } from 'react-router-dom'
import { cargarPaginaInicio, cargarPaginaLogin } from '@/modulos/inicio'
import { cargarPaginaMantenimiento } from '@/modulos/mantenimiento'
import { cargarPaginaCompras } from '@/modulos/compras'
import { cargarPaginaInventario } from '@/modulos/inventario'
import { cargarPaginaVentas } from '@/modulos/ventas'
import { cargarPaginaReportes } from '@/modulos/reportes'
import { LoadingState } from '@/compartido/ui/States'
import { ErrorPagina, NoEncontrada } from '@/compartido/ui/ErrorPagina'
import { Layout } from './layout'
import { RequiereSesion, SoloVisitante } from './Guardas'
import { navigation, rutasAcceso, rutaModulo, type ModuloId } from './navigation'
const Inicio = lazy(() => cargarPaginaInicio().then((m) => ({ default: m.InicioPage })))
const Login = lazy(() => cargarPaginaLogin().then((m) => ({ default: m.LoginPage })))
const Mantenimiento = lazy(() => cargarPaginaMantenimiento().then((m) => ({ default: m.MantenimientoPage })))
const Compras = lazy(() => cargarPaginaCompras().then((m) => ({ default: m.ComprasPage })))
const Inventario = lazy(() => cargarPaginaInventario().then((m) => ({ default: m.InventarioPage })))
const Ventas = lazy(() => cargarPaginaVentas().then((m) => ({ default: m.VentasPage })))
const Reportes = lazy(() => cargarPaginaReportes().then((m) => ({ default: m.ReportesPage })))
const paginas: Record<ModuloId, React.ReactNode> = { inicio: <Inicio />, mantenimiento: <Mantenimiento />, compras: <Compras />, inventario: <Inventario />, ventas: <Ventas />, reportes: <Reportes /> }
export const router = createBrowserRouter([
  { element: <SoloVisitante />, errorElement: <ErrorPagina />, children: [{ path: rutasAcceso.login, element: <Suspense fallback={<LoadingState />}><Login /></Suspense> }] },
  { element: <RequiereSesion />, errorElement: <ErrorPagina />, children: [{ element: <Layout />, errorElement: <ErrorPagina />, children: [
    { path: rutasAcceso.raiz, element: <Navigate to={rutaModulo('inicio')} replace /> },
    ...navigation.map((modulo) => ({ path: `${modulo.ruta}${['ventas', 'compras', 'inventario'].includes(modulo.id) ? '/:numero?' : ''}`, element: <Suspense fallback={<LoadingState />}>{paginas[modulo.id]}</Suspense> })),
    { path: '*', element: <NoEncontrada /> },
  ] }] },
])
