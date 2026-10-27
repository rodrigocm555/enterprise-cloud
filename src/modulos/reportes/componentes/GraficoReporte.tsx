import { useEffect, useRef } from 'react'
import { init, use as registrar } from 'echarts/core'
import { BarChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
registrar([BarChart, GridComponent, TooltipComponent, CanvasRenderer])
export default function GraficoReporte({ datos }: { datos: { nombre: string; valor: string }[] }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!ref.current) return
    const chart = init(ref.current)
    chart.setOption({ color: ['#23856a'], tooltip: { trigger: 'axis' }, grid: { left: 75, right: 25, bottom: 75, top: 20 }, xAxis: { type: 'category', data: datos.map((d) => d.nombre), axisLabel: { rotate: 20, width: 100, overflow: 'truncate' } }, yAxis: { type: 'value' }, series: [{ type: 'bar', data: datos.map((d) => Number(d.valor)) }] })
    const observer = new ResizeObserver(() => chart.resize()); observer.observe(ref.current)
    return () => { observer.disconnect(); chart.dispose() }
  }, [datos])
  return <div ref={ref} className="h-72 w-full" role="img" aria-label={`Importes en PEN: ${datos.map((d) => `${d.nombre}: ${d.valor}`).join('; ')}`} />
}
