import { BookOpen } from 'lucide-react'
import { glossary } from '@/content/glossary'
import { useTranslation } from '@/lib/i18n'

const englishEntries = [
  ['Flow and stock','A flow is measured over a period; a stock exists at a point in time. Monthly income is a flow. Outstanding debt is a stock.','Adding monthly stocks as if they were income or output double counts them.'],
  ['Income and account inflows','Income comes from work, business, benefits or investment. Bank inflows can also be loans, transfers between one’s own accounts, reimbursements or credit.','Total account inflows do not measure personal income.'],
  ['Credit and net worth','Credit brings purchasing power forward and creates a future obligation. Net worth is assets less liabilities.','Buying more on credit does not make a person wealthier.'],
  ['Indebtedness','Indebtedness measures outstanding debt against a reference income. The central bank’s household series uses income accumulated over 12 months.','Indebtedness differs from the monthly payment share.'],
  ['Debt service burden','This is the share of monthly income used for expected debt payments, including interest and principal.','Two households with equal debt can have different payment burdens.'],
  ['Liquidity and solvency','Liquidity is the ability to meet near-term payments. Solvency means having sufficient assets and income to sustain obligations over time.','Payments can continue for a while even as a solvency problem grows.'],
  ['Fiscal deficit and public debt','A deficit is a negative balance over a period. Debt is the outstanding stock of obligations, affected by deficits, interest, assets and financial transactions.','A smaller deficit does not automatically reduce debt.'],
  ['Nominal GDP, real GDP and PPP','Nominal GDP uses current prices. Real GDP removes price changes. PPP adjusts cross-country price differences to compare purchasing power.','Do not mix concepts, currencies and base years without stating the adjustment.'],
  ['Current account','The current account records trade in goods and services, income and current transfers with other countries.','An external deficit may be financeable for a time but raises reliance on foreign saving.'],
  ['Productivity','Productivity relates output to inputs such as workers, hours worked or capital.','GDP growth without productivity gains can reflect only more labour, capital or consumption.'],
] as const

/** Explain the economic concepts needed to read the dashboard without conflating measures. */
export function GlossaryPage() {
  const { locale } = useTranslation()
  const english = locale === 'en'
  return <>
    <div className="page-intro"><div><div className="eyebrow">{english ? 'READING THE DATA' : 'LEITURA DOS DADOS'}</div><h1>{english ? 'Economic glossary' : 'Glossário econômico'}</h1><p>{english ? 'Short definitions to distinguish money flows, income, credit, debt and production.' : 'Definições curtas para distinguir circulação de dinheiro, renda, crédito, dívida e produção.'}</p></div><BookOpen size={22}/></div>
    <section className="panel prose-content"><h2>{english ? 'How to use this glossary' : 'Como usar'}</h2><p>{english ? 'Figures can be compared only when their definitions, units, periods and sources are compatible. Busy shops, bank inflows and nominal growth alone do not measure economic health.' : 'Um número só é comparável quando sua definição, unidade, período e fonte são compatíveis. O movimento de lojas, as entradas de uma conta ou o crescimento nominal não bastam para medir a saúde econômica.'}</p><p>{english ? 'These caveats are part of reading Cairu: missing data are not zero, and a time association does not prove causation.' : 'As ressalvas abaixo fazem parte da leitura do Cairu: ausência de dado não significa zero e uma associação no tempo não prova causalidade.'}</p></section>
    <section className="glossary-grid" aria-label={english ? 'Glossary terms' : 'Termos do glossário'}>{glossary.map((entry, index) => <article className="panel prose-content" key={entry.term}><h2>{english ? englishEntries[index][0] : entry.term}</h2><p>{english ? englishEntries[index][1] : entry.definition}</p><p><strong>{english ? 'Caution:' : 'Cuidado:'}</strong> {english ? englishEntries[index][2] : entry.caution}</p></article>)}</section>
  </>
}
