export type ForecastStatus = 'direction-consistent' | 'missed' | 'mixed' | 'pending'

export interface ForecastMetric {
  indicator: string
  forecast: string
  observed: string
  error?: string
}

export interface ForecastRecord {
  id: string
  issued: string
  issuedLabel: string
  target: string
  forecaster: string
  statement: string
  evidence: string
  status: ForecastStatus
  assessment: string
  metrics: ForecastMetric[]
  forecastSource: string
  forecastUrl: string
  resultSources: { label: string; url: string }[]
}

export interface ForecastRevision {
  issued: string
  value: number
}

export interface InstitutionalForecast {
  id: string
  institution: string
  issued: string
  issuedLabel: string
  targetYear: number
  indicator: 'PIB real'
  forecast: number
  observed: number
  forecastType: 'central' | 'conditional'
  revisions: ForecastRevision[]
  sourceLabel: string
  sourceUrl: string
  resultLabel: string
  resultUrl: string
  note: string
}

/** Signed error in percentage points: observed result minus frozen forecast. */
export function forecastError(record: InstitutionalForecast) {
  return record.observed - record.forecast
}

/** Aggregate accuracy is descriptive; sample size stays visible in the interface. */
export function summarizeInstitutionalForecasts(records: InstitutionalForecast[]) {
  if (!records.length) return { count: 0, medianForecast: null, meanAbsoluteError: null }
  const forecasts = records.map(record => record.forecast).sort((a, b) => a - b)
  const middle = Math.floor(forecasts.length / 2)
  const medianForecast = forecasts.length % 2 ? forecasts[middle] : (forecasts[middle - 1] + forecasts[middle]) / 2
  return { count: records.length, medianForecast, meanAbsoluteError: records.reduce((sum, record) => sum + Math.abs(forecastError(record)), 0) / records.length }
}

const gdp2025Result = {
  resultLabel:'IBGE · PIB de 2025',
  resultUrl:'https://agenciadenoticias.ibge.gov.br/agencia-sala-de-imprensa/2013-agencia-de-noticias/releases/45968-pib-cresce-2-3-em-2025-e-fecha-o-ano-em-r-12-7-trilhoes',
}

/** Comparable institutional snapshots for the same indicator, target and observed release. */
export const institutionalForecasts: InstitutionalForecast[] = [
  { id:'focus-2025', institution:'Focus · mediana do mercado', issued:'2024-12-30', issuedLabel:'30 dez. 2024', targetYear:2025, indicator:'PIB real', forecast:2.02, observed:2.3, forecastType:'central', revisions:[{ issued:'28 jun. 2024', value:1.98 },{ issued:'30 set. 2024', value:1.91 },{ issued:'30 dez. 2024', value:2.02 }], sourceLabel:'BCB · API de Expectativas', sourceUrl:"https://olinda.bcb.gov.br/olinda/servico/Expectativas/versao/v1/odata/ExpectativasMercadoAnuais?%24filter=Indicador%20eq%20'PIB%20Total'%20and%20DataReferencia%20eq%20'2025'%20and%20Data%20eq%20'2024-12-30'&%24format=json", note:'Mediana de 110 respondentes; não é uma previsão do Banco Central.', ...gdp2025Result },
  { id:'bcb-2025', institution:'Banco Central do Brasil', issued:'2024-12-19', issuedLabel:'dez. 2024', targetYear:2025, indicator:'PIB real', forecast:2.1, observed:2.3, forecastType:'central', revisions:[{ issued:'set. 2024', value:2.0 },{ issued:'dez. 2024', value:2.1 }], sourceLabel:'BCB · Relatório de Inflação, dez. 2024', sourceUrl:'https://www.bcb.gov.br/content/ri/relatorioinflacao/202412/ri202412b1p.pdf#page=1', note:'Projeção do corpo técnico do BCB, separada da mediana Focus.', ...gdp2025Result },
  { id:'fazenda-2025', institution:'Ministério da Fazenda · SPE', issued:'2024-11-18', issuedLabel:'nov. 2024', targetYear:2025, indicator:'PIB real', forecast:2.5, observed:2.3, forecastType:'central', revisions:[{ issued:'set. 2024', value:2.5 },{ issued:'nov. 2024', value:2.5 }], sourceLabel:'Fazenda · Boletim Macrofiscal, nov. 2024', sourceUrl:'https://www.gov.br/fazenda/pt-br/central-de-conteudo/publicacoes/conjuntura-economica/boletim-macrofiscal/2024/boletim-macrofiscal-novembro-vf.pdf#page=15', note:'Projeção oficial publicada antes do início do ano-alvo.', ...gdp2025Result },
  { id:'ipea-2025', institution:'Ipea', issued:'2024-12-18', issuedLabel:'18 dez. 2024', targetYear:2025, indicator:'PIB real', forecast:2.4, observed:2.3, forecastType:'central', revisions:[{ issued:'18 dez. 2024', value:2.4 }], sourceLabel:'Ipea · Visão Geral da Conjuntura', sourceUrl:'https://www.ipea.gov.br/portal/categorias/45-todas-as-noticias/noticias/15555-ipea-projeta-crescimento-de-3-5-do-pib-neste-ano-e-de-2-4-para-2025', note:'A publicação informou manutenção da projeção de 2,4%.', ...gdp2025Result },
  { id:'ifi-2025', institution:'IFI · Senado Federal', issued:'2024-12-19', issuedLabel:'dez. 2024', targetYear:2025, indicator:'PIB real', forecast:2.0, observed:2.3, forecastType:'central', revisions:[{ issued:'dez. 2024', value:2.0 },{ issued:'abr. 2025', value:1.8 }], sourceLabel:'IFI · RAF 95 e revisão no RAF 99', sourceUrl:'https://www12.senado.leg.br/ifi/pdf/raf99_abr2025.pdf#page=28', note:'A revisão de abril é preservada, mas o erro usa a previsão de dezembro.', ...gdp2025Result },
  { id:'imf-2025', institution:'FMI', issued:'2024-10-22', issuedLabel:'out. 2024', targetYear:2025, indicator:'PIB real', forecast:2.2, observed:2.3, forecastType:'central', revisions:[{ issued:'jul. 2024', value:2.4 },{ issued:'out. 2024', value:2.2 }], sourceLabel:'FMI · WEO, out. 2024', sourceUrl:'https://www.imf.org/-/media/files/publications/weo/2024/october/english/text.pdf#page=29', note:'Projeção do WEO para o Brasil.', ...gdp2025Result },
  { id:'world-bank-2025', institution:'Banco Mundial', issued:'2025-01-16', issuedLabel:'16 jan. 2025', targetYear:2025, indicator:'PIB real', forecast:2.2, observed:2.3, forecastType:'central', revisions:[{ issued:'16 jan. 2025', value:2.2 }], sourceLabel:'Banco Mundial · GEP, jan. 2025', sourceUrl:'https://thedocs.worldbank.org/en/doc/c50bc3c87bc2666b9e5fa6699b0b2849-0050012025/original/GEP-Jan-2025.pdf#page=92', note:'Publicado já no início do ano-alvo; não pertence ao corte comum de dezembro.', ...gdp2025Result },
]

