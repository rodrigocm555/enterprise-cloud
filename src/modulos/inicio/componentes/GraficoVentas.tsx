import { useEffect, useRef } from 'react'
import { init, use as registrarComponentes } from 'echarts/core'
import { LineChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
registrarComponentes([LineChart, GridComponent, TooltipComponent, CanvasRenderer])
export default function GraficoVentas({ meses }: { meses: { etiqueta: string; total: string }[] }) {
  const elemento = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!elemento.current) return
    const grafico = init(elemento.current)
    grafico.setOption({ color: ['#23856a'], tooltip: { trigger: 'axis', valueFormatter: (v: number) => `S/ ${v.toLocaleString('es-PE', { minimumFractionDigits: 2 })}` }, grid: { left: 65, right: 20, bottom: 35, top: 20 }, xAxis: { type: 'category', data: meses.map((m) => m.etiqueta), boundaryGap: false }, yAxis: { type: 'value', min: 0 }, series: [{ name: 'Ventas PEN', type: 'line', data: meses.map((m) => Number(m.total)), smooth: true, areaStyle: { opacity: 0.12 } }] })
    const resize = new ResizeObserver(() => grafico.resize()); resize.observe(elemento.current)
    return () => { resize.disconnect(); grafico.dispose() }
  }, [meses])
  return <div ref={elemento} className="h-72 w-full" role="img" aria-label={`Ventas últimos seis meses: ${meses.map((m) => `${m.etiqueta}: S/ ${m.total}`).join('; ')}`} />
}
