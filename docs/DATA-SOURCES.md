# Fontes e cobertura

O catálogo executável é `catalog/catalog.json`. Cada entrada contém código, unidade, frequência, provedor, URL, definição, transformação e observações. O manifesto publicado registra cobertura efetiva por país; o intervalo entre primeiro e último ponto não garante ausência de lacunas internas.

Cada página de detalhe reaproveita essa definição em um bloco de leitura simples: o que o indicador mede, como ler unidade e frequência e qual cuidado evita interpretações erradas. A ressalva técnica continua no mesmo catálogo para que explicação e coleta não divirjam.

O quadro de `#solvency` cruza somente os meses com valores publicados em todas as cinco séries mensais do catálogo: varejo dessazonalizado (IBGE), endividamento, comprometimento da renda, inadimplência de pessoas físicas e juros médios do crédito (BCB). A diferença anual subtrai o valor do mesmo mês do ano anterior; sem esse valor, exibe ausência. Para varejo a diferença é em pontos de índice, e para as quatro taxas é em pontos percentuais. Os denominadores são diferentes, por isso não há soma, nota geral nem inferência automática de insolvência. Renda domiciliar mediana (anual) e PIB real (trimestral) não são convertidos em observações mensais.

| Grupo | Origem e integração | Limites |
| --- | --- | --- |
| Atividade, população, infraestrutura e comparações | [Banco Mundial WDI API](https://datahelpdesk.worldbank.org/knowledgebase/articles/889392-about-the-indicators-api-documentation) | Metadados de cada série identificam produtores nacionais e internacionais; cobertura irregular. Não preencher lacunas. |
| Contrafactual de PIB por habitante | [WDI · PIB per capita em PPC](https://data.worldbank.org/indicator/NY.GDP.PCAP.PP.KD) e [fator PPC](https://data.worldbank.org/indicator/PA.NUS.PPP) | O agregado WLD define apenas uma trajetória mundial. A conversão usa o fator brasileiro de 2021, coerente com Int$ constantes de 2021; não usa câmbio de mercado nem estima causalidade. |
| Trajetórias históricas de seis países | [WDI · PIB por habitante em PPC](https://data.worldbank.org/indicator/NY.GDP.PCAP.PP.KD), população, formação bruta de capital fixo e valor adicionado da indústria de transformação | Pacote estático `trajectories-gdp-ppp.json`, separado das 12 nações do catálogo. PIB por habitante usa dólares internacionais constantes de 2021 e anos comuns desde 1990; escala e estrutura usam o primeiro ano comum às quatro medidas, 1995 na edição inicial. O índice é 1990 = 100 por país, preservando lacunas. A série não documenta a transformação finlandesa anterior a 1990 nem identifica causas. Hashes das respostas WDI ficam no pacote. |
| Comércio exterior e commodities | [Banco Mundial · WDI](https://data.worldbank.org/topic/trade) | Exportações e importações das contas nacionais; corrente de mercadorias, termos de troca e composição de combustíveis, minérios/metais e alimentos. Participação na pauta não mede volume, produtividade ou benefício econômico sozinha. |
| Renda domiciliar média e mediana | [IBGE · SIDRA 7533](https://sidra.ibge.gov.br/tabela/7533) e [SIDRA 7438](https://sidra.ibge.gov.br/tabela/7438) | PNAD Contínua anual. Média real por morador e limite do percentil 50, ambos a preços médios do último ano publicado; série começa em 2012. |
| Endividamento das famílias | [BCB · SGS 29037](https://dadosabertos.bcb.gov.br/dataset/29037-endividamento-das-familias-com-o-sistema-financeiro-nacional-em-relacao-a-renda-acumulada-dos) | Estoque de dívida no sistema financeiro dividido pela renda acumulada em 12 meses. Não é comprometimento mensal da renda com prestações. |

| Cesta do brasileiro | [IBGE · POF 2017–2018](https://agenciadenoticias.ibge.gov.br/agencia-sala-de-imprensa/2013-agencia-de-noticias/releases/29490-pof-2017-2018-cerca-de-da-renda-disponivel-das-familias-brasileiras-e-nao-monetaria) e [DIEESE · cesta básica](https://www.dieese.org.br/analisecestabasica/2026/202611cestabasica/index.html?page=2) | Valores per capita da POF são históricos e viram horas somente pela convenção explícita de 220 horas ao salário mínimo de 2018. A leitura de alimentação de novembro de 2026 é média das 27 capitais. Componentes não isolados pela divulgação permanecem sem valor. |
| Empresas do Simples Nacional | [Receita Federal · Grandes Números 2020–2025](https://www.gov.br/receitafederal/pt-br/centrais-de-conteudo/publicacoes/estudos/simples-nacional) e [arrecadação 2025](https://www.gov.br/receitafederal/pt-br/centrais-de-conteudo/publicacoes/relatorios/arrecadacao-federal/2025/analisemensal-dez-2025.pdf/%40%40download/file#page=31) | Declarações de receita bruta, emprego e folha. Faturamento não é lucro. O resumo anual excede a soma das seis faixas em 6.237 empresas e R$ 35,3 bilhões; a diferença é exibida como não classificada. A arrecadação agregada não é alíquota efetiva individual. |
| DEC e FEC | [ANEEL · indicadores coletivos de continuidade](https://dadosabertos.aneel.gov.br/dataset/indicadores-coletivos-de-continuidade-dec-e-fec) | Resultado nacional desde 2022, primeira cobertura da edição CKAN integrada: para cada mês, pondera o indicador de cada conjunto por `NumCon`; soma os 12 resultados mensais. Ano corrente incompleto fica fora. DEC é horas e FEC é número de interrupções por consumidor. |
| Produtividade do trabalho | [Banco Mundial · WDI](https://data.worldbank.org/indicator/SL.GDP.PCAP.EM.KD) | PIB por pessoa ocupada em PPC constante de 2021. O emprego usa estimativas de OIT, ONU e outras fontes; valores recentes podem ser preliminares. |
| Produtividade, capital e complexidade | [OIT · ILOSTAT](https://ilostat.ilo.org/data/), [Penn World Table 11.0](https://www.rug.nl/ggdc/productivity/pwt/), [Harvard Growth Lab · Atlas](https://atlas.hks.harvard.edu/), WDI e [FMI · ICSD](https://data.imf.org/en/Datasets/ICSD) | A PWT cobre 1988–2023 com observações anuais para os 12 países; PTF é contabilidade do crescimento e estoque de capital é reindexado por país para 2021 = 100. Produtividade por hora é modelada; complexidade mede a composição exportadora. Investimento público usa a coluna `igov_rppp` do ICSD 2021, em PPC de 2017, com cobertura até 2019 e conceito de governo geral. |
| Pobreza a US$ 8,30/dia | [Banco Mundial · PIP/WDI](https://data.worldbank.org/indicator/SI.POV.UMIC) | PPC de 2021. Os anos de pesquisa não coincidem entre todos os países; rankings de redução só são comparáveis quando fixam a mesma janela. |
| Riqueza não humana por habitante | [Banco Mundial Wealth Accounts 2024](https://datacatalog.worldbank.org/search/dataset/0042066/wealth-accounting), API fonte 59 | Riqueza abrangente menos capital humano, ambos em US$ correntes e da mesma edição. Cobertura 1995–2020; não usar a diferença entre componentes reais encadeados. |
| Cobertura da coleta de resíduos | [Banco Mundial What a Waste 3.0](https://datacatalog.worldbank.org/search/dataset/0039597/what-a-waste-global-database) | Indicador nacional de população atendida. Cada país preserva o ano do Codebook; não é série anual contínua nem substitui população por domicílios ou peso de resíduos. |
| Atendimento por rede coletora de esgoto | [Ministério das Cidades · SINISA](https://www.gov.br/cidades/pt-br/acesso-a-informacao/acoes-e-programas/saneamento/sinisa/resultados-sinisa/resultados-sinisa) | Brasil, 2023: 59,70% da população total. Fonte consolidada por UF/Macrorregião/Brasil, aba Atendimento, linha TOTAL NACIONAL. O hash do XLSX de origem fica na proveniência da série. |
| Domicílios com coleta e tratamento de esgoto | [Ministério das Cidades · SINISA](https://www.gov.br/cidades/pt-br/acesso-a-informacao/acoes-e-programas/saneamento/sinisa/resultados-sinisa/resultados-sinisa) | Brasil, 2023: 45,51% dos domicílios totais. A definição e o denominador diferem da rede coletora e do saneamento gerenciado com segurança. |
| IPCA, INPC, Selic, PTAX, contas públicas e crédito | [BCB SGS](https://dadosabertos.bcb.gov.br/) | IPCA/INPC são produzidos pelo IBGE; BCB é republicador. Janela de cinco anos por chamada, intervalos recentes de dois anos nas atualizações. |
| IGP-M | [FGV IBRE](https://portalibre.fgv.br/igp), republicado no [SGS 189](https://www3.bcb.gov.br/sgspub/consultarvalores/consultarValoresSeries.do?method=consultarSeries&series=189) | Índice diferente do IPCA; início em junho de 1989. Não comparar como cestas idênticas. |
| PIB trimestral, indústria, trabalho e analfabetismo | [API SIDRA](https://apisidra.ibge.gov.br/) | Classificações e variáveis fixadas no catálogo. PNAD Contínua a partir de 2012, sem emenda à antiga PME. |
| Saldo de vínculos formais | [MTE · Novo Caged](https://www.gov.br/trabalho-e-emprego/pt-br/assuntos/estatisticas-trabalho/novo-caged) | Brasil, jul/2024 a ago/2026: Tabela 2 de cada competência, linha Brasil, coluna de saldo mensal sem ajuste. É fluxo de admissões menos desligamentos, não estoque nem pessoas ocupadas. O ZIP de origem e seu hash ficam na proveniência; o arquivo de out/2025 traz título interno incorretamente repetindo setembro. |
| IDH, educação, longevidade e RNB PPC | [PNUD HDR 2025](https://hdr.undp.org/data-center/documentation-and-downloads) | Edição congelada, histórico 1990–2023. PPC em dólares internacionais de 2021. Não mudar edição sem revisão metodológica. |
| Dívida do governo geral internacional | [IMF DataMapper API](https://www.imf.org/external/datamapper/api/v1/GGXWDG_NGDP/BRA) | API mistura origens observadas e estimadas. Rotulamos estimativa/base mista; excluímos anos a partir do ano corrente. Não equivale à definição nacional da DBGG. |
| Resultado primário internacional | [FMI · Fiscal Monitor](https://www.imf.org/external/datamapper/datasets/FM), série `GGXONLB_G01_GDP_PT` | Governo geral, em % do PIB. O ano corrente é marcado como estimativa; anos anteriores são o histórico publicado pela edição de outubro de 2026 e ainda podem conter estimativas da equipe ou revisões. Não equivale ao resultado nominal. |
| Dívida pública federal | [Tesouro Transparente · Estoque da DPF](https://www.tesourotransparente.gov.br/ckan/dataset/estoque-da-divida-publica-federal) | CSV em reais correntes. Agregação mensal da dívida interna e externa em poder do mercado, convertida para R$ milhões; carteira do Banco Central excluída. Na validação de 27/10/2026, a série terminava em agosto de 2026. |
| Perfil da dívida pública federal | [Tesouro Nacional · RMD outubro de 2026](https://www.tesourotransparente.gov.br/publicacoes/relatorio-mensal-da-divida-rmd/2026/10) e [anexo XLSX original](https://thot-arquivos.tesouro.gov.br/publicacao-anexo/29772) | Recorte congelado em `debt-profile-2026-10.json`. Tabelas 2.4, 2.7, 3.1, 3.7, 4.2, 4.3 e 6.1. DPF inclui dívida interna e externa em mercado; detentores se referem somente à DPMFi. Vencimentos de 12/24/36 meses são acumulados e não devem ser somados. Custo médio da DPF e custo das emissões da DPMFi cobrem universos diferentes. Reserva de liquidez não é necessidade bruta de financiamento. O coletor concilia os totais das tabelas e registra SHA-256 do anexo. |
| Aprendizagem e conclusão escolar | [Inep · planilha nacional Ideb/Saeb 2025](https://download.inep.gov.br/ideb/resultados/divulgacao_brasil_ideb_2025.zip) e [UNESCO UIS · perfil ODS 4 Brasil](https://download.uis.unesco.org/SDG4/SDG4-Profile-Brazil.pdf) | O Saeb mostra notas de matemática e língua portuguesa para anos iniciais, anos finais e ensino médio, todas as redes, 2005–2025. As notas não são percentuais de alunos proficientes. A conclusão da educação secundária superior usa a medida UIS 4.1.2 para ambos os sexos, 2013–2023; foi transcrita da tabela publicada e fixada ao SHA-256 do PDF. As duas medidas têm populações, calendários e escalas distintos. |
| Inventário de obras | [Obrasgov · API de dados abertos](https://api-publica.obrasgov.gestao.gov.br/obras/docs) | Todos os registros classificados como `Obra` na edição indicada em `works-index.json`, entre as intervenções cadastradas. A coleta pagina cadastro, execução física e empenhos, une pelo ID oficial e publica um arquivo por UF; registros com UF nula ficam em `NI` (não informada). Investimento previsto não é custo final; pagamentos cobrem apenas campos informados nos empenhos da API. Múltiplos registros físicos não são reduzidos a um percentual conjunto. O cadastro não abrange necessariamente todas as obras públicas do Brasil. |
| Salário mínimo real | Cálculo sobre SGS 1619 e 188 | Salário nominal × INPC dez/2025 ÷ INPC do mês. Qualquer mês ausente no intervalo invalida o resultado. Período anterior ao real não é convertido silenciosamente. |

## Conceitos que não devem ser misturados

- PIB real anual, nominal em dólares, PPC por habitante e variação trimestral são séries distintas.
- A série trimestral principal compara o mesmo trimestre do ano anterior; a série dessazonalizada compara o trimestre imediatamente anterior.
- Desemprego, participação, nível de ocupação e pessoas ocupadas têm denominadores/unidades diferentes. Trimestres móveis mensais da PNAD não são trimestres independentes e não devem ser somados.
- A PTAX é taxa de referência diária, não cotação comercial instantânea de uma mesa de negociação.
- DBGG, DLSP e DPF não são intercambiáveis. Resultado primário/nominal BCB expressos como NFSP recebem fator −1 no catálogo para apresentar superávit positivo. Juros nominais conservam o sinal de despesa.
- Salário mínimo é distinto de rendimento médio do trabalho. Ambos aparecem em séries separadas.
- O analfabetismo internacional é 100 menos a alfabetização de adultos na mesma série. Isso não o torna idêntico a todas as definições nacionais.
- PIB por pessoa ocupada mede produtividade média aparente, não salário, horas trabalhadas nem produtividade total dos fatores.
- Na dívida, 82,9% do PIB em setembro de 2026 é a DBGG observada na definição do BCB. Os 97,8% do FMI são projeção anual de 2026 no conceito internacional; não são uma observação mensal equivalente.

## Auditoria de governos e medidas tributárias

A linha do tempo registra resultados negativos e positivos sem transformar coincidência temporal em causalidade. Cada item informa o governo em exercício, o responsável institucional e a fonte primária. Comparações recebidas como imagem são tratadas como alegações até serem reproduzidas em uma série oficial.

O comparador `#governments` atribui cada ano ao presidente em exercício em 31 de dezembro, para que anos de transição não sejam contados duas vezes. A tabela mostra quantos anos têm dados. Médias, valores inicial/final e crescimento composto são descrições da janela; cenário internacional, Congresso, Banco Central, governos subnacionais, defasagens e políticas herdadas impedem inferência causal direta.

Para tributação, a classificação distingue criação, substituição, aumento, redução, ampliação de base, restrição de benefício, extinção e transição. O recorte cobre mudanças federais materiais desde 1988: criação ou fim de tributo, substituição de regime e alteração com efeito amplo ou fiscalmente relevante em alíquota, base ou benefício. Não pretende listar cada ajuste técnico setorial, atualização de tabela, ato infralegal ou decisão individual. A EC 132/2023 e a LC 214/2025 são mostradas como substituição gradual, não como três cobranças adicionais isoladas.

### Inventário tributário desde 1988

A página `#taxes` usa atos do Planalto, fichas de tramitação da Câmara e do Senado, decisões do STF e publicações oficiais da Receita, Tesouro e Ministério da Fazenda. “Autor” significa o autor formal da proposição. A ficha separa essa autoria da autoridade que sancionou, promulgou, editou, vetou ou rejeitou a medida. Sanção sem veto registra que o presidente aceitou juridicamente a lei enviada pelo Congresso; não demonstra que o Executivo tenha redigido ou apoiado individualmente cada emenda parlamentar. Emenda constitucional é promulgada pelo Congresso; o presidente mostrado é contexto de governo, não autoridade sancionadora. O fim da CPMF, por exemplo, aparece no governo Lula II, mas é atribuído à rejeição da prorrogação pelo Senado, contrária à proposta do Executivo.

A edição atual contém 49 marcos federais: 11 nos governos Lula I–II e 20 no Lula III. A ampliação inclui a prorrogação da CPMF, a tabela regressiva do IR sobre aplicações, o Simples Nacional, o REIDI, aumentos de CSLL e IOF, o imposto temporário sobre exportações de petróleo, a retirada do ICMS dos créditos de PIS/Cofins, a tributação de apostas, o limite do Perse, o imposto sobre pequenas remessas, o IOF de 2025 e a segunda regulamentação da reforma. Benefícios e reduções permanecem no mesmo recorte para evitar seleção apenas de medidas arrecadatórias.

“Substituição” descreve a arquitetura agregada da reforma, não neutralidade para cada produto. A água mineral natural NCM 2201.10.00 tinha alíquota federal zero de PIS/Pasep e Cofins, conforme a Solução de Consulta Cosit 191/2024. O produto não aparece no Anexo I da LC 214/2025, de alíquota zero, nem no Anexo VII, de redução de 60%. Com a Resolução do Senado 61/2026 e a regra transitória, a incidência nominal em 2027 é CBS de 10,4% mais IBS de 0,1%, antes dos créditos. A comparação não significa que a carga total anterior fosse zero: ICMS e outros componentes já podiam incidir.

O corte linear de benefícios é mostrado separadamente da reforma do consumo. A LC 224/2025 aplicou, em 2026, 10% da alíquota-padrão às isenções e alíquotas zero abrangidas, além de fórmulas específicas para alíquotas reduzidas, bases, créditos e lucro presumido. A LC 239/2026 elevou esses redutores para 20%, com produção de efeitos dependente da anterioridade aplicável a cada tributo. Imunidades constitucionais, cesta básica e outras exceções expressas não são tratadas como aumento.

Os totais por governo contam marcos documentados no inventário, não “impostos criados” nem impacto financeiro equivalente. Medidas mistas contam como substituição para impedir que a reforma do consumo ou regimes de crédito sejam somados automaticamente como aumento. A Cosip/CIP permanece em anexo: a EC 39/2002 autorizou uma contribuição municipal ou distrital e não criou tributo federal uniforme.

O “custo observado” só exibe arrecadação quando a fonte publica um valor compatível. Quando um tributo é municipal, não tem série isolada ou ainda está em transição, a ausência é declarada em vez de estimar um custo por cidadão. Os marcos de carga tributária de 1991 e 2024/2025 pertencem a edições metodológicas diferentes e não formam, sozinhos, uma série homogênea.

O gráfico anual de poder de compra reutiliza a série mensal do IPCA (SGS 433, origem IBGE). Para cada ano completo, calcula a variação do poder de compra do mesmo valor nominal; não converte cruzeiros de 1991 em reais e não mistura inflação com evolução salarial.

O arrecadômetro toma como base fixa os R$ 4.127.232 milhões da carga tributária bruta do governo geral em 2025, publicados como dado preliminar pela STN no Boletim CTB 2025. O navegador multiplica esse total pela fração transcorrida do calendário atual e mostra os ritmos equivalentes por dia e segundo. Não há consulta ao Impostômetro, extrapolação de sazonalidade ou alegação de arrecadação oficial instantânea.

O comparador por UF usa 2023, último exercício completo comum na edição consultada das duas bases. A [Receita Federal](https://www.gov.br/receitafederal/dados/arrecadacao-estado.csv/view) fornece valores mensais por tributo e UF; o painel soma os 12 meses e todas as rubricas publicadas. O [Tesouro Nacional](https://www.tesourotransparente.gov.br/ckan/dataset/transferencias-da-uniao-total-por-estado) fornece, em R$ milhões correntes e regime de caixa, transferências obrigatórias e discricionárias; o painel soma as duas categorias nos 12 meses. O retrato congelado, consultado em 03/11/2026, contém as 27 UFs, R$ 2.318.120,1 milhões arrecadados e R$ 260.025,8 milhões transferidos.

## Brasil por estado

O pacote `public/data/regions/states.json` é separado das séries internacionais e cobre as 27 UFs. A atualização consulta tabelas do SIDRA e preserva o período de cada observação:

| Indicador | Fonte | Cobertura usada |
|---|---|---|
| PIB total | [IBGE, tabela 5938](https://sidra.ibge.gov.br/tabela/5938) | 2002–2023, valores correntes |
| PIB por habitante | Contas Regionais e população estimada, tabelas 5938 e 6579 | Derivado quando os dois anos coincidem; 2023 usa a razão oficial da UF sobre o Brasil |
| Crescimento real do PIB | [IBGE, Contas Regionais 2023](https://www.ibge.gov.br/estatisticas/economicas/contas-nacionais/9054-contas-regionais-do-brasil.html) | Variação em volume de 2023 |
| Renda mediana | [IBGE, tabela 7438](https://sidra.ibge.gov.br/tabela/7438) | Percentil 50 da renda domiciliar per capita, 2012–2025 |
| Desemprego | [IBGE, tabela 4099](https://sidra.ibge.gov.br/tabela/4099) | Trimestres calendários, 2012–2026 |
| Informalidade | [IBGE, ODS 8.3.1](https://sidra.ibge.gov.br/tabela/9535) | Pessoas ocupadas de 15 anos ou mais, 2016–2025 |
| Pobreza regional | [IBGE, ODS P1.1.1](https://sidra.ibge.gov.br/tabela/10660) | Linha regional, 2012–2025 |
| Saneamento | [IBGE, Censo 2022](https://sidra.ibge.gov.br/tabela/6805) | Rede geral, pluvial ou fossa ligada à rede |
| Homicídios intencionais | [IBGE, ODS 16.1.1](https://sidra.ibge.gov.br/tabela/6606) | Taxa por 100 mil habitantes, 2000–2024 |
| Ideb, anos finais | [Inep, Ideb 2023](https://download.inep.gov.br/ideb/apresentacao_ideb_2023.pdf) | Resultado total por UF em 2023 |

A malha coroplética vem da API de Malhas do IBGE em qualidade mínima e é guardada localmente. O navegador não consulta provedores externos. Ranking e pares usam o último valor não nulo de cada UF, sempre com o período exposto. “Pares” significa somente proximidade no indicador selecionado; não é controle causal nem classificação estrutural.

A razão “transferido ÷ arrecadado” não é balanço de quanto cada população pagou e recebeu. A arrecadação é atribuída ao local do recolhimento e pode se concentrar na sede da empresa; a série do Tesouro cobre governos estaduais, não municípios, benefícios sociais, salários federais, compras, obras ou demais gastos diretos da União. Valores acima de 100% indicam apenas que as transferências deste recorte superaram a arrecadação federal registrada na UF naquele ano.

## Previsões contra resultados

O arquivo de previsões é editorial e versionado no código. Cada ficha preserva a data, o horizonte, o texto ou os números, a qualidade da evidência, a fonte da previsão e a fonte do resultado. O erro em pontos percentuais só é calculado para conceitos comparáveis. Direção correta sem magnitude não recebe erro numérico; previsão condicional sem limiar permanece não pontuável.

O registro de 4 de maio de 2013 atribuído a Adolfo Sachsida é sustentado por retrospectiva publicada em 2015, pois o vídeo original não foi localizado. A ficha não afirma ter revisto o conteúdo integral. Para 2015, o resultado usa PIB revisado de −3,5% e IPCA de 10,67% do IBGE. Para 2016, PIB e IPCA vêm do IBGE, resultado primário do Banco Central e desemprego médio da PNAD Contínua. O alerta de dezembro de 2026 permanece pendente e não define numericamente “depressão”.

## Monitor de risco de recessão

O monitor usa 18 sinais independentes. Cada classificação é reproduzível a partir do snapshot publicado e da regra mostrada na própria tabela. A contagem não usa pesos: informa apenas quantos sinais válidos estão em desaceleração, neutros ou em expansão. Dados ausentes e conectores com erro ficam fora do denominador.

- Atividade: PIB trimestral dessazonalizado, IBC-Br, indústria, varejo e serviços.
- Famílias: emprego formal, desemprego, inadimplência e comprometimento de renda.
- Empresas: investimento, inadimplência e juros reais ex ante.
- Fiscal: resultado primário e juros nominais acumulados em 12 meses.
- Inflação: expectativa Focus suavizada para os próximos 12 meses.
- Setor externo: PTAX, reservas no conceito liquidez e transações correntes.

O IBC-Br não é chamado de “PIB mensal”; sua cobertura é menos abrangente que as Contas Nacionais. A expectativa Focus é dos respondentes da pesquisa e não do Banco Central. O juro real ex ante é derivado pela fórmula de Fisher. A datação de recessões continua sendo uma avaliação retrospectiva do Codace/FGV; o painel não substitui essa datação.

## Pendências explícitas

- `roads-paved`: código histórico WDI não disponível na API consultada; requer edição arquivada e verificação dos universos nacionais.
- `formal-jobs`: a primeira cobertura auditada é jul/2024 a ago/2026. A extensão para trás exige arquivos oficiais por competência e tratamento explícito de ajustes retroativos; a quebra de captação de 2020 continua indicada na linha do tempo.
- `rail-efficiency`, `port-efficiency`, `waste-controlled`: exigem validação de cobertura, comparabilidade e agregação nacional para entrarem no catálogo recorrente. O pacote IDMI 2023 congelado não substitui essas lacunas por proxies. O CPPI 2025 recebido traz resultados por porto e uma série 2020–2025, mas não uma agregação nacional ponderada e, portanto, não substitui essa pendência.
- As planilhas SINISA 2023 de resíduos, águas pluviais e gestão municipal recebidas foram auditadas. Elas contêm registros municipais, com participação e campos não calculáveis; não foram usadas para calcular uma taxa nacional por média simples. A cópia adicional da planilha de gestão municipal tem o mesmo SHA-256 da primeira.
- `fraser`: o arquivo EFW 2026 recebido contém o painel anual internacional até 2024, mas o download é gratuito e as condições orientam que outros usuários sejam encaminhados ao arquivo original. Sem autorização inequívoca de redistribuição, os valores não são republicados; não há proxy substituta.

## Proveniência, revisão e direitos

Respostas aceitas recebem SHA-256 sobre os bytes originais, URL, ETag e Last-Modified quando fornecidos. Originais gzip ficam em `.cache/raw`; snapshots de evidência são arquivados pelo fluxo de publicação, com retenção limitada. `revisions.json` registra alterações e remoções detectadas entre coletas. A primeira coleta não recria vintages históricos.

Uma fonte com falha não sobrescreve o arquivo válido. O manifesto sinaliza a falha e a data de sucesso anterior. Mudanças políticas e metodológicas só entram na linha do tempo com fonte primária; não presumimos causalidade ou intenção a partir de coincidência temporal.

As bases mantêm suas condições próprias: [licenças BCB](https://dadosabertos.bcb.gov.br/), [termos do Banco Mundial](https://www.worldbank.org/en/about/legal/terms-of-use-for-datasets), [termos FMI](https://www.imf.org/en/About/Terms-of-Use), [PNUD](https://hdr.undp.org/data-center/documentation-and-downloads) e [Fraser](https://efotw.org/economic-freedom/citations). Acesso público não dispensa atribuição nem transfere direitos sobre fontes terceiras. Os metadados preservam a autoria original; o painel não apresenta apoio institucional dessas organizações.
