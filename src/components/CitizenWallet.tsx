import { Building2, ExternalLink, Info, ShoppingBasket } from 'lucide-react'
import { basketItems, businessBrackets, businessRatios, businessSummary, corporateIncomeTax2025, dieeseFoodSnapshot, householdBudgetBands, householdDebtSnapshot, pofReference, workHours } from '@/content/wallet'
import { number } from '@/lib/format'
import { useTranslation } from '@/lib/i18n'

/** Explain household costs and business scale without mixing revenue, profit and taxes. */
export function CitizenWallet() {
  const { locale } = useTranslation()
  const currency = (value: number, digits = 0) => new Intl.NumberFormat(locale, { style: 'currency', currency: 'BRL', maximumFractionDigits: digits }).format(value)
  const compact = (value: number) => new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 2 }).format(value)
  const ratios = businessRatios()

  return <div className="wallet-reality">
    <section className="wallet-statement" aria-labelledby="wallet-reality-title">
      <div><div className="eyebrow">O BOLSO EM VALORES CONCRETOS</div><h2 id="wallet-reality-title">Não basta o salário subir</h2><p>Importa o que ele ainda compra depois de moradia, alimentação, impostos e juros.</p></div>
      <dl><div><dt>Cesta alimentar</dt><dd>{dieeseFoodSnapshot.hours}</dd><small>de trabalho · {dieeseFoodSnapshot.period}</small></div><div><dt>Renda comprometida</dt><dd>{number(householdDebtSnapshot.commitment, 1)}%</dd><small>{householdDebtSnapshot.commitmentPeriod}</small></div></dl>
    </section>

    <section className="panel basket-panel">
      <div className="panel-heading"><div><div className="eyebrow">CESTA DO BRASILEIRO</div><h2>Quanto custava cada parte da vida cotidiana</h2><p>Valores mensais per capita observados pela POF {pofReference.period}. As horas usam o piso de 2018, de {currency(pofReference.minimumWage)}, e a convenção de {pofReference.monthlyHours} horas mensais. Não são preços de 2026.</p></div><ShoppingBasket size={21}/></div>
      <div className="basket-table-wrap"><table className="basket-table"><thead><tr><th>Item</th><th>Valor mensal</th><th>Horas de trabalho</th><th>Fatia do consumo</th></tr></thead><tbody>{basketItems.map(item => <tr key={item.name}><th>{item.name}{item.coverage && <small>{item.coverage}</small>}</th><td>{item.monthly == null ? 'Não isolado' : currency(item.monthly, 2)}</td><td>{item.monthly == null ? '—' : `${number(workHours(item.monthly), 1)} h`}</td><td>{item.share == null ? '—' : `${number(item.share, 1)}%`}</td></tr>)}</tbody></table></div>
      <div className="wallet-source"><p><Info size={14}/> Água, gás, combustível, transporte público, plano de saúde e crédito aparecem sem falsa precisão quando a divulgação nacional não os separa.</p><a href={pofReference.sourceUrl} target="_blank" rel="noreferrer">POF 2017–2018 · IBGE <ExternalLink size={11}/></a></div>
    </section>

    <section className="wallet-snapshots" aria-label="Retrato atual do bolso">
      <article className="panel"><span>Alimentação · 2026</span><strong>{dieeseFoodSnapshot.hours}</strong><p>horas de trabalho por mês para a cesta básica média das 27 capitais</p><a href={dieeseFoodSnapshot.sourceUrl} target="_blank" rel="noreferrer">DIEESE <ExternalLink size={11}/></a></article>
      <article className="panel"><span>Dívida · {householdDebtSnapshot.debtPeriod}</span><strong>{number(householdDebtSnapshot.debt, 1)}%</strong><p>da renda acumulada das famílias no conceito do Banco Central</p><a href={householdDebtSnapshot.sourceUrl} target="_blank" rel="noreferrer">Relatório de Política Monetária <ExternalLink size={11}/></a></article>
      <article className="panel"><span>Parcelas e juros · {householdDebtSnapshot.commitmentPeriod}</span><strong>{number(householdDebtSnapshot.commitment, 1)}%</strong><p>da renda mensal já comprometida com o serviço das dívidas</p><a href={householdDebtSnapshot.sourceUrl} target="_blank" rel="noreferrer">Banco Central <ExternalLink size={11}/></a></article>
    </section>

    <section className="panel income-band-panel">
      <div className="panel-heading"><div><div className="eyebrow">FAMÍLIAS POR FAIXA DE RENDA</div><h2>A mesma despesa pesa de forma diferente</h2><p>Participação no consumo familiar na POF {pofReference.period}. As faixas são as publicadas pelo IBGE para a pesquisa, não limites atuais de classes sociais.</p></div></div>
      <div className="income-band-grid">{householdBudgetBands.map(band => <article key={band.label}><header><strong>{band.label}</strong><span>{band.income}</span></header><dl><div><dt>Moradia</dt><dd>{number(band.housing, 1)}%</dd></div><div><dt>Alimentação</dt><dd>{number(band.food, 1)}%</dd></div><div><dt>Transporte</dt><dd>{number(band.transport, 1)}%</dd></div><div><dt>Saúde</dt><dd>{number(band.health, 1)}%</dd></div></dl></article>)}</div>
    </section>

    <div className="section-title business-title"><span>EMPRESA BRASILEIRA</span><h2>Quanto fatura, emprega e recolhe</h2><p>O retrato abaixo cobre declarantes do Simples Nacional em 2025. Faturamento é receita bruta antes de custos e não equivale a lucro do empresário.</p></div>
    <section className="business-summary" aria-label="Resumo do Simples Nacional em 2025">
      <article><span>Empresas com receita</span><strong>{compact(businessSummary.positiveRevenueFirms)}</strong><small>{number(ratios.lowestBracketShare, 1)}% faturaram até R$ 180 mil</small></article>
      <article><span>Faturamento declarado</span><strong>{currency(businessSummary.revenue / 1e12, 3)} tri</strong><small>{currency(ratios.averageMonthlyRevenue)} por mês na média</small></article>
      <article><span>Empregos informados</span><strong>{compact(businessSummary.employees)}</strong><small>folha de {currency(businessSummary.payroll / 1e9, 1)} bi</small></article>
      <article><span>Arrecadação do Simples</span><strong>{currency(businessSummary.simplesCollection / 1e9, 2)} bi</strong><small>{number(ratios.collectionToRevenue, 1)}% da receita agregada; não é alíquota individual</small></article>
    </section>

    <section className="panel business-brackets-panel">
      <div className="panel-heading"><div><div className="eyebrow">ONDE ESTÁ A MAIORIA</div><h2>Distribuição por faturamento bruto anual</h2><p>Além das empresas abaixo, {compact(businessSummary.zeroRevenueFirms)} declararam receita zero, {number(ratios.zeroRevenueShare, 1)}% do total de declarantes.</p></div><Building2 size={21}/></div>
      <div className="business-brackets">{businessBrackets.map(bracket => <article key={bracket.label}><div><strong>{bracket.label}</strong><span>{compact(bracket.firms)} empresas</span></div><div className="business-bar" aria-hidden="true"><i style={{ width: `${bracket.firms / businessBrackets[0].firms * 100}%` }}/></div><dl><div><dt>Faturamento do grupo</dt><dd>{currency(bracket.revenue / 1e9, 1)} bi</dd></div><div><dt>Média por empresa</dt><dd>{currency(bracket.averageAnnual)}</dd></div></dl></article>)}</div>
      <div className="wallet-source"><p><Info size={14}/> O Simples termina em R$ 4,8 milhões. O resumo anual contém 6.237 empresas e R$ 35,3 bilhões que não aparecem nas seis faixas da planilha detalhada; por isso estão reconciliados como “fora das faixas”. Médias e grandes empresas não entram nesta distribuição, e a base não publica lucro líquido.</p><a href={businessSummary.sourceUrl} target="_blank" rel="noreferrer">Grandes Números do Simples · Receita Federal <ExternalLink size={11}/></a></div>
    </section>

    <section className="panel business-tax-panel">
      <div className="panel-heading"><div><div className="eyebrow">IMPOSTO PAGO PELAS EMPRESAS</div><h2>IRPJ arrecadado por regime em 2025</h2><p>Composição de {currency(corporateIncomeTax2025.reduce((sum, row) => sum + row.value, 0) / 1e9, 1)} bilhões. É arrecadação de IRPJ, não lucro, carga total ou imposto médio por empresa.</p></div></div>
      <div className="corporate-tax-grid">{corporateIncomeTax2025.map(row => <article key={row.regime}><span>{row.regime}</span><strong>{currency(row.value / 1e9, 1)} bi</strong><small>{number(row.share, 2)}% do IRPJ</small></article>)}</div>
      <div className="wallet-source"><p><Info size={14}/> A razão de 8,7% acima compara duas grandezas agregadas do Simples; diferenças de calendário, enquadramento e tributos impedem tratá-la como alíquota efetiva de uma empresa.</p><a href={businessSummary.collectionSourceUrl} target="_blank" rel="noreferrer">Análise da arrecadação 2025 · Receita Federal <ExternalLink size={11}/></a></div>
    </section>
  </div>
}
