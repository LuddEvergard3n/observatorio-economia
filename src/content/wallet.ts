export type BasketItem = {
  name: string
  monthly: number | null
  share: number | null
  coverage?: string
}

export type BusinessBracket = {
  label: string
  firms: number
  revenue: number
  averageAnnual: number
}

export const pofReference = {
  period: '2017–2018',
  minimumWage: 954,
  monthlyHours: 220,
  sourceUrl: 'https://agenciadenoticias.ibge.gov.br/agencia-sala-de-imprensa/2013-agencia-de-noticias/releases/29490-pof-2017-2018-cerca-de-da-renda-disponivel-das-familias-brasileiras-e-nao-monetaria',
}

export const basketItems: BasketItem[] = [
  { name: 'Moradia', monthly: 466.34, share: 36.6 },
  { name: 'Transporte', monthly: 234.08, share: 18.1 },
  { name: 'Alimentação', monthly: 219.44, share: 17.5 },
  { name: 'Saúde', monthly: 133.23, share: 8.0 },
  { name: 'Educação', monthly: 120.16, share: 4.7 },
  { name: 'Telefone e internet', monthly: 45.16, share: null, coverage: 'Comunicação dentro dos serviços do domicílio' },
  { name: 'Energia elétrica', monthly: 39.64, share: null, coverage: 'Componente dos serviços do domicílio' },
  { name: 'Aluguel', monthly: null, share: 15.1, coverage: 'Participação na despesa familiar; sem valor per capita isolado nesta divulgação' },
  { name: 'Água e esgoto', monthly: null, share: null, coverage: 'Incluído no agregado de R$ 114,12 de serviços do domicílio' },
  { name: 'Gás doméstico', monthly: null, share: null, coverage: 'Incluído no agregado de R$ 114,12 de serviços do domicílio' },
  { name: 'Combustível e transporte público', monthly: null, share: null, coverage: 'Incluídos em transporte; sem separação nesta tabela nacional' },
  { name: 'Plano de saúde', monthly: null, share: null, coverage: '64,4% da população não tinha plano; custo não isolado nesta divulgação' },
  { name: 'Parcela de crédito', monthly: null, share: null, coverage: 'Medida pelo comprometimento de renda do BCB, não pela POF' },
]

export const householdBudgetBands = [
  { label: 'Todas as famílias', income: 'Brasil', food: 17.5, housing: 36.6, transport: 18.1, health: 8.0 },
  { label: 'Menor renda', income: 'até R$ 1.908 mensais', food: 22.0, housing: 39.2, transport: 9.4, health: 5.9 },
  { label: 'Maior renda', income: 'acima de R$ 23.850 mensais', food: 7.6, housing: 22.6, transport: 15.3, health: 5.6 },
]

export const dieeseFoodSnapshot = {
  period: 'novembro de 2026',
  hours: '115h17',
  scope: 'média das 27 capitais',
  sourceUrl: 'https://www.dieese.org.br/analisecestabasica/2026/202611cestabasica/index.html?page=2',
}

export const householdDebtSnapshot = {
  debt: 50.1,
  debtPeriod: 'agosto de 2026',
  commitment: 29.0,
  commitmentPeriod: 'setembro de 2026',
  sourceUrl: 'https://www.bcb.gov.br/content/ri/relatorioinflacao/202612/rpm202612p.pdf#page=24',
}

export const businessSummary = {
  year: 2025,
  declarants: 7_128_570,
  positiveRevenueFirms: 5_585_017,
  zeroRevenueFirms: 1_543_553,
  revenue: 2_381_016_971_286.75,
  employees: 19_461_981,
  payroll: 363_856_386_457.69,
  simplesCollection: 206_630_000_000,
  sourceUrl: 'https://www.gov.br/receitafederal/pt-br/centrais-de-conteudo/publicacoes/estudos/simples-nacional',
  collectionSourceUrl: 'https://www.gov.br/receitafederal/pt-br/centrais-de-conteudo/publicacoes/relatorios/arrecadacao-federal/2025/analisemensal-dez-2025.pdf/%40%40download/file#page=31',
}

export const businessBrackets: BusinessBracket[] = [
  { label: 'Até R$ 180 mil', firms: 2_805_373, revenue: 204_546_232_663.50, averageAnnual: 72_912.31 },
  { label: 'R$ 180 mil a R$ 360 mil', firms: 1_054_414, revenue: 271_442_349_972.14, averageAnnual: 257_434.32 },
  { label: 'R$ 360 mil a R$ 720 mil', firms: 807_937, revenue: 410_260_331_791.42, averageAnnual: 507_787.53 },
  { label: 'R$ 720 mil a R$ 1,8 milhão', firms: 631_277, revenue: 706_319_358_062.96, averageAnnual: 1_118_873.90 },
  { label: 'R$ 1,8 milhão a R$ 3,6 milhões', firms: 252_521, revenue: 641_090_424_681.05, averageAnnual: 2_538_760.83 },
  { label: 'R$ 3,6 milhões a R$ 4,8 milhões', firms: 27_258, revenue: 112_045_116_984.37, averageAnnual: 4_110_540.65 },
  { label: 'Fora das faixas detalhadas', firms: 6_237, revenue: 35_313_157_131.31, averageAnnual: 5_661_561.83 },
]

export const corporateIncomeTax2025 = [
  { regime: 'Lucro real', value: 219_711_000_000, share: 65.16 },
  { regime: 'Lucro presumido', value: 76_208_000_000, share: 22.60 },
  { regime: 'Simples Nacional', value: 16_114_000_000, share: 4.78 },
  { regime: 'Outros', value: 25_155_000_000, share: 7.46 },
]

/** Convert a monthly expense into paid work hours using the documented 220-hour convention. */
export function workHours(monthlyExpense: number, monthlyIncome = pofReference.minimumWage) {
  return monthlyExpense / monthlyIncome * pofReference.monthlyHours
}

/** Aggregate ratios are descriptive controls, not an effective rate for an individual firm. */
export function businessRatios() {
  return {
    averageAnnualRevenue: businessSummary.revenue / businessSummary.positiveRevenueFirms,
    averageMonthlyRevenue: businessSummary.revenue / businessSummary.positiveRevenueFirms / 12,
    collectionToRevenue: businessSummary.simplesCollection / businessSummary.revenue * 100,
    lowestBracketShare: businessBrackets[0].firms / businessSummary.positiveRevenueFirms * 100,
    zeroRevenueShare: businessSummary.zeroRevenueFirms / businessSummary.declarants * 100,
  }
}
