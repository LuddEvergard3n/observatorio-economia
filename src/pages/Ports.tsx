import { useEffect, useState } from 'react'
import { Ship } from 'lucide-react'
import { useTranslation } from '@/lib/i18n'
import { validatePortEfficiency, type PortEfficiencySnapshot } from '@/lib/portEfficiency'

/** Show CPPI scores for Brazilian container ports at their original port level. */
export function PortsPage() {
  const { locale } = useTranslation()
  const en = locale === 'en'
  const [data, setData] = useState<PortEfficiencySnapshot | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    fetch(`${import.meta.env.BASE_URL}data/port-efficiency.json`).then(async response => {
      if (!response.ok) throw new Error('CPPI snapshot unavailable.')
      return validatePortEfficiency(await response.json())
    }).then(value => { if (active) setData(value) }).catch(reason => { if (active) setError(String(reason.message)) })
    return () => { active = false }
  }, [])
  return <>
    <div className="page-intro"><div><div className="eyebrow">CPPI · WORLD BANK</div><h1>{en ? 'Port efficiency in Brazil' : 'Eficiência portuária no Brasil'}</h1><p>{en ? 'Container Port Performance Index scores for Brazilian ports, 2020–2025. Each row is one port, not a national average.' : 'Escores do Índice de Desempenho dos Portos de Contêineres para portos brasileiros, 2020–2025. Cada linha é um porto, não uma média nacional.'}</p></div><Ship size={22}/></div>
    <div className="notice"><p>{en ? 'CPPI compares vessel time in port after accounting for call and vessel characteristics. Higher scores indicate better relative performance. The source does not publish a single Brazil score; ranks refer to the global 2025 table. Missing values are not zero.' : 'O CPPI compara o tempo dos navios no porto considerando características da escala e do navio. Escores maiores indicam melhor desempenho relativo. A fonte não publica um escore único do Brasil; as posições são da tabela mundial de 2025. Dados ausentes não são zero.'}</p></div>
    {error ? <div className="notice warning">{error}</div> : !data ? <p role="status">{en ? 'Loading port data…' : 'Carregando dados portuários…'}</p> :
      <section className="panel ports-panel"><div className="panel-heading"><div><h2>{en ? 'Brazilian ports in the annex' : 'Portos brasileiros no anexo'}</h2><p>{en ? '15 ports · 14 with a 2025 score' : '15 portos · 14 com escore em 2025'}</p></div></div>
<div className="table-scroll"><table className="data-table"><caption className="sr-only">{en ? 'CPPI scores by port and year' : 'Escores CPPI por porto e ano'}</caption><thead><tr><th scope="col">{en ? 'Port' : 'Porto'}</th>{[...data.years].reverse().map(year => <th scope="col" className="numeric" key={year}>{year}</th>)}<th scope="col" className="numeric">{en ? '2025 rank' : 'Posição 2025'}</th><th scope="col" className="numeric">{en ? 'Calls sampled' : 'Escalas na amostra'}</th></tr></thead><tbody>{data.ports.map(port => <tr key={port.locode}><th scope="row">{port.name}<span className="table-status"> · {port.locode}</span></th>{[...port.scores].reverse().map((score, index) => <td className="numeric" key={data.years[5 - index]}>{score === null ? '—' : score.toLocaleString(en ? 'en-US' : 'pt-BR', { maximumFractionDigits: 1 })}</td>)}<td className="numeric">{port.rank2025 ?? '—'}</td><td className="numeric">{port.calls2025 ?? '—'}</td></tr>)}</tbody></table></div>
      </section>}
    <p className="ports-source">{en ? 'Source' : 'Fonte'}: <a href={data?.sourceUrl ?? 'https://www.worldbank.org/en/topic/transport/publication/cppi'} target="_blank" rel="noreferrer">World Bank · CPPI 2025, Annex 2</a>. {en ? 'The score measures container vessel time, not all dimensions of port quality.' : 'O escore mede o tempo dos navios porta-contêineres, não todas as dimensões da qualidade portuária.'}</p>
  </>
}
