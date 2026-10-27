const pendientes = new Map<string, Promise<unknown>>()

export async function conBloqueo<T>(clave: string, operacion: () => T | Promise<T>): Promise<T> {
  if (typeof navigator !== 'undefined' && navigator.locks) {
    return navigator.locks.request(`salesia:${clave}`, operacion)
  }
  const anterior = pendientes.get(clave) ?? Promise.resolve()
  const actual = anterior.catch(() => undefined).then(operacion)
  pendientes.set(clave, actual)
  try { return await actual } finally { if (pendientes.get(clave) === actual) pendientes.delete(clave) }
}
