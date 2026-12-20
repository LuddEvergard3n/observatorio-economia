import { useEffect, useMemo, useRef } from 'react'
import * as echarts from 'echarts/core'
import { LineChart, MapChart } from 'echarts/charts'
import { AriaComponent, GridComponent, LegendComponent, TooltipComponent, VisualMapComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import { latestStateValue } from '@/lib/stateRegions'
import { number } from '@/lib/format'
import type { StateMetric, StateRegionalDataset } from '@/lib/types'

echarts.use([MapChart, LineChart, AriaComponent, GridComponent, LegendComponent, TooltipComponent, VisualMapComponent, CanvasRenderer])

let geometry: Promise<object> | null = null
function stateGeometry(english = false) {
  if (!geometry) geometry = fetch(`${import.meta.env.BASE_URL}data/regions/brazil-states.geojson`).then(async response => {
    if (!response.ok) throw new Error(english ? 'State map unavailable.' : 'Malha estadual indisponível.')
    return await response.json() as object
  }).catch(error => { geometry = null; throw error })
  return geometry
}

/** Render the official IBGE state mesh as a selectable choropleth. */
export function StateMap({ data, metric, selected, dark, onSelect, english = false }: { data: StateRegionalDataset; metric: StateMetric; selected: string; dark: boolean; onSelect: (uf: string) => void; english?: boolean }) {
  const container = useRef<HTMLDivElement>(null)
  const chart = useRef<echarts.EChartsType | null>(null)
  useEffect(() => {
    if (!container.current) return
    const instance = echarts.init(container.current)
    chart.current = instance
    const resize = new ResizeObserver(() => instance.resize())
    resize.observe(container.current)
    const click = (event: { name?: string }) => { const state = data.states.find(item => item.name === event.name); if (state) onSelect(state.uf) }
    instance.on('click', click)
    return () => { resize.disconnect(); instance.off('click', click); instance.dispose(); chart.current = null }
  }, [data, onSelect])
  useEffect(() => {
    let active = true
    stateGeometry(english).then(map => {
      if (!active || !chart.current) return
      echarts.registerMap('cairu-brazil-states', map as never)
      const values = data.states.map(state => latestStateValue(metric, state.uf)?.value).filter((value): value is number => value !== null && value !== undefined)
      const minimum = Math.min(...values), maximum = Math.max(...values)
      chart.current.setOption({
        animation: false,
        aria: { enabled: true, label: { description: english ? `Map of Brazil by ${metric.name}. Click or tap a state to select it.` : `Mapa do Brasil por ${metric.name}. Clique ou toque em um estado para selecioná-lo.` } },
        tooltip: { trigger: 'item', confine: true, backgroundColor: dark ? '#172a22' : '#fff', borderColor: dark ? '#385146' : '#dce5df', textStyle: { color: dark ? '#eef5f1' : '#19372d' }, formatter: (item: { name: string; value?: number }) => `${item.name}<br><strong>${item.value === undefined || Number.isNaN(item.value) ? (english ? 'No data' : 'Sem dado') : number(item.value, Math.abs(item.value) < 10 ? 2 : 0)} ${metric.unit}</strong>` },
        visualMap: { min: minimum, max: maximum === minimum ? minimum + 1 : maximum, left: 12, bottom: 12, orient: 'horizontal', itemWidth: 7, itemHeight: 100, calculable: false, text: english ? ['Higher', 'Lower'] : ['Maior', 'Menor'], textStyle: { color: dark ? '#b7ccc3' : '#61776e', fontSize: 10 }, inRange: { color: ['#dce8df', '#8eb99d', '#0b6b50'] } },
        series: [{ type: 'map', map: 'cairu-brazil-states', roam: false, selectedMode: 'single', selectedMap: { [data.states.find(state => state.uf === selected)?.name ?? '']: true }, label: { show: true, formatter: (item: { name: string }) => data.states.find(state => state.name === item.name)?.uf ?? '', color: '#173a2f', fontSize: 9, fontWeight: 650 }, itemStyle: { borderColor: dark ? '#162d25' : '#fff', borderWidth: 1 }, select: { itemStyle: { areaColor: '#d9b94b', borderColor: '#725b08', borderWidth: 2 }, label: { color: '#14291f' } }, emphasis: { itemStyle: { areaColor: '#c6d9cb' } }, data: data.states.map(state => ({ name: state.name, value: latestStateValue(metric, state.uf)?.value ?? undefined })) }],
      }, true)
    }).catch(() => { if (active && chart.current) chart.current.showLoading('default', { text: english ? 'State map unavailable' : 'Malha estadual indisponível' }) })
    return () => { active = false }
  }, [data, metric, selected, dark, english])
  return <div ref={container} className="state-map" role="img" aria-label={english ? `State map of ${metric.name}` : `Mapa estadual de ${metric.name}`}/>
}

/** Compare the selected state with transparent value-neighbours across the full available history. */
export function StateTrend({ data, metric, states, dark, english = false }: { data: StateRegionalDataset; metric: StateMetric; states: string[]; dark: boolean; english?: boolean }) {
  const container = useRef<HTMLDivElement>(null)
  const labels = useMemo(() => new Map(data.states.map(state => [state.uf, state.name])), [data.states])
  useEffect(() => {
    if (!container.current) return
    const instance = echarts.init(container.current)
    const resize = new ResizeObserver(() => instance.resize())
    resize.observe(container.current)
    const periods = metric.series.flatMap(series => series.observations).map(point => point.period).sort()
    instance.setOption({
      animation: false,
      aria: { enabled: true, label: { description: english ? `Historical evolution of ${metric.name} for ${states.join(', ')}.` : `Evolução histórica de ${metric.name} para ${states.join(', ')}.` } },
      color: ['#08745a', '#d09c27', '#6d83b8', '#b8665b'],
      grid: { left: 18, right: 22, top: 52, bottom: 34, containLabel: true },
      legend: { top: 8, icon: 'roundRect', itemWidth: 18, itemHeight: 5, textStyle: { color: dark ? '#d3e1db' : '#52645e', fontSize: 11 } },
      tooltip: { trigger: 'axis', confine: true, valueFormatter: (value: number) => `${number(value, Math.abs(value) < 10 ? 2 : 0)} ${metric.unit}`, backgroundColor: dark ? '#172a22' : '#fff', borderColor: dark ? '#385146' : '#dce5df', textStyle: { color: dark ? '#eef5f1' : '#19372d' } },
      xAxis: { type: 'category', data: [...new Set(periods)], boundaryGap: false, axisLabel: { color: dark ? '#b7ccc3' : '#61776e', hideOverlap: true }, axisLine: { lineStyle: { color: dark ? '#34483f' : '#dfe7e2' } } },
      yAxis: { type: 'value', scale: true, axisLabel: { color: dark ? '#b7ccc3' : '#61776e', formatter: (value: number) => number(value, Math.abs(value) < 10 ? 1 : 0) }, splitLine: { lineStyle: { color: dark ? '#2b4037' : '#e7ece8' } } },
      series: states.map((uf, index) => { const observations = new Map(metric.series.find(series => series.country === uf)?.observations.map(point => [point.period, point.value]) ?? []); return { name: `${uf} · ${labels.get(uf)}`, type: 'line', showSymbol: periods.length < 10, symbolSize: 5, connectNulls: false, lineStyle: { width: index === 0 ? 3.5 : 2, type: index === 0 ? 'solid' : 'dashed' }, data: [...new Set(periods)].map(period => observations.get(period) ?? null) } }),
    }, true)
    return () => { resize.disconnect(); instance.dispose() }
  }, [data, metric, states, dark, labels, english])
  return <div ref={container} className="state-trend" role="img" aria-label={english ? `Evolution of ${metric.name}` : `Evolução de ${metric.name}`}/>
}
