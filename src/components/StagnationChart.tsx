import { useEffect, useRef } from 'react'
import * as echarts from 'echarts/core'
import { LineChart } from 'echarts/charts'
import { AriaComponent, GridComponent, LegendComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import { number } from '@/lib/format'
import type { StagnationPoint } from '@/lib/stagnation'

echarts.use([LineChart, GridComponent, TooltipComponent, LegendComponent, AriaComponent, CanvasRenderer])

/** Render observed and mechanical paths without smoothing or hidden interpolation. */
export function StagnationChart({ points, dark, english = false }: { points: StagnationPoint[]; dark: boolean; english?: boolean }) {
  const container = useRef<HTMLDivElement>(null)
  const instance = useRef<echarts.EChartsType | null>(null)
  useEffect(() => {
    if (!container.current) return
    const chart = echarts.init(container.current, undefined, { renderer:'canvas' })
    instance.current = chart
    const resize = new ResizeObserver(() => chart.resize())
    resize.observe(container.current)
    return () => { resize.disconnect(); chart.dispose(); instance.current = null }
  }, [])
  useEffect(() => {
    if (!instance.current || !points.length) return
    const ink = dark ? '#d8e4df' : '#52645e'
    const grid = dark ? '#2c4038' : '#e1e7e2'
    const series = [
      { name:english?'Observed Brazil':'Brasil observado', color:'#17684f', field:'observed' as const, width:4, type:'solid' },
      { name:english?'World trajectory':'Trajetória mundial', color:'#bd8d32', field:'world' as const, width:3, type:'dashed' },
      { name:english?'Peer median':'Mediana dos comparáveis', color:'#5074a5', field:'peers' as const, width:3, type:'dotted' },
    ]
    instance.current.setOption({
      animation:false,
      aria:{ enabled:true, label:{ description:english?`Observed GDP per capita and two mechanical counterfactuals from ${points[0].year} to ${points.at(-1)!.year}.`:`PIB por habitante observado e dois contrafactuais mecânicos entre ${points[0].year} e ${points.at(-1)!.year}.` } },
      grid:{ left:20, right:30, top:62, bottom:35, containLabel:true },
      legend:{ top:10, left:10, type:'scroll', textStyle:{ color:ink, fontSize:12 }, itemWidth:24, itemHeight:5, itemGap:18 },
      tooltip:{ trigger:'axis', confine:true, backgroundColor:dark ? '#1b3027' : '#fff', borderColor:grid, textStyle:{ color:ink }, valueFormatter:(value:number) => `Int$ ${number(value, 0)}` },
      xAxis:{ type:'category', data:points.map(point => point.year), boundaryGap:false, axisTick:{ show:false }, axisLine:{ lineStyle:{ color:grid } }, axisLabel:{ color:ink, fontSize:11, interval:3 } },
      yAxis:{ type:'value', scale:true, axisTick:{ show:false }, axisLine:{ show:false }, splitLine:{ lineStyle:{ color:grid } }, axisLabel:{ color:ink, fontSize:11, formatter:(value:number) => number(value, 0, true) } },
      series:series.map(item => ({ name:item.name, type:'line', showSymbol:false, data:points.map(point => point[item.field]), lineStyle:{ color:item.color, width:item.width, type:item.type }, itemStyle:{ color:item.color }, emphasis:{ focus:'series' } })),
    }, true)
  }, [points, dark, english])
  return <div ref={container} className="stagnation-chart" role="img" aria-label={english?'Observed Brazilian GDP per capita and world and peer counterfactuals':'Trajetória observada do PIB por habitante brasileiro e contrafactuais mundial e de países comparáveis'}/>
}
