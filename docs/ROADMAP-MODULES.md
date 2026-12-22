# Fila de módulos do Cairu

Esta fila registra a decisão editorial de dezembro de 2026. A prioridade é criar camadas que ajudem a interpretar os indicadores antes de abrir novas coletas.

## Ordem de implementação

1. Glossário econômico e avisos de interpretação — primeira entrega em `#glossary`.
2. Trajetórias de desenvolvimento — `#trajectories` agora acrescenta estimativas anuais do Maddison Project 2023 antes de 1990, separadas da série WDI em PPC de 2021. Não emendar numericamente bases de 2011 e 2021 nem inferir causalidade das trajetórias.
3. Consumo não é solvência — `#solvency` agora alinha varejo, endividamento, comprometimento, inadimplência e juros por mês de referência e compara cada medida com o mesmo mês do ano anterior; renda mediana anual e PIB trimestral permanecem em séries separadas.
4. Dívida pública por dentro — `#debt-inside` publica o RMD de outubro de 2026 e, em painel separado, a necessidade bruta de financiamento do governo geral estimada pelo FMI em julho de 2026 (% do PIB). Os anos 2026–2031 são projeções. A identificação individual de credores externos permanece pendente.
5. Completar os módulos existentes — Brasil por estado, previsões contra resultados e produtividade, indústria e complexidade. A interface agora exibe a cobertura publicada/pendente dos seletores e separa casos de previsão encerrados dos ainda pendentes.
6. Educação que mede aprendizagem — `#education` reúne escolaridade, notas Saeb, conclusão UNESCO UIS, abandono nacional em 2025 e investimento público direto real por aluno da rede pública em 2000–2021, com períodos e universos separados. Retorno econômico continua pendente.
7. Obras e execução pública — `#works` reúne o inventário Obrasgov e contratos vinculados pelo ID oficial do projeto. Auditorias externas ainda não têm vínculo verificável por ID; o painel marca “não conciliada”, sem afirmar ausência de fiscalização.

## Pendências preservadas

A demografia da indústria de transformação usa nascimentos e mortes de empresas empregadoras do IBGE, com mortes até 2020. A abertura e o fechamento de CNPJs de todos os setores aparecem separadamente com os oito meses dos boletins de 2026; ampliar essa série com extrações mensais auditadas continua pendente. A intensidade de combustível ferroviário de cargas foi integrada com a unidade original da ANTT; não cobre passageiros nem todas as trações. Rodovias pavimentadas entram apenas como recorte histórico do WDI arquivado, sem valor brasileiro após 2000. O cartão de eficiência portuária abre os 15 portos brasileiros do CPPI 2020–2025; o escore nacional permanece pendente e não é exibido. Os relatórios SINISA 2025–2026 acrescentam água, esgoto, coleta e disposição inadequada de resíduos, drenagem e impacto hidrológico ao módulo de qualidade. O antigo cartão de resíduos gerenciados de forma controlada foi retirado do catálogo, pois o IRS3002 não fornece esse conceito. Fraser agora tem a referência brasileira de 2024 (EFW 2026); a série completa continua na fonte original por causa das condições de compartilhamento.

Na auditoria de dezembro de 2026, a atualização de DEC e FEC da ANEEL ficou bloqueada: o recurso mudou de API de linhas para arquivo ZIP e a consulta anterior retorna 404. Os dados já publicados permanecem visíveis com o erro de atualização registrado. O recurso da dívida pública federal também mudou de ID; o conector foi ajustado e validado até outubro de 2026.

## Critério editorial

O comparador deve declarar diferenças de tamanho, população, renda inicial, estrutura produtiva, geografia e instituições. Um caso de sucesso pode inspirar uma pergunta histórica, mas não prova sozinho que a mesma política produziria o mesmo resultado no Brasil.
