# Operação e publicação

## GitHub Pages e atualização

`.github/workflows/publish.yml` publica a branch `main` via GitHub Actions. A branch `data` guarda os snapshots e revisões mais recentes, sem alterar o histórico do código. Toda publicação restaura dessa branch apenas `manifest.json`, `revisions.json` e `series/`, reconstrói as séries locais SINISA 2024–2025 a partir das fontes revisadas no catálogo e reconcilia o manifesto sem consultar outras fontes; pacotes estáticos versionados em `public/data`, como o IDMI congelado, continuam vindo da `main`.

O pacote `public/data/trajectories-gdp-ppp.json` é um desses arquivos estáticos. Para atualizar as seis trajetórias com a edição atual do WDI, execute `dotnet run --project collector -- --trajectories-only --output public/data`, revise a cobertura e os valores iniciais, valide o projeto e publique o arquivo revisado em `main`. Essa opção não modifica o manifesto nem as 12 nações do catálogo principal.

O perfil `public/data/debt-profile-2026-10.json` fixa o anexo do RMD de outubro de 2026. O comando `dotnet run --project collector -- --debt-profile-only --output public/data` relê o ZIP oficial, confere esquema, período, soma de indexadores, detentores e vencimentos contra o estoque e grava o JSON de forma atômica. Para mudar de edição, atualize juntos o URL e o mês em `collector/DebtProfile.cs`, o nome do pacote e sua validação em `src/lib/debtProfile.ts`, os textos da página e esta documentação. Não combine edições na mesma tabela nem substitua o anexo congelado por uma projeção.

O agendamento é `17 * * * *` (UTC). Atualizações de fontes ocorrem no agendamento ou na execução manual com `refresh=true`; um push de código republica os dados preservados, sem uma rodada extra de chamadas. O GitHub pode atrasar ou suspender agendamentos por inatividade. A interface avisa quando o manifesto tem mais de três horas; a data de cada série continua visível. [Limitações oficiais do agendamento](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule).

Coleta serial, intervalo mínimo de um segundo por host, até três tentativas para HTTP 429/5xx, respeito ao Retry-After até 30 segundos (acima disso, adiar para outra execução), limite de resposta de 32 MiB. Timeout de cabeçalhos de 60 segundos. Respostas HTML não são interpretadas como dados. Falhas preservam a última série válida, com indicação no manifesto; se nenhuma série estiver pronta, o processo falha.

BCB atualiza dois anos recentes, começando no primeiro dia do mês. Reconciliação completa: domingo entre 03:00–03:59 de Brasília ou execução manual com `full=true`. Outras bases devolvem séries completas. Respostas são reutilizadas dentro da execução; ETag e Last-Modified permitem requisições condicionais quando o provedor oferece suporte.

O conector da ANEEL consulta DEC, FEC e `NumCon` por ano no DataStore CKAN. Publica somente anos com os 12 meses completos e anteriores ao ano corrente. A ponderação nacional é validada antes da gravação; falha ou mudança de esquema preserva o último snapshot válido.

Não há garantia de que todas as fontes publicarão a cada hora. A coleta central evita chamadas de cada visitante às APIs.

Abas abertas verificam o manifesto estático a cada hora e preservam a versão visível se a conexão falhar. Selic, IPCA e dívida bruta mantêm duas casas decimais no panorama; a PTAX mantém quatro.

Na interface em inglês, nomes e unidades do catálogo, nomes de fontes e títulos e resumos dos eventos são localizados na apresentação. Indicadores sem descrição editorial traduzida exibem uma orientação neutra para consultar a metodologia original, sem reinterpretar a definição. O glossário, os grupos de comparação histórica, os painéis de solvência e dívida, as previsões, o contrafactual de estagnação, a página de fontes e o painel tributário têm texto próprio em inglês. O inventário tributário em inglês resume nome, ano, governo, tipo, efeito e fonte primária; os campos jurídicos detalhados permanecem nos registros canônicos em português. Os dados canônicos e os arquivos de exportação preservam a nomenclatura original da fonte. A assinatura do logo permanece como marca em português. O IDMI continua no repositório, mas não aparece na navegação, no panorama, no rodapé, em fontes ou pela rota `#idmi`.

Os pacotes `education-outcomes.json` e `works-index.json` são edições separadas da coleta horária. Para refazer educação, baixe os arquivos das URLs oficiais documentadas em `docs/DATA-SOURCES.md` com `curl`, salve em `.cache/ideb-2025.zip` e `.cache/uis-brazil.pdf` e execute `dotnet run --project collector -- --education-outcomes-only --inep-archive .cache/ideb-2025.zip --unesco-profile .cache/uis-brazil.pdf --output public/data`. O PDF UIS é fixado por SHA-256 porque a série foi transcrita da tabela publicada; nova edição exige revisão da transcrição antes de gerar outro pacote. Para refazer obras, execute `dotnet run --project collector -- --works-only --output public/data`. O coletor exige todas as páginas de cadastro, execução física e empenhos, 27 UFs e data de atualização estável; falha não deve substituir o índice anterior. Os arquivos de cada UF ficam em `public/data/works/`.

