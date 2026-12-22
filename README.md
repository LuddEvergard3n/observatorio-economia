# Cairu — Observatório Brasileiro de Economia

Painel público da economia brasileira e de 11 países de comparação: Estados Unidos, Chile, Argentina, Paraguai, Uruguai, México, Colômbia, Peru, China, Índia e África do Sul.

O nome homenageia José da Silva Lisboa, o Visconde de Cairu. O endereço técnico do projeto foi preservado para não quebrar links publicados.

**Site:** https://luddevergard3n.github.io/observatorio-economia/

O intervalo de consulta é 1988–2026, respeitando a cobertura de cada fonte. Não existe preenchimento artificial de anos ausentes. Datas de referência, coleta e mudanças metodológicas são distintas. A atualização horária consulta as fontes; não transforma pesquisas mensais ou anuais em medições em tempo real.

## Recursos

- Panorama com PIB, IPCA, Selic, desemprego, dólar PTAX e dívida bruta, incluindo uma síntese móvel dos 20 últimos anos completos do crescimento real brasileiro, calculada da própria série anual.
- Catálogo por área, pesquisa, comparações entre 12 países e filtros compartilháveis por URL.
- `#trajectories` compara Brasil, Finlândia, Grécia, Coreia do Sul, Polônia e Estônia. Estimativas do Maddison Project 2023 mostram a história anterior a 1990; a série WDI desde 1990 fica em painel separado, com base monetária distinta. A comparação é descritiva.
- `#solvency` alinha cinco medidas mensais de gasto e pressão financeira no mesmo mês, com diferença ante o mesmo mês do ano anterior. Renda mediana anual e PIB trimestral continuam em seus períodos próprios; o painel não gera uma nota de solvência.
- `#debt-inside` reúne séries fiscais, o Relatório Mensal da Dívida de outubro de 2026 e a necessidade bruta de financiamento do governo geral (% do PIB) da avaliação do FMI de julho de 2026, com projeções identificadas. Vencimentos da DPF, reserva de liquidez e necessidade bruta têm conceitos diferentes.
- `#education` apresenta Saeb (2005–2025), conclusão UNESCO UIS (2013–2023), abandono escolar nacional (2025) e investimento público direto real por aluno da rede pública (2000–2021), com fontes, períodos e populações separados. `#works` mostra obras do Obrasgov por UF, com execução e contratos vinculados por ID quando informados; auditorias externas ainda não estão conciliadas por projeto. O cadastro não representa todas as obras do país.
- Gráficos Apache ECharts com leitura rápida do último dado, eixos ampliados e eventos históricos aplicáveis em cartões ligados à linha do tempo. Tabela acessível, exportações CSV/JSON/PNG e temas claro/escuro.
- Interface, nomes editoriais e descrições dos indicadores em português, inglês, espanhol, alemão, francês, russo, chinês simplificado, japonês, coreano e polonês. A preferência fica apenas no navegador; nomes oficiais de instituições, documentos, URLs e trechos de evidência preservam o idioma publicado.
- Linguagem editorial direta: títulos informativos e instruções objetivas acompanham faixas de indicadores e divisórias; cartões e ícones ficam restritos a agrupamento, navegação ou ação.
- Menu de acessibilidade com texto ampliado, alto contraste e redução de movimento. As preferências ficam somente no navegador; gráficos também diferenciam séries por traço e mantêm tabela de dados para leitura assistiva.
- Histórico de leis e mudanças metodológicas com documentos primários. Anotações não estabelecem causalidade.
- Módulo `#states` com mapa coroplético, ranking, histórico, pares por proximidade de valor e recorte fiscal para as 27 UFs. Cada célula conserva seu período; indicadores estaduais ainda não validados aparecem na matriz de cobertura, sem aproximações.
- Módulo `#ports` com escores CPPI 2020–2025 por porto brasileiro, posição mundial de 2025 e tamanho da amostra. O anexo oficial é processado pelo coletor .NET, sem dependências novas. Não há escore nacional brasileiro publicado pela fonte; o indicador nacional do catálogo permanece pendente.
- IDMI autoral preservado no código, nos perfis congelados de 2023 e na documentação; sua navegação, chamadas e rota estão ocultas na interface pública por decisão editorial. Nenhuma nota geral é publicada sem evidência completa.
- Coletor C# com preservação do último conjunto válido, hashes de respostas e registro de revisões.

