export type GlossaryEntry = {
  term: string
  definition: string
  caution: string
}

/** Shared plain-language definitions for concepts used across the dashboard. */
export const glossary: GlossaryEntry[] = [
  { term: 'Fluxo e estoque', definition: 'Fluxo é o que acontece durante um período; estoque é o que existe em uma data. Receita mensal é fluxo. Dívida acumulada é estoque.', caution: 'Somar estoques mensais como se fossem renda ou produção gera dupla contagem.' },
  { term: 'Renda e entradas', definition: 'Renda é o recurso recebido por trabalho, empresa, benefício ou investimento. Entradas bancárias também podem ser empréstimos, transferências próprias, reembolsos ou crédito.', caution: 'O total de entradas do extrato não mede a renda da pessoa.' },
  { term: 'Crédito e patrimônio', definition: 'Crédito antecipa poder de compra e cria uma obrigação futura. Patrimônio é o conjunto de ativos menos as dívidas.', caution: 'Comprar mais usando crédito não significa ter ficado mais rico.' },
  { term: 'Endividamento', definition: 'Endividamento mede o estoque de dívidas em relação a uma renda de referência. No BCB, a série das famílias usa a renda acumulada em 12 meses.', caution: 'Endividamento não é o mesmo que a parcela mensal paga.' },
  { term: 'Comprometimento de renda', definition: 'Comprometimento mede a parcela da renda mensal destinada ao serviço esperado das dívidas, como juros e amortizações.', caution: 'Duas famílias com a mesma dívida podem ter comprometimentos diferentes.' },
  { term: 'Liquidez e solvência', definition: 'Liquidez é conseguir pagar compromissos no curto prazo. Solvência é ter patrimônio e renda suficientes para sustentar as obrigações ao longo do tempo.', caution: 'Uma economia pode manter pagamentos por algum tempo e ainda estar acumulando um problema de solvência.' },
  { term: 'Déficit e dívida pública', definition: 'Déficit é o resultado negativo de um período. Dívida é o estoque acumulado de obrigações, afetado por déficits, juros, ativos e operações financeiras.', caution: 'Um déficit menor não reduz automaticamente a dívida.' },
  { term: 'PIB nominal, real e PPC', definition: 'PIB nominal usa os preços do período. PIB real remove o efeito da variação de preços. PPC ajusta diferenças de preços entre países para comparar poder de compra.', caution: 'Não se deve misturar conceitos, moedas e anos-base sem declarar o ajuste.' },
  { term: 'Conta corrente', definition: 'A conta corrente registra o saldo de bens, serviços, rendas e transferências correntes com o exterior.', caution: 'Um déficit externo pode ser financiável por algum tempo, mas aumenta a dependência de poupança estrangeira.' },
  { term: 'Produtividade', definition: 'Produtividade relaciona o produto aos insumos usados, como pessoas ocupadas, horas trabalhadas ou capital.', caution: 'Crescimento do PIB sem ganho de produtividade pode vir apenas de mais trabalho, capital ou consumo.' },
]