## Verificação

```sh
npm run validate
npm run test:e2e
dotnet run --project collector -- --only ipca
```

Os testes determinísticos não dependem das APIs. A coleta é uma verificação de integração separada. O build verifica TypeScript e produz `dist/`; teste de navegador verifica navegação, tabelas, downloads, ausência de chamadas externas e largura de 390 pixels. A inspeção visual deve complementar os testes, particularmente quando gráficos ou estilos mudarem.

O teste de retenção executa o coletor com uma fonte inválida local e confirma que o arquivo anterior permanece byte a byte intacto, enquanto o manifesto comunica o erro. Seus fixtures ficam em `.cache/retention-check/`, fora do repositório e da publicação.

Falhas de validação (`InvalidDataException`, incluindo respostas HTML inesperadas) são tratadas por indicador, assim como falhas de transporte. Esse tipo não herda de `IOException`; ambos precisam constar explicitamente no tratamento. O teste de retenção cobre as duas classes de falha: configuração inválida e entrada indisponível para cálculo.

O CI fixa `ubuntu-24.04` e Node 24. As actions de cache, artefato e Pages usam gerações compatíveis com o runtime atual. Como `upload-pages-artifact@v4` ainda encapsula `upload-artifact@v4`, o workflow reproduz o empacotamento oficial em `artifact.tar` e o envia com `upload-artifact@v7`; `deploy-pages@v5` consome o mesmo formato. O teste de navegador instala Chromium apenas em pushes e execuções manuais.

Em telas pequenas, a navegação fechada fica oculta também para foco e tecnologias assistivas, não apenas deslocada para fora da tela. Escape fecha o menu; os controles possuem rótulos acessíveis e há link para pular ao conteúdo.

## Configuração inicial

1. Criar repositório público e enviar `main`.
2. Em Pages, selecionar GitHub Actions como fonte de publicação.
3. Permitir que o job de coleta grave a branch `data`; não conceder permissões administrativas ao workflow.
4. Aguardar a execução concluída e conferir HTML, manifesto, série de exemplo e navegação no endereço publicado.

São usados apenas `GITHUB_TOKEN` e os tokens temporários internos do Pages; nenhuma chave de dados privada é necessária. O job de publicação recebe `pages:write` e `id-token:write`; o job de coleta recebe `contents:write` para a branch de dados. Não executar este workflow privilegiado sobre código de pull requests não revisados.

## Retenção e recuperação

- `public/data/series`: último conjunto válido de cada série.
- `public/data/revisions.json`: diferenças detectadas em relação às coletas anteriores.
- `.cache/http`: cache condicional de transporte; não é a fonte de verdade.
- `.cache/raw`: respostas originais gzip identificadas por SHA-256, fora do site.
- Artefato `source-evidence-*`: snapshots de dados, catálogo, termos/fontes e originais nas execuções de domingo ou manuais, retidos por 90 dias.

Retenção de artefatos é limitada, não um arquivo permanente de todas as respostas horárias. Para auditoria além de 90 dias, baixar os arquivos necessários antes de expirarem. Histórico normalizado fica na branch `data`. Um provedor pode revisar observações sem oferecer versões anteriores; só podemos comparar versões efetivamente coletadas.

Para recuperar, escolher um commit válido da branch `data`, examinar seus arquivos e publicar uma nova revisão normal. Não fazer force-push nem apagar o histórico. Falhas de fonte não requerem apagar cache ou séries. Reprocessar a série específica com `--only`, ou executar reconciliação integral após corrigir o conector.

## Suposições e pendências

- Países foram escolhidos como referências de escala, região e estrutura; não formam um grupo estatisticamente homogêneo.
- Limite superior de consulta permanece em 2026 até alteração explícita do catálogo e interface.
- Nenhuma política de geração de previsões próprias foi implementada. A rota `#forecasts` apenas arquiva afirmações de terceiros e as compara com divulgações posteriores; novos registros exigem fonte datada, horizonte e critério de avaliação congelado antes do resultado.
- O resultado primário internacional usa a edição de outubro de 2026 do Fiscal Monitor; o ano corrente é identificado como projeção da fonte. O IDMI 2023 é um pacote experimental congelado, sem nota nacional completa ou ranking geral enquanto faltarem evidências. O painel não deve ser descrito como uma base historicamente completa.
