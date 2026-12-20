import { ArrowUpRight, Globe2 } from 'lucide-react'
import type { Manifest } from '@/lib/types'
import { localizedCountry, useTranslation } from '@/lib/i18n'

type Cohort = { title: string; description: string; ids: string[]; status: 'ready' | 'planned' }

const cohorts: Cohort[] = [
  { title: 'Escala', description: 'Estados Unidos funciona como referência de tamanho total, mercado interno e população. Isso não o torna um par automático para renda por habitante ou instituições.', ids: ['BRA', 'USA'], status: 'ready' },
  { title: 'América Latina', description: 'Chile, México, Colômbia, Peru, Argentina, Paraguai e Uruguai formam um conjunto regional com diferenças de tamanho, renda e estrutura que precisam permanecer visíveis.', ids: ['BRA', 'CHL', 'MEX', 'COL', 'PER', 'ARG', 'PRY', 'URY'], status: 'ready' },
  { title: 'Transformação', description: 'Finlândia, Coreia do Sul, Polônia e Estônia serão casos de transformação histórica. A comparação deve começar em pontos de renda e estrutura semelhantes, não no mesmo ano.', ids: [], status: 'planned' },
  { title: 'Crise de demanda e dívida', description: 'A Grécia será estudada como caso de expansão apoiada em crédito, consumo, déficit e financiamento externo. Um comércio movimentado não substitui a análise de solvência.', ids: [], status: 'planned' },
]

/** Frame fair country comparisons without presenting a selected success story as causal proof. */
export function TrajectoriesPage({ manifest }: { manifest: Manifest }) {
  const { locale } = useTranslation()
  const english = locale === 'en'
  const names = new Map(manifest.countries.map(country => [country.id, localizedCountry(locale, country.id, country.name)]))
  const englishCohorts = [
    ['Scale','The United States is a reference for total size, domestic market and population, but not automatically for income per person or institutions.'],
    ['Latin America','Chile, Mexico, Colombia, Peru, Argentina, Paraguay and Uruguay form a regional group whose differences in size, income and structure must stay visible.'],
    ['Transformation','Finland, South Korea, Poland and Estonia are planned historical transformation cases. Comparison should begin at similar income and structural starting points, not necessarily the same year.'],
    ['Demand and debt crisis','Greece is a planned case of expansion supported by credit, consumption, deficits and external finance. Busy shops do not replace solvency analysis.'],
  ]
  return <>
    <div className="page-intro"><div><div className="eyebrow">{english ? 'HISTORICAL COMPARISON' : 'COMPARAÇÃO HISTÓRICA'}</div><h1>{english ? 'Development trajectories' : 'Trajetórias de desenvolvimento'}</h1><p>{english ? 'Brazil can be compared by scale, regional structure, starting point and type of crisis. Each reference answers a different question.' : 'O Brasil pode ser comparado por escala, estrutura regional, ponto de partida e tipo de crise. Cada referência responde a uma pergunta diferente.'}</p></div><Globe2 size={22}/></div>
    <section className="panel prose-content"><h2>{english ? 'Comparison rule' : 'Regra de comparação'}</h2><p>{english ? 'No single country is the correct Brazil. The United States represents scale; Latin American countries provide regional context; transformation cases show changes in trajectory; crisis cases reveal what credit-financed consumption can conceal.' : 'Não existe um país único que seja “o Brasil correto”. Estados Unidos mede escala; países latino-americanos ajudam a controlar contexto regional; casos de transformação ajudam a investigar mudanças de trajetória; e casos de crise mostram o que o consumo financiado pode esconder.'}</p><p>{english ? 'Historical comparison is descriptive evidence. It cannot prove that one policy caused an observed result.' : 'Uma comparação histórica só será apresentada como evidência descritiva. Ela não prova que uma política isolada causou o resultado observado.'}</p></section>
    <section className="policy-grid trajectories-grid" aria-label={english ? 'Comparison groups' : 'Grupos de comparação'}>{cohorts.map((cohort, index) => <article className="panel prose-content" key={cohort.title}><div className="eyebrow">{cohort.status === 'ready' ? (english ? 'CURRENT CATALOG' : 'CATÁLOGO ATUAL') : (english ? 'PLANNED EXPANSION' : 'PRÓXIMA EXPANSÃO')}</div><h2>{english ? englishCohorts[index][0] : cohort.title}</h2><p>{english ? englishCohorts[index][1] : cohort.description}</p>{cohort.ids.length > 0 ? <><p className="small-note">{cohort.ids.map(id => names.get(id) ?? id).join(' · ')}</p><a className="text-link" href={`#compare?indicator=gdp-ppp&countries=${cohort.ids.join(',')}&from=1988&to=2023`}>{english ? 'Open GDP per capita at PPP' : 'Abrir PIB por habitante em PPC'} <ArrowUpRight size={13}/></a></> : <p className="small-note">{english ? 'No series for this group is published in the current snapshot.' : 'Ainda não há séries publicadas para este grupo no snapshot atual.'}</p>}</article>)}</section>
    <section className="panel prose-content trajectories-method"><h2>{english ? 'Next technical step' : 'Próxima etapa técnica'}</h2><p>{english ? 'Adding Finland, Greece, South Korea, Poland and Estonia requires catalog expansion and validation of coverage, licences, base years and indicator availability. This page does not show their values before that audit.' : 'Adicionar Finlândia, Grécia, Coreia do Sul, Polônia e Estônia exige ampliar o catálogo e validar cobertura, licenças, anos-base e disponibilidade por indicador. A página não antecipa valores desses países até que essa auditoria seja concluída.'}</p><a className="text-link" href="#compare">{english ? 'View the published indicator comparison' : 'Ver comparação por indicador já publicada'} <ArrowUpRight size={13}/></a></section>
  </>
}