## Requisitos e comandos

Node.js 24 e .NET SDK 10. O `package-lock.json` fixa as versões instaladas. O coletor usa somente a biblioteca padrão do .NET.

```sh
npm ci
npm run dev
npm run validate
npm run test:e2e
npm run collect
npm run build
npm run preview
```

`dev` abre o servidor em `http://127.0.0.1:5173`; `preview` serve a compilação em `http://127.0.0.1:4173`. Não abrir o HTML diretamente por `file://`. Os testes de navegador usam Microsoft Edge instalado, tanto localmente quanto na imagem oficial Ubuntu 24.04 do GitHub Actions.

```sh
dotnet run --project collector -- --only ipca,usd
dotnet run --project collector -- --full
dotnet run --project collector -- --as-of 2026-10-26 --output .cache/snapshot
dotnet run --project collector -- --skip-regions
dotnet run --project collector -- --trajectories-only --output public/data
dotnet run --project collector -- --historical-early-only --maddison-workbook .cache/maddison2023_web.xlsx --output public/data
dotnet run --project collector -- --debt-profile-only --output public/data
dotnet run --project collector -- --education-outcomes-only --inep-archive .cache/ideb-2025.zip --unesco-profile .cache/uis-brazil.pdf --output public/data
dotnet run --project collector -- --education-inputs-only --dropout-archive .cache/inep-rendimento-2025.zip --spending-archive .cache/inep-gasto-aluno.zip --output public/data
dotnet run --project collector -- --works-only --output public/data
```

`--as-of` limita os períodos de referência; **não reconstrói o que a instituição sabia naquela data**. As fontes consultadas são suas versões atuais. `--only` mantém as outras séries do último manifesto. Para cálculos derivados, coletar primeiro suas entradas ou partir de um snapshot válido.

Os pacotes de história anterior a 1990 e insumos educacionais usam arquivos originais baixados das fontes indicadas em `docs/DATA-SOURCES.md`, com SHA-256 registrado no JSON. A tabela de necessidade bruta do FMI foi transcrita da edição de julho de 2026 e fixada ao SHA-256 do XML original; uma edição nova exige revisão da transcrição e dos anos projetados.

A coleta regional consulta nove tabelas oficiais e publica `public/data/regions/states.json`. A malha GeoJSON do IBGE é atualizada em `--full`; execuções comuns reutilizam a geometria já validada. `--skip-regions` serve apenas para diagnóstico do catálogo nacional e não deve ser usado na publicação completa.

## Estrutura

```text
catalog/                 Definições, fontes, unidades e disponibilidade
collector/               Coleta C#, validação e proveniência
src/components/          Apresentação, gráficos, tabela e componentes shadcn/ui
src/content/             Eventos históricos documentados
src/lib/                 Dados, formatos e matemática do IDMI
src/pages/               Telas do painel
public/data/             Séries normalizadas, manifesto e revisões
tests/CollectorChecks/   Verificações determinísticas do coletor
tests/web/               Testes de matemática e exportação
tests/browser/           Navegação, downloads e responsividade
docs/                    Metodologia, fontes e operação
.github/workflows/       Atualização horária e publicação no GitHub Pages
```

Não há diretório `include/`: este projeto não possui cabeçalhos C/C++.

## Decisões e dependências

