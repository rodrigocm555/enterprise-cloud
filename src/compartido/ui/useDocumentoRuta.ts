import { useLocation, useNavigate } from 'react-router-dom'
import { rutaModulo, type ModuloId } from '@/app/navigation'
export function useDocumentoRuta(modulo: ModuloId) {
  const location = useLocation(), navigate = useNavigate(), base = rutaModulo(modulo)
  const numero = decodeURIComponent(location.pathname.slice(base.length + 1))
  return { numero, ver: (n: string) => navigate(`${base}/${encodeURIComponent(n)}`), cerrar: () => navigate(base), nuevo: new URLSearchParams(location.search).get('nuevo') === '1' }
}