/** Frozen public statements paired with later releases; no forecast is generated by the project. */
export const forecastRecords: ForecastRecord[] = [
  {
    id:'sachsida-2013-adjustment', issued:'2013-05-04', issuedLabel:'4 mai. 2013', target:'2015', forecaster:'Adolfo Sachsida',
    statement:'“2015 será o ano do ajuste”, em alerta sobre a deterioração fiscal e monetária.',
    evidence:'O vídeo original não foi localizado no canal atual. A data e a frase constam de uma retrospectiva publicada em 2015; portanto, a ficha preserva a alegação, mas não trata o conteúdo integral do vídeo como revisto.',
    status:'direction-consistent', assessment:'O sentido geral foi compatível com o desfecho: 2015 teve ajuste fiscal anunciado, recessão e inflação de dois dígitos. A frase não fixou valor para o PIB e, isoladamente, não prova uma previsão numérica da recessão.',
    metrics:[{ indicator:'PIB real', forecast:'Sem número publicado nesta evidência', observed:'−3,5%', error:'Não calculável' },{ indicator:'IPCA', forecast:'Sem número publicado nesta evidência', observed:'10,67%', error:'Não calculável' }],
    forecastSource:'Retrospectiva de 2015 · cópia do registro', forecastUrl:'https://diplomatizzando.blogspot.com/2015/12/um-cala-boca-para-os-vendidos-adolfo.html',
    resultSources:[{ label:'IBGE · PIB de 2015', url:'https://agenciadenoticias.ibge.gov.br/agencia-sala-de-imprensa/2013-agencia-de-noticias/releases/17902-pib-cai-3-5-em-2015-e-registra-r-6-trilhoes' },{ label:'IBGE · IPCA de 2015', url:'https://agenciadenoticias.ibge.gov.br/agencia-sala-de-imprensa/2013-agencia-de-noticias/releases/15413-em-dezembro-ipca-fica-em-0-96-e-fecha-2015-em-10-67' }],
  },
  {
    id:'focus-2014-gdp-2015', issued:'2014-12-31', issuedLabel:'dez. 2014', target:'2015', forecaster:'Mediana do mercado · Focus',
    statement:'No fim de 2014, a mediana para o crescimento do PIB em 2015 estava próxima de +0,5%.',
    evidence:'Valor reconstruído do gráfico anual do Tesouro com fonte no Relatório Focus. É uma mediana de instituições, não previsão do Banco Central.',
    status:'missed', assessment:'A direção foi errada. O PIB recuou 3,5%; a diferença entre a previsão aproximada e o resultado revisado foi de cerca de 4,0 pontos percentuais.',
    metrics:[{ indicator:'PIB real', forecast:'+0,5% aproximadamente', observed:'−3,5%', error:'−4,0 p.p.' }],
    forecastSource:'Tesouro Nacional · Relatório Anual da Dívida 2014', forecastUrl:'https://cdn.tesouro.gov.br/sistemas-internos/apex/producao/sistemas/thot/arquivos/publicacoes/27670_1638791/RAD%202014.pdf',
    resultSources:[{ label:'IBGE · Contas Nacionais 2015 revisadas', url:'https://agenciadenoticias.ibge.gov.br/agencia-sala-de-imprensa/2013-agencia-de-noticias/releases/17902-pib-cai-3-5-em-2015-e-registra-r-6-trilhoes' }],
  },
  {
    id:'sachsida-2015-outlook-2016', issued:'2015-12-26', issuedLabel:'26 dez. 2015', target:'2016', forecaster:'Adolfo Sachsida',
    statement:'PIB −2,5%; inflação 10%; déficit primário do setor público consolidado 3% do PIB; desemprego 10%.',
    evidence:'Números preservados em republicação do antigo blog do autor. Como o original não está disponível, a procedência é indicada como republicação.',
    status:'mixed', assessment:'Acertou recessão e déficit elevado, mas com magnitudes diferentes. A inflação ficou 3,71 p.p. abaixo da previsão e o desemprego médio, 1,5 p.p. acima.',
    metrics:[{ indicator:'PIB real', forecast:'−2,5%', observed:'−3,3%', error:'−0,8 p.p.' },{ indicator:'IPCA', forecast:'10,0%', observed:'6,29%', error:'−3,71 p.p.' },{ indicator:'Resultado primário', forecast:'−3,0% do PIB', observed:'−2,47% do PIB', error:'+0,53 p.p.' },{ indicator:'Desemprego médio', forecast:'10,0%', observed:'11,5%', error:'+1,5 p.p.' }],
    forecastSource:'Republicação do blog de Adolfo Sachsida', forecastUrl:'https://diplomatizzando.blogspot.com/2015/12/previsoes-para-2016-adolfo-sachsida.html',
    resultSources:[{ label:'IBGE · PIB de 2016', url:'https://agenciadenoticias.ibge.gov.br/agencia-sala-de-imprensa/2013-agencia-de-noticias/releases/22936-em-2016-pib-chega-a-r-6-3-trilhoes-e-cai-3-3-em-volume' },{ label:'IBGE · IPCA de 2016', url:'https://agenciadenoticias.ibge.gov.br/agencia-sala-de-imprensa/2013-agencia-de-noticias/releases/9734-em-dezembro-ipca-sobe-0-30-e-acumula-6-29-em-2016' },{ label:'BCB · resultado primário de 2016', url:'https://www.bcb.gov.br/detalhenoticia/48/noticia' },{ label:'IBGE · desemprego médio de 2016', url:'https://agenciadenoticias.ibge.gov.br/media/com_mediaibge/arquivos/a3bce5db703d628a23b59fb333e80ee7.pdf' }],
  },
  {
    id:'sachsida-2026-recession', issued:'2026-12-05', issuedLabel:'5 dez. 2026', target:'2027–2028', forecaster:'Adolfo Sachsida',
    statement:'Recessão em 2027 e risco de que ela se transforme em depressão econômica por volta de junho ou julho de 2028, condicionado às decisões de política econômica.',
    evidence:'Artigo assinado pelo próprio autor. “Depressão” não recebeu limiar numérico e “recessão” não foi definida como queda anual ou dois trimestres consecutivos.',
    status:'pending', assessment:'Ainda não há resultado. A recessão só poderá ser comparada depois das divulgações de 2027. A parte sobre depressão permanecerá não pontuável se não houver critério mensurável publicado antes do desfecho.',
    metrics:[{ indicator:'PIB real de 2027', forecast:'Recessão, sem magnitude', observed:'Aguardando divulgação', error:'Pendente' },{ indicator:'Depressão em 2028', forecast:'Risco condicional, sem limiar', observed:'Aguardando divulgação', error:'Sem critério numérico' }],
    forecastSource:'O Trovador · artigo de Adolfo Sachsida', forecastUrl:'https://otrovador.com/2026/12/05/a-necessidade-de-uma-politica-economica-que-minimize-os-riscos-de-cauda', resultSources:[],
  },
]
