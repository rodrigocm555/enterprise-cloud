// Único punto para ajustar la espera de todas las operaciones locales.
export const configuracionDemo = { latenciaMs: 0 }

export async function esperarLatencia(): Promise<void> {
  if (configuracionDemo.latenciaMs > 0) {
    await new Promise<void>((resolve) => setTimeout(resolve, configuracionDemo.latenciaMs))
  }
}