- **C#/.NET 10:** coletor auditável, sem serviço próprio e sem bibliotecas externas de processamento de dados.
- **React/TypeScript e Vite:** interface estática compatível com GitHub Pages. A escolha web permite ECharts e shadcn/ui solicitados, preservando C# na coleta.
- **shadcn/ui, Radix UI, Tailwind CSS:** controles acessíveis e componentes locais; não misturamos vários sistemas visuais. `class-variance-authority`, `clsx` e `tailwind-merge` são auxiliares dos componentes gerados.
- **Apache ECharts:** séries temporais, lacunas, zoom e anotações. Carregado separadamente quando necessário; seu pacote comprimido ainda é significativo, cerca de 191 kB gzip nesta versão.
- **Lucide React:** ícones SVG, sem fontes remotas.
- **Vitest e Playwright:** verificações de cálculos e comportamento real da interface.
- O navegador consulta somente arquivos estáticos do próprio site. Não multiplica requisições às APIs conforme o número de visitantes. Não há analytics, contas, cookies de rastreamento ou segredos no frontend; apenas a preferência visual é guardada localmente.

## Dados, limitações e publicação

### Produtividade, indústria e complexidade

A rota `#productivity` reúne produtividade por hora e por trabalhador, produtividade total dos fatores, estoque de capital, investimento público e privado, capacidade industrial, transformação, bens de capital, pesquisa, patentes, pauta tecnológica e complexidade econômica. O painel separa produção obtida por eficiência daquela associada à ampliação de trabalho e capital; a leitura é descritiva e não atribui causalidade a uma única política.

As séries internacionais usam ILOSTAT, Penn World Table 11.0, WDI e Atlas of Economic Complexity; capacidade instalada e bens de capital usam BCB/CNI e PIM-PF/SIDRA. Estoque de capital é apresentado como índice por país com 2021 = 100, e não como valor monetário comparável. A demografia da indústria de transformação usa a tabela 9924 do IBGE: nascimentos de empresas empregadoras em 2015–2022 e mortes em 2015–2020, com lacunas posteriores. Em cartões separados, os boletins do Mapa de Empresas mostram aberturas e baixas de CNPJs de todos os setores, inclusive MEI, por mês de janeiro a agosto de 2026. As duas definições não são somadas ou comparadas como se fossem iguais.

### Comércio, governos, infraestrutura e bolso do cidadão

As rotas `#trade`, `#governments` e `#quality` reúnem, respectivamente, comércio exterior e composição das exportações; estatísticas anuais agrupadas pelo presidente em exercício em 31 de dezembro; e qualidade efetivamente entregue pela infraestrutura. `#quality` inclui os indicadores SINISA de água, esgoto, resíduos e drenagem para 2024–2025, publicados em relatórios das edições 2025 e 2026. O comparador de governos é descritivo: exibe cobertura e transições, sem atribuir causalidade exclusiva ao chefe do Executivo.

A rota `#taxes` também compara renda domiciliar real média e mediana, endividamento e comprometimento de renda. A seção “bolso em valores concretos” converte despesas per capita observadas na POF 2017–2018 em horas ao salário mínimo de 2018, pela convenção de 220 horas mensais. Ela mantém o período visível e não apresenta esses valores históricos como preços atuais. Itens não isolados pela divulgação — como água, gás, combustível e plano de saúde — ficam marcados como componentes de agregados, sem valores inventados.

O retrato empresarial usa as declarações do Simples Nacional de 2025 para mostrar empresas, faturamento bruto, emprego, folha e distribuição por faixa até R$ 4,8 milhões. Faturamento não é tratado como lucro. A arrecadação total do Simples e o IRPJ por regime aparecem como grandezas separadas; a razão agregada entre arrecadação e receita não é apresentada como alíquota efetiva individual. Médias e grandes empresas permanecem fora da distribuição por faturamento porque a base selecionada não fornece contagem, receita e lucro com o mesmo recorte.

### Brasil por estado

A rota `#states` mantém um pacote próprio porque uma UF não é um país e não deve ser forçada no contrato internacional do catálogo. PIB, renda, trabalho, pobreza, saneamento, segurança e Ideb usam o período mais recente disponível em cada fonte. A evolução histórica aparece somente quando a fonte oferece observações comparáveis; anos ausentes permanecem lacunas.

