import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router-dom'
import { Providers } from '@/app/Providers'
import { router } from '@/app/router'
import '@/app/theme.css'
import { ErrorBoundary } from '@/compartido/ui/ErrorBoundary'

createRoot(document.getElementById('root')!).render(<StrictMode><ErrorBoundary><Providers><RouterProvider router={router} /></Providers></ErrorBoundary></StrictMode>)
