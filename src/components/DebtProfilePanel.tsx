import { useEffect, useState } from 'react'
import { ArrowUpRight, Info } from 'lucide-react'
import { getDebtProfile } from '@/lib/data'
import { number, period } from '@/lib/format'
import { useTranslation } from '@/lib/i18n'
import type { DebtProfile } from '@/lib/debtProfile'

const indexLabels: Record<string, [string, string]> = {
  fixed:['Prefixada', 'Fixed rate'], inflation:['Índice de preços', 'Inflation linked'],
  floating:['Taxa flutuante', 'Floating rate'], exchange:['Câmbio', 'Exchange rate'], other:['Demais', 'Other'],
}
const holderLabels: Record<string, [string, string]> = {
  financial:['Instituições financeiras', 'Financial institutions'], funds:['Fundos de investimento', 'Investment funds'],
  pension:['Previdência', 'Pension funds'], foreign:['Não residentes', 'Non residents'],
  direct:['Tesouro Direto', 'Tesouro Direto'], government:['Governo', 'Government'],
  insurers:['Seguradoras', 'Insurers'], other:['Outros', 'Other'],
}

/** Keep every detailed debt measure in the same frozen Treasury report edition. */
export function DebtProfilePanel() {
  const { locale } = useTranslation()
  const english = locale === 'en'
  const [profile, setProfile] = useState<DebtProfile | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    let active = true
    getDebtProfile().then(value => { if (active) setProfile(value) })
      .catch(reason => { if (active) setError(String(reason instanceof Error ? reason.message : reason)) })
    return () => { active = false }
  }, [])
  const amount = (value: number) => `R$ ${number(value, 1)} ${english ? 'bn' : 'bi'}`
  const share = (value: number, total: number) => `${number(value / total * 100, 1)}%`
  return <section className="debt-profile" aria-labelledby="debt-profile-title">
    <div className="section-title"><span>{english ? 'TREASURY REPORT · FIXED EDITION' : 'RELATÓRIO DO TESOURO · EDIÇÃO FIXA'}</span><h2 id="debt-profile-title">{english ? 'Composition, maturities and financing conditions' : 'Composição, vencimentos e condições de financiamento'}</h2><p>{english ? 'Every figure below comes from the same October 2026 Federal Public Debt report annex. This edition is distinct from the more recent series above and below.' : 'Todos os números abaixo vêm do anexo da mesma edição, outubro de 2026, do Relatório Mensal da Dívida. Este recorte é separado das séries que podem ter datas mais recentes.'}</p></div>
    {error ? <div className="notice warning" role="alert">{error}</div> : !profile ? <div className="chart-loading" role="status">{english ? 'Loading Treasury annex…' : 'Carregando anexo do Tesouro…'}</div> : <>
      <div className="debt-profile-snapshot">
        <article className="panel"><span>{english ? 'Federal public debt · DPF' : 'Dívida Pública Federal · DPF'}</span><strong>{amount(profile.totalBillion)}</strong><small>{period(profile.period, 'monthly')}</small></article>
        <article className="panel"><span>{english ? 'Domestic federal securities · DPMFi' : 'Dívida mobiliária interna · DPMFi'}</span><strong>{amount(profile.internalBillion)}</strong><small>{share(profile.internalBillion, profile.totalBillion)} {english ? 'of DPF' : 'da DPF'}</small></article>
        <article className="panel"><span>{english ? 'External federal debt · DPFe' : 'Dívida federal externa · DPFe'}</span><strong>{amount(profile.externalBillion)}</strong><small>{share(profile.externalBillion, profile.totalBillion)} {english ? 'of DPF' : 'da DPF'}</small></article>
      </div>
      <div className="debt-profile-columns">
        <section className="panel"><div className="panel-heading"><div><h3>{english ? 'What adjusts the DPF stock' : 'Como o estoque da DPF é indexado'}</h3><p>{english ? 'Treasury categories; floating rate is broader than a single Selic-linked bond.' : 'Categorias do Tesouro; taxa flutuante não equivale apenas a um título atrelado à Selic.'}</p></div></div><div className="table-scroll"><table className="data-table debt-profile-table"><caption>{english ? 'Composition of DPF at the reference month' : 'Composição da DPF no mês de referência'}</caption><thead><tr><th>{english ? 'Indexation' : 'Indexador'}</th><th>{english ? 'Stock' : 'Estoque'}</th><th>{english ? 'Share' : 'Participação'}</th></tr></thead><tbody>{profile.indexers.map(item => <tr key={item.id}><th>{indexLabels[item.id][english ? 1 : 0]}</th><td>{amount(item.billion)}</td><td>{share(item.billion, profile.totalBillion)}</td></tr>)}</tbody></table></div></section>
        <section className="panel"><div className="panel-heading"><div><h3>{english ? 'What matures within 12, 24 and 36 months' : 'Quanto vence em 12, 24 e 36 meses'}</h3><p>{english ? 'Cumulative buckets from the DPF stock. They must not be added together.' : 'Faixas acumuladas do estoque da DPF. Não devem ser somadas entre si.'}</p></div></div><div className="table-scroll"><table className="data-table debt-profile-table"><caption>{english ? 'Cumulative contractual maturities of DPF' : 'Vencimentos contratuais acumulados da DPF'}</caption><thead><tr><th>{english ? 'Horizon' : 'Prazo'}</th><th>{english ? 'Stock due' : 'Estoque a vencer'}</th><th>{english ? 'Share of DPF' : 'Parcela da DPF'}</th></tr></thead><tbody>{([12,24,36] as const).map(months => { const value = profile.maturities[`upTo${months}Billion`]; return <tr key={months}><th>{english ? `Up to ${months} months` : `Até ${months} meses`}</th><td>{amount(value)}</td><td>{share(value, profile.totalBillion)}</td></tr> })}</tbody></table></div></section>
      </div>
      <div className="debt-profile-metrics">
        <section className="panel"><h3>{english ? 'Maturity and cost' : 'Prazo e custo'}</h3><dl><div><dt>{english ? 'Average DPF maturity' : 'Prazo médio da DPF'}</dt><dd>{number(profile.averageMaturityYears, 2)} {english ? 'years' : 'anos'}</dd></div><div><dt>{english ? 'Average DPF cost · trailing 12 months' : 'Custo médio da DPF · 12 meses'}</dt><dd>{number(profile.averageCost12mPercent, 2)}% {english ? 'per year' : 'ao ano'}</dd></div><div><dt>{english ? 'Average cost of DPMFi public-offer issuance · trailing 12 months' : 'Custo médio das emissões em oferta pública da DPMFi · 12 meses'}</dt><dd>{number(profile.issuanceCost12mPercent, 2)}% {english ? 'per year' : 'ao ano'}</dd></div></dl><p>{english ? 'The stock cost and the cost of new issuance cover different operations and should not be read as the same rate.' : 'O custo do estoque e o custo de novas emissões abrangem operações diferentes; não são a mesma taxa.'}</p></section>
        <section className="panel"><h3>{english ? 'Liquidity reserve' : 'Reserva de liquidez'}</h3><strong>{amount(profile.liquidityReserveBillion)}</strong><p>{english ? `The Treasury reports a liquidity index of ${number(profile.liquidityMonths, 1)} months. Reserve, maturing stock and gross financing needs have different definitions.` : `O Tesouro informa índice de liquidez de ${number(profile.liquidityMonths, 1)} meses. Reserva, estoque a vencer e necessidade bruta de financiamento têm definições diferentes.`}</p><div className="notice"><Info size={16}/><span>{english ? 'Maturities alone do not imply insolvency: refinancing, primary balances, interest and cash management also matter.' : 'Vencimentos isolados não indicam insolvência: refinanciamento, resultado primário, juros e gestão de caixa também importam.'}</span></div></section>
      </div>
      <section className="panel debt-profile-holders"><div className="panel-heading"><div><h3>{english ? 'Who holds domestic federal securities' : 'Quem detém os títulos federais internos'}</h3><p>{english ? 'Holder groups refer to DPMFi, not all DPF or all government debt.' : 'Os grupos de detentores se referem à DPMFi, não à DPF inteira nem a toda a dívida pública.'}</p></div></div><div className="table-scroll"><table className="data-table debt-profile-table"><caption>{english ? 'Treasury holder groups for DPMFi' : 'Grupos de detentores da DPMFi segundo o Tesouro'}</caption><thead><tr><th>{english ? 'Holder' : 'Detentor'}</th><th>{english ? 'Stock' : 'Estoque'}</th><th>{english ? 'Share of DPMFi' : 'Parcela da DPMFi'}</th></tr></thead><tbody>{profile.holders.map(item => <tr key={item.id}><th>{holderLabels[item.id][english ? 1 : 0]}</th><td>{amount(item.billion)}</td><td>{share(item.billion, profile.internalBillion)}</td></tr>)}</tbody></table></div></section>
      <div className="debt-profile-source"><p>{english ? 'Source: National Treasury, Monthly Federal Debt Report, October 2026, annex tables 2.4, 2.7, 3.1, 3.7, 4.2, 4.3 and 6.1. Values in current R$ billions, except years, rates and liquidity months.' : 'Fonte: Tesouro Nacional, Relatório Mensal da Dívida de outubro de 2026, tabelas 2.4, 2.7, 3.1, 3.7, 4.2, 4.3 e 6.1 do anexo. Valores em R$ bilhões correntes, salvo anos, taxas e meses de liquidez.'} <a href={profile.sourceUrl} target="_blank" rel="noreferrer">{english ? 'Open report' : 'Abrir relatório'} <ArrowUpRight size={13}/></a></p><details><summary>{english ? 'Source file and SHA-256' : 'Arquivo de origem e SHA-256'}</summary><a href={profile.annexUrl} target="_blank" rel="noreferrer">{english ? 'Download original annex' : 'Baixar anexo original'}</a><code>{profile.sourceSha256}</code></details></div>
    </>}
  </section>
}