O PIB por habitante é uma derivação mecânica do PIB estadual e da população do mesmo ano. Para 2023, usa a razão entre PIB per capita estadual e nacional publicada nas Contas Regionais, aplicada ao valor nacional oficial. O mapa fiscal reutiliza o recorte auditado de 2023. Arrecadação menos transferência não é “saldo do estado”: incidência econômica, previdência, folha, compras, investimento federal e gasto municipal não estão contidos na comparação.

Dívida estadual, gasto com pessoal, DEC, FEC, rodovias e dinâmica empresarial permanecem identificados como conectores em validação. O frontend não substitui ausência por zero nem por ranking de terceiros com conceito incompatível.

### Tributos e poder de compra

A rota `#taxes` mantém um inventário auditado de 49 mudanças tributárias federais materiais desde 1988. Entram criações, extinções, substituições e alterações relevantes de alíquota, base ou benefício; cada ficha registra proposição, autor formal, presidente em exercício, autoridade que aprovou ou promulgou, vigência, situação jurídica, incidência e efeito esperado no bolso. Os filtros permitem comparar governos, tipos de mudança e estado da norma. A edição atual documenta 11 marcos nos governos Lula I–II e 20 no Lula III, incluindo aumentos, reduções e substituições.

O bloco “promessa contra resultado” congela a estimativa fiscal original e a compara com a receita posteriormente identificada. O percentual de cumprimento só é calculado quando medida, período e conceito coincidem. A primeira coorte cobre o imposto temporário sobre exportação de petróleo, fundos exclusivos, atualização de ativos no exterior e IOF de 2025; períodos parciais e arrecadações totais não isoladas aparecem como não comparáveis, em vez de receber um número artificial.

Reformas classificadas como substituição podem elevar a carga de produtos específicos. O painel traz um bloco de incidências setoriais com o caso da água mineral — PIS/Cofins federal historicamente zero e alíquota-padrão nominal combinada de CBS/IBS de 10,5% em 2027, antes dos créditos —, a redução linear de benefícios federais e a elevação da base do lucro presumido. Percentuais tributários não são apresentados como aumento automático do preço final.

As contagens por governo são descritivas, não um placar: uma redução temporária, uma substituição neutra e uma criação permanente não têm o mesmo peso. Autorizações constitucionais para cobranças estaduais, distritais ou municipais ficam em anexo e fora dos totais federais. O inventário não tenta reproduzir cada decreto setorial, ato infralegal ou ajuste técnico de tabela.

O peso agregado usa carga tributária como proporção do PIB, com a edição metodológica indicada. O gráfico de poder de compra deriva a perda anual do IPCA mensal pela fórmula `1 / produto(1 + taxa mensal) - 1`; anos incompletos permanecem sem valor. Ele mede inflação e fica separado das séries de renda familiar e endividamento.

O arrecadômetro usa a estimativa preliminar da STN de R$ 4,127 trilhões para a carga tributária bruta de 2025. Esse total é distribuído linearmente pelo calendário do ano corrente no navegador. O resultado é uma referência visual auditável, não telemetria oficial em tempo real nem projeção de crescimento.

O comparador estadual congela 2023, último ano completo comum às bases selecionadas. A arrecadação federal por UF vem da Receita Federal; as transferências obrigatórias e discricionárias, em regime de caixa, vêm do Tesouro Nacional e cobrem governos estaduais. A proporção entre ambas é uma leitura descritiva, não um saldo fiscal: municípios, benefícios, folha federal, obras e outros gastos diretos ficam fora.

### Previsões contra resultados

A rota `#forecasts` congela declarações públicas antes de compará-las com resultados oficiais. A primeira edição distingue previsão numérica, alerta qualitativo, condição e evidência secundária; não atribui uma nota geral ao autor. Além dos quatro estudos de caso, uma coorte institucional compara sete projeções do PIB real de 2025 — Focus, BCB, Fazenda, Ipea, IFI, FMI e Banco Mundial — com o mesmo resultado do IBGE. O painel mostra erro assinado, erro absoluto médio da coorte, data de publicação e revisões preservadas; uma única observação por instituição não é apresentada como ranking histórico de precisão. Previsões futuras permanecem pendentes e o projeto não gera projeções próprias.

### Monitor de risco de recessão

A rota `#risk` reúne 18 sinais de atividade, famílias, empresas, contas públicas, inflação e setor externo. Não há modelo de inteligência artificial, probabilidade de recessão nem peso oculto: cada linha mostra o dado, a referência e o limiar que produz “desaceleração”, “neutro” ou “expansão”. Série ausente fica indisponível e não entra no denominador. Os limiares são regras editoriais de triagem, não estimativas econométricas nem datação de ciclo.

O monitor acrescenta IBC-Br (SGS 24364), varejo (SIDRA 8880), serviços (SIDRA 8163), inadimplência de pessoas físicas e jurídicas (SGS 21084 e 21083), comprometimento de renda (SGS 29034), expectativa Focus de IPCA em 12 meses, reservas no conceito liquidez (SGS 13982) e transações correntes (SGS 22701). Juros reais ex ante são calculados pela fórmula de Fisher com Selic efetiva e expectativa Focus; não são uma nova série observada.

### Custo da estagnação

A rota `#stagnation` parte do PIB brasileiro por habitante em PPC de 2002 e reaplica duas trajetórias: o agregado mundial do WDI e a mediana de Argentina, Chile, Paraguai, Uruguai, México, Colômbia e Peru. O resultado é um contrafactual mecânico, não uma estimativa causal. A página mostra o nível observado, os cenários no último ano comum, a lacuna por habitante, a soma anual das diferenças multiplicadas pela população e a posição do Brasil entre os 12 países acompanhados.

Valores em dólares internacionais constantes de 2021 são convertidos para reais de 2021 somente com o fator PPC brasileiro do mesmo ano (`PA.NUS.PPP`). O cálculo não usa dólar comercial. A soma acumulada é descrita como fluxo mecânico de produção e não como dinheiro, patrimônio ou receita destruída por um governo.

Leia [fontes e cobertura](docs/DATA-SOURCES.md), [glossário econômico](docs/GLOSSARY.md), [fila de módulos](docs/ROADMAP-MODULES.md), [mudanças metodológicas e contexto político](docs/METHODOLOGY-CHANGES.md), [metodologia IDMI](docs/IDMI.md) e [operação](docs/OPERATIONS.md).

O catálogo inclui integrações pendentes, identificadas no painel. Isso não equivale a cobertura completa de todas as métricas desde 1988. O resultado primário internacional usa o Fiscal Monitor do FMI e distingue a projeção do ano corrente. A intensidade de combustível ferroviário de cargas usa os anexos do Anuário Ferroviário 2025 da ANTT: L por mil TKU ponderados pelo TKU das concessionárias ativas, nos anos válidos de 2009–2019 e 2021–2025, sem passageiros ou outras trações. Rodovias pavimentadas usam a edição WDI arquivada de dezembro de 2012; para o Brasil, a cobertura termina em 2000. Os demais componentes de infraestrutura ainda precisam de integração ou validação adicional. O Fraser EFW 2026 tem apenas a pontuação factual do Brasil para 2024 no painel; a planilha e a série completa permanecem na fonte original.

Gráficos de linha exigem ao menos dois pontos adjacentes no período e nos países selecionados. Indicadores com observações isoladas continuam disponíveis no valor mais recente, na tabela e nas exportações, sem um gráfico vazio ou uma linha que ocultaria lacunas.

Banco Mundial e FMI podem harmonizar estatísticas nacionais; não são automaticamente medições independentes do IBGE. O IGP-M da FGV é uma fonte distinta, mas mede outra cesta. Uma mudança documentada de método não demonstra, por si, manipulação política.

O código desta versão não recebeu uma licença de redistribuição escolhida pelo autor. Componentes de terceiros mantêm suas licenças originais, identificadas no lockfile e nos pacotes. Dados possuem condições próprias, descritas na documentação das fontes. Não presumir que publicação no GitHub concede direitos sobre qualquer base.
