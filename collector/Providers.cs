using System.Globalization;
using System.IO.Compression;
using System.Text.Json;
using Microsoft.VisualBasic.FileIO;

namespace Observatory;

public sealed class Providers(HttpStore http, Catalog catalog, DateOnly asOf, string output, string catalogPath)
{
    private const string UndpUrl = "https://hdr.undp.org/sites/default/files/2025_HDR/HDR25_Composite_indices_complete_time_series.csv";
    private const string FederalDebtUrl = "https://www.tesourotransparente.gov.br/ckan/dataset/0998f610-bc25-4ce3-b32c-a873447500c2/resource/b6280ed3-ef7e-4569-954a-bded97c2c8a1/download/estoquedpf.csv";
    private const string IcsdUrl = "https://infrastructuregovern.imf.org/content/dam/PIMA/Knowledge-Hub/dataset/IMFInvestmentandCapitalStockDataset2021.xlsx";
    private const string RailAnnexBase = "https://www.gov.br/antt/pt-br/assuntos/ferrovias/anuario-do-setor-ferroviario/arquivos-tabelas-excel/";
    private readonly HashSet<string> countries = catalog.Countries.Select(c => c.Id).ToHashSet();

    /// <summary>Fetch one series definition. A failed response never replaces the prior snapshot.</summary>
    public async Task<Dataset> Fetch(Indicator definition, Dataset? prior, bool full)
    {
        var urls = new List<string>();
        string? note = null;
        Provenance[]? provenance = null;
        async Task<string> Read(string url) { urls.Add(url); return await http.Get(url); }
        var series = new List<Series>();
        switch (definition.Provider)
        {
            case "antt-rail":
            {
                string[] operators = ["efc", "efpo", "efvm", "fca", "fnstn", "ftc", "ftl", "mrs", "rmc", "rmn", "rmo", "rmp", "rms"];
                var inputs = new List<RailFuelInput>();
                foreach (var name in operators)
                {
                    var url = $"{RailAnnexBase}{name}-2025.xlsx/@@download/file";
                    urls.Add(url);
                    using var book = new Workbook(Convert.FromBase64String(await http.Get(url, binary: true)));
                    var production = book.Rows("xl/worksheets/sheet2.xml");
                    var fuel = book.Rows("xl/worksheets/sheet22.xml");
                    if (production.Length < 4 || fuel.Length < 4 ||
                        !production[0].GetValueOrDefault("B", "").Contains("2.1.2") ||
                        !fuel[0].GetValueOrDefault("B", "").Contains("2.4.6") ||
                        !fuel[2].GetValueOrDefault("D", "").Contains("TKU"))
                        throw new InvalidDataException($"ANTT workbook schema changed: {name}.");
                    var fuelByYear = fuel.Skip(3).Where(row => int.TryParse(row.GetValueOrDefault("B"), out _))
                        .ToDictionary(row => int.Parse(row["B"], CultureInfo.InvariantCulture), row => DataRules.ParseNumber(row.GetValueOrDefault("D")));
                    foreach (var row in production.Skip(3).Where(row => int.TryParse(row.GetValueOrDefault("B"), out _)))
                    {
                        var year = int.Parse(row["B"], CultureInfo.InvariantCulture);
                        var tku = DataRules.ParseNumber(row.GetValueOrDefault("C"));
                        if (year > asOf.Year || tku is not > 0) continue;
                        inputs.Add(new RailFuelInput(year, name, tku.Value, fuelByYear.GetValueOrDefault(year)));
                    }
                }
                var observations = RailFuelEfficiency.Aggregate(inputs)
                    .Select(point => new Observation(point.Year.ToString(CultureInfo.InvariantCulture), point.LitersPerThousandTku, definition.StatusDefault)).ToArray();
                if (observations.Length == 0) throw new InvalidDataException("ANTT annexes contain no complete national year.");
                series.Add(new Series("BRA", observations));
                note = "ANTT, Anuário Ferroviário 2025, tabelas 2.1.2 e 2.4.6 das 13 concessionárias. Média de L por mil TKU ponderada pelo TKU anual de cada concessionária. Apenas transporte ferroviário de cargas e tração a combustível; não representa passageiros ou eficiência energética em MJ/t.km. Ano omitido se houver concessionária com TKU positivo e intensidade ausente ou acima de 100 L/mil TKU (anomalias EFPO em 2006–2008 e 2020 na edição).";
                break;
            }
            case "local":
            {
                var selector = definition.Code.Split('#', 2);
                if (selector.Length != 2 || string.IsNullOrWhiteSpace(selector[0]) || string.IsNullOrWhiteSpace(selector[1]))
                    throw new InvalidDataException("Local source code must identify a fixture and metric.");
                var sourceDirectory = Path.GetFullPath(Path.Combine(Path.GetDirectoryName(catalogPath) ?? throw new InvalidDataException("Missing catalog directory."), "local"));
                var fixturePath = Path.GetFullPath(Path.Combine(sourceDirectory, selector[0]));
                if (!fixturePath.StartsWith(sourceDirectory + Path.DirectorySeparatorChar, StringComparison.Ordinal))
                    throw new InvalidDataException("Local source escapes the catalog directory.");
                var local = JsonSerializer.Deserialize<LocalDataset>(await File.ReadAllTextAsync(fixturePath), new JsonSerializerOptions(JsonSerializerDefaults.Web))
                    ?? throw new InvalidDataException("Invalid local source fixture.");
                if (local.SchemaVersion != 1 || local.SourceSha256.Length != 64 || !local.SourceSha256.All(Uri.IsHexDigit))
                    throw new InvalidDataException("Invalid local source metadata.");
                if (!local.Metrics.TryGetValue(selector[1], out var localSeries) || localSeries.Length == 0)
                    throw new InvalidDataException("Local source metric is unavailable.");
                series.AddRange(localSeries);
                note = local.SourceNote;
                provenance = local.Sources ?? [new Provenance(local.SourceUrl, local.SourceSha256.ToLowerInvariant(), null, null)];
                if (provenance.Length == 0 || provenance.Any(source => !source.Url.StartsWith("https://", StringComparison.Ordinal) ||
                    source.Sha256.Length != 64 || !source.Sha256.All(Uri.IsHexDigit)))
                    throw new InvalidDataException("Invalid local source provenance.");
                break;
            }
            case "waste":
            {
                const string url = "https://datacatalogfiles.worldbank.org/ddh-published/0039597/DR0095901/What_a_Waste_3.0_COUNTRY_Dataset_%26_Codebook.xlsx";
                urls.Add(url);
                using var book = new Workbook(Convert.FromBase64String(await http.Get(url, binary: true)));
                var rows = book.Rows("xl/worksheets/sheet2.xml");
                if (rows[1].GetValueOrDefault("AY") != definition.Code) throw new InvalidDataException("Waste workbook schema changed.");
                var metadata = book.FindRows("xl/worksheets/sheet3.xml", r => countries.Contains(r.GetValueOrDefault("B", "")) && r.GetValueOrDefault("D") == definition.Code)
                    .Where(r => int.TryParse(r.GetValueOrDefault("I"), out _)).ToDictionary(r => r["B"], r => int.Parse(r["I"], CultureInfo.InvariantCulture));
                foreach (var row in rows.Where(r => countries.Contains(r.GetValueOrDefault("A", ""))))
                {
                    var value = DataRules.ParseNumber(row.GetValueOrDefault("AY"));
                    if (value is null) continue;
                    if (value is < 0 or > 1) throw new InvalidDataException("Waste coverage must be a fraction.");
                    if (!metadata.TryGetValue(row["A"], out var year)) continue;
                    series.Add(new Series(row["A"], [new Observation(year.ToString(CultureInfo.InvariantCulture), value * 100, "estimate")]));
                }
                note = "What a Waste 3.0, edição 2026, tabela nacional: população total atendida pela coleta. Ano específico de cada observação no Codebook; frações convertidas para %. Compilação de fontes heterogêneas, não série anual contínua. Licença CC BY 4.0.";
                break;
            }
            case "wealth":
            {
                async Task<Dictionary<(string Country, string Period), double?>> Wealth(string code)
                {
                    var url = $"https://api.worldbank.org/v2/country/{string.Join(';', countries)}/indicator/{code}?source=59&date={catalog.StartYear}:{Math.Min(catalog.EndYear, asOf.Year)}&format=json&per_page=20000";
                    using var doc = JsonDocument.Parse(await Read(url));
                    if (doc.RootElement.ValueKind != JsonValueKind.Array || doc.RootElement.GetArrayLength() != 2 || doc.RootElement[1].ValueKind != JsonValueKind.Array)
                        throw new InvalidDataException("World Bank wealth accounts returned an unexpected response.");
                    return doc.RootElement[1].EnumerateArray().Where(r => countries.Contains(r.GetProperty("countryiso3code").GetString()!))
                        .ToDictionary(r => (r.GetProperty("countryiso3code").GetString()!, r.GetProperty("date").GetString()!), r => Number(r.GetProperty("value")));
                }
                var total = await Wealth("NW.TOW.PC.CD");
                var human = await Wealth("NW.HCA.PC.CD");
                foreach (var country in countries)
                    series.Add(new Series(country, total.Where(p => p.Key.Country == country).Select(p => new Observation(p.Key.Period,
                        p.Value is not null && human.TryGetValue(p.Key, out var humanCapital) && humanCapital is not null ? p.Value - humanCapital : null, definition.StatusDefault)).ToArray()));
                note = "World Bank Wealth Accounts 2024, fonte 59. Riqueza não humana por habitante = riqueza abrangente nacional por habitante menos capital humano por habitante, ambos em US$ correntes. Não somar as séries reais encadeadas; cobertura 1995–2020 nesta edição.";
                break;
            }
            case "derived":
            {
                var options = new JsonSerializerOptions(JsonSerializerDefaults.Web);
                async Task<Dataset> Load(string id) => JsonSerializer.Deserialize<Dataset>(await File.ReadAllTextAsync(Path.Combine(output, "series", id + ".json")), options) ?? throw new InvalidDataException("Missing derivation input.");
                var nominal = await Load("minimum-wage");
                var inflation = await Load("inpc");
                var points = DataRules.Deflate(nominal.Series.Single(s => s.Country == "BRA").Observations, inflation.Series.Single(s => s.Country == "BRA").Observations, "2025-12");
                return new Dataset(1, definition.Id, DateTimeOffset.UtcNow.ToString("O"), "Salário mínimo nominal corrigido pelo INPC para dezembro de 2025. Entradas coletadas em " + nominal.RetrievedAt + " e " + inflation.RetrievedAt, nominal.Provenance.Concat(inflation.Provenance).Distinct().ToArray(), [new Series("BRA", points)]);
            }
            case "worldbank":
            {
                var url = $"https://api.worldbank.org/v2/country/{string.Join(';', countries)}/indicator/{definition.Code}?source=2&date={catalog.StartYear}:{Math.Min(catalog.EndYear, asOf.Year)}&format=json&per_page=20000";
                using var doc = JsonDocument.Parse(await Read(url));
                var root = doc.RootElement;
                if (root.ValueKind != JsonValueKind.Array || root.GetArrayLength() != 2 || root[1].ValueKind != JsonValueKind.Array)
                    throw new InvalidDataException("World Bank returned an error or an unexpected response.");
                if (root[0].GetProperty("pages").GetInt32() != 1) throw new InvalidDataException("Unprocessed World Bank pagination.");
                foreach (var group in root[1].EnumerateArray().Where(r => countries.Contains(r.GetProperty("countryiso3code").GetString()!)).GroupBy(r => r.GetProperty("countryiso3code").GetString()!))
                    series.Add(new Series(group.Key, group.Select(row => new Observation(row.GetProperty("date").GetString()!, Transform(Number(row.GetProperty("value")), definition), definition.StatusDefault)).ToArray()));
                var metadataUrl = $"https://api.worldbank.org/v2/indicator/{definition.Code}?format=json";
                using var meta = JsonDocument.Parse(await Read(metadataUrl));
                if (meta.RootElement.ValueKind == JsonValueKind.Array && meta.RootElement.GetArrayLength() == 2)
                    note = string.Join("\n", meta.RootElement[1].EnumerateArray().Where(m => m.GetProperty("source").GetProperty("id").GetString() == "2")
                        .Select(m => $"{m.GetProperty("sourceOrganization").GetString()}\n{m.GetProperty("sourceNote").GetString()}"));
                break;
            }
            case "worldbank-world":
            {
                var url = $"https://api.worldbank.org/v2/country/WLD/indicator/{definition.Code}?source=2&date={catalog.StartYear}:{Math.Min(catalog.EndYear, asOf.Year)}&format=json&per_page=1000";
                using var doc = JsonDocument.Parse(await Read(url));
                var root = doc.RootElement;
                if (root.ValueKind != JsonValueKind.Array || root.GetArrayLength() != 2 || root[1].ValueKind != JsonValueKind.Array)
                    throw new InvalidDataException("World Bank world aggregate returned an error or an unexpected response.");
                if (root[0].GetProperty("pages").GetInt32() != 1) throw new InvalidDataException("Unprocessed World Bank pagination.");
                series.Add(new Series("WLD", root[1].EnumerateArray().Select(row => new Observation(
                    row.GetProperty("date").GetString()!, Transform(Number(row.GetProperty("value")), definition), definition.StatusDefault)).ToArray()));
                note = "Agregado mundial WLD do World Development Indicators. É usado somente como trajetória de referência do contrafactual mecânico; não é tratado como país no ranking do Cairu.";
                break;
            }
            case "ilostat":
            {
                var url = $"https://rplumber.ilo.org/data/indicator?format=.csv.gz&id={definition.Code}_A";
                urls.Add(url);
                await using var compressed = new MemoryStream(Convert.FromBase64String(await http.Get(url, binary: true)));
                await using var gzip = new GZipStream(compressed, CompressionMode.Decompress);
                using var reader = new StreamReader(gzip);
                using var parser = new TextFieldParser(reader) { HasFieldsEnclosedInQuotes = true };
                parser.SetDelimiters(",");
                var headers = parser.ReadFields() ?? throw new InvalidDataException("Missing ILOSTAT header.");
                if (!headers.SequenceEqual(["ref_area", "source", "indicator", "time", "obs_value"])) throw new InvalidDataException("ILOSTAT schema changed.");
                var points = countries.ToDictionary(country => country, _ => new List<Observation>());
                while (!parser.EndOfData)
                {
                    var row = parser.ReadFields()!;
                    if (row.Length != headers.Length) throw new InvalidDataException("Malformed ILOSTAT row.");
                    if (!countries.Contains(row[0]) || row[2] != definition.Code) continue;
                    points[row[0]].Add(new Observation(row[3], DataRules.ParseNumber(row[4]), definition.StatusDefault));
                }
                series.AddRange(points.Where(pair => pair.Value.Count > 0).Select(pair => new Series(pair.Key, pair.Value.ToArray())));
                note = "ILOSTAT, estimativas modeladas: produto por hora trabalhada em dólares internacionais constantes de 2021, em PPC. Anos futuros da fonte são projeções e são excluídos pelo corte temporal do Cairu.";
                break;
            }
            case "pwt":
            {
                const string url = "https://dataverse.nl/api/access/datafile/554105";
                urls.Add(url);
                using var book = new Workbook(Convert.FromBase64String(await http.Get(url, binary: true)));
                var selected = book.FindRows("xl/worksheets/sheet3.xml", row => row.GetValueOrDefault("A") == "countrycode" || countries.Contains(row.GetValueOrDefault("A", ""))).ToArray();
                var header = selected.FirstOrDefault() ?? throw new InvalidDataException("Missing PWT header.");
                var column = definition.Code switch { "rtfpna" => "X", "rnna-index" => "V", _ => throw new InvalidDataException("Unsupported PWT variable.") };
                if (header.GetValueOrDefault(column) != definition.Code.Replace("-index", "")) throw new InvalidDataException("PWT schema changed.");
                foreach (var country in countries)
                {
                    var rows = selected.Where(row => row.GetValueOrDefault("A") == country).ToArray();
                    if (rows.Length == 0) continue;
                    var baseline = definition.Code == "rnna-index" ? DataRules.ParseNumber(rows.FirstOrDefault(row => row.GetValueOrDefault("D") == "2021")?.GetValueOrDefault(column)) : 1;
                    if (baseline is null or 0) continue;
                    series.Add(new Series(country, rows.Select(row => new Observation(row["D"], Transform(DataRules.ParseNumber(row.GetValueOrDefault(column)) / baseline, definition), definition.StatusDefault)).ToArray()));
                }
                note = definition.Code == "rtfpna"
                    ? "Penn World Table 11.0: PTF a preços nacionais constantes, convertida de 2021 = 1 para 2021 = 100. É uma estimativa de contabilidade do crescimento, não uma medição direta de tecnologia."
                    : "Penn World Table 11.0: estoque de capital a preços nacionais constantes, reindexado pelo Cairu para 2021 = 100 em cada país. O índice mede trajetória, não permite somar valores entre países.";
                break;
            }
            case "imf-icsd":
            {
                urls.Add(IcsdUrl);
                using var book = new Workbook(Convert.FromBase64String(await http.Get(IcsdUrl, binary: true)));
                var rows = book.FindRows("xl/worksheets/sheet3.xml", row => countries.Contains(row.GetValueOrDefault("A", ""))).ToArray();
                if (rows.Length == 0 || rows.Any(row => !row.ContainsKey("D") || !row.ContainsKey("E") || !row.ContainsKey("K"))) throw new InvalidDataException("ICSD schema changed.");
                foreach (var country in countries)
                {
                    var observations = rows.Where(row => row.GetValueOrDefault("A") == country)
                        .Select(row => {
                            var investment = DataRules.ParseNumber(row.GetValueOrDefault("E"));
                            var gdp = DataRules.ParseNumber(row.GetValueOrDefault("K"));
                            return new Observation(row["D"], investment is not null && gdp is > 0 ? investment / gdp * 100 : null, definition.StatusDefault);
                        })
                        .Where(point => int.TryParse(point.Period, NumberStyles.Integer, CultureInfo.InvariantCulture, out var year) && year >= catalog.StartYear && year <= Math.Min(asOf.Year, 2019))
                        .ToArray();
                    if (observations.Length > 0) series.Add(new Series(country, observations));
                }
                note = "IMF Investment and Capital Stock Dataset (ICSD) 2021. A coluna igov_rppp mede a formação bruta de capital fixo do governo geral em relação ao PIB, em PPC de 2017; a edição cobre 1960–2019. A medida inclui governo central e subnacional e não incorpora automaticamente empresas estatais fora do governo geral.";
                break;
            }
            case "atlas-complexity":
            {
                var m49 = new Dictionary<string, int> { ["ARG"] = 32, ["BRA"] = 76, ["CHL"] = 152, ["CHN"] = 156, ["COL"] = 170, ["IND"] = 356, ["MEX"] = 484, ["PRY"] = 600, ["PER"] = 604, ["ZAF"] = 710, ["USA"] = 840, ["URY"] = 858 };
                var query = "{" + string.Join(' ', countries.Select(country => $"c{country}:countryYear(countryId:{m49[country]},yearMin:{catalog.StartYear},yearMax:{Math.Min(catalog.EndYear, asOf.Year)}){{year eci}}")) + "}";
                var url = "https://atlas.hks.harvard.edu/api/graphql?query=" + Uri.EscapeDataString(query);
                using var doc = JsonDocument.Parse(await Read(url));
                var data = doc.RootElement.GetProperty("data");
                foreach (var country in countries)
                    series.Add(new Series(country, data.GetProperty("c" + country).EnumerateArray().Select(row => new Observation(row.GetProperty("year").ToString(), Number(row.GetProperty("eci")), definition.StatusDefault)).ToArray()));
                note = "Atlas of Economic Complexity, Harvard Growth Lab. O ECI resume diversidade e ubiquidade da pauta exportadora; não mede toda a produção doméstica nem serviços não capturados no comércio de bens.";
                break;
            }
            case "focus-inflation-12m":
            {
                var filter = Uri.EscapeDataString($"Indicador eq '{definition.Code}' and Suavizada eq 'S' and baseCalculo eq 0");
                var url = $"https://olinda.bcb.gov.br/olinda/servico/Expectativas/versao/v1/odata/ExpectativasMercadoInflacao12Meses?$filter={filter}&$select=Data,Mediana&$orderby=Data%20asc&$top=10000&$format=json";
                using var doc = JsonDocument.Parse(await Read(url));
                if (doc.RootElement.TryGetProperty("@odata.nextLink", out _)) throw new InvalidDataException("Unprocessed BCB Focus pagination.");
                var values = doc.RootElement.GetProperty("value");
                if (values.ValueKind != JsonValueKind.Array) throw new InvalidDataException("BCB Focus returned an unexpected response.");
                series.Add(new Series("BRA", values.EnumerateArray().Select(row => new Observation(
                    row.GetProperty("Data").GetString()!, Number(row.GetProperty("Mediana")), "estimate")).ToArray()));
                note = "Mediana diária das expectativas de mercado para o IPCA nos 12 meses seguintes, suavizada. É expectativa dos respondentes da pesquisa Focus, não projeção do Banco Central.";
                break;
            }
            case "bcb":
            {
                var start = definition.Start is null ? new DateOnly(catalog.StartYear, 1, 1) : DateOnly.Parse(definition.Start, CultureInfo.InvariantCulture);
                if (!full && prior?.Series.Any(s => s.Observations.Length > 0) == true) start = new DateOnly(asOf.Year - 2, asOf.Month, 1);
                var fetched = new List<Observation>();
                for (var from = start; from <= asOf; from = from.AddYears(5))
                {
                    var to = from.AddYears(5).AddDays(-1);
                    if (to > asOf) to = asOf;
                    var url = $"https://api.bcb.gov.br/dados/serie/bcdata.sgs.{definition.Code}/dados?formato=json&dataInicial={from:dd/MM/yyyy}&dataFinal={to:dd/MM/yyyy}";
                    using var doc = JsonDocument.Parse(await Read(url));
                    if (doc.RootElement.ValueKind != JsonValueKind.Array) throw new InvalidDataException("BCB returned an unexpected response.");
                    foreach (var row in doc.RootElement.EnumerateArray())
                    {
                        var date = DateOnly.ParseExact(row.GetProperty("data").GetString()!, "dd/MM/yyyy", CultureInfo.InvariantCulture);
                        var period = date.ToString(definition.Frequency == "daily" ? "yyyy-MM-dd" : "yyyy-MM", CultureInfo.InvariantCulture);
                        fetched.Add(new Observation(period, Transform(DataRules.ParseNumber(row.GetProperty("valor").GetString()), definition), definition.StatusDefault));
                    }
                }
                // The refreshed interval replaces old points so source removals are visible too.
                var retained = !full && prior is not null ? prior.Series.SelectMany(s => s.Observations).Where(p => string.CompareOrdinal(p.Period, start.ToString("yyyy-MM", CultureInfo.InvariantCulture)) < 0) : [];
                series.Add(new Series("BRA", retained.Concat(fetched).ToArray()));
                note = "BCB/SGS " + definition.Code + ". " + definition.Notes;
                break;
            }
            case "aneel-continuity":
            {
                const string resource = "4493985c-baea-429c-9df5-3030422c71d7";
                async Task<List<(string Set, int Month, double Value)>> ReadContinuity(string indicator, int year)
                {
                    var filters = Uri.EscapeDataString(JsonSerializer.Serialize(new Dictionary<string, string> { ["SigIndicador"] = indicator, ["AnoIndice"] = year.ToString(CultureInfo.InvariantCulture) }));
                    var points = new List<(string Set, int Month, double Value)>();
                    var offset = 0;
                    while (true)
                    {
                        var url = $"https://dadosabertos.aneel.gov.br/api/3/action/datastore_search?resource_id={resource}&limit=32000&offset={offset}&fields=IdeConjUndConsumidoras,NumPeriodoIndice,VlrIndiceEnviado&filters={filters}";
                        using var doc = JsonDocument.Parse(await Read(url));
                        if (!doc.RootElement.GetProperty("success").GetBoolean()) throw new InvalidDataException("ANEEL returned an unsuccessful response.");
                        var result = doc.RootElement.GetProperty("result");
                        var records = result.GetProperty("records");
                        points.AddRange(records.EnumerateArray().Select(row => (
                            row.GetProperty("IdeConjUndConsumidoras").ToString(),
                            int.Parse(row.GetProperty("NumPeriodoIndice").ToString(), CultureInfo.InvariantCulture),
                            Number(row.GetProperty("VlrIndiceEnviado")) ?? throw new InvalidDataException("Missing ANEEL continuity value."))));
                        if (points.Count >= result.GetProperty("total").GetInt32()) return points;
                        if (records.GetArrayLength() == 0) throw new InvalidDataException("ANEEL pagination ended early.");
                        offset += records.GetArrayLength();
                    }
                }
                var observations = new List<Observation>();
                for (var year = 2022; year < asOf.Year; year++)
                {
                    var indicator = await ReadContinuity(definition.Code, year);
                    var consumers = await ReadContinuity("NumCon", year);
                    observations.Add(new Observation(year.ToString(CultureInfo.InvariantCulture), DataRules.AggregateContinuity(indicator, consumers), definition.StatusDefault));
                }
                series.Add(new Series("BRA", observations.ToArray()));
                note = "Base mensal por conjunto de unidades consumidoras. Resultado nacional calculado como média mensal ponderada por NumCon, somada para os 12 meses; o ano corrente incompleto é excluído.";
                break;
            }
            case "ibge":
            {
                var parts = definition.Code.Split('/');
                var extra = parts.Length > 2 ? "/" + string.Join('/', parts.Skip(2)) : "";
                var url = $"https://apisidra.ibge.gov.br/values/t/{parts[0]}/n1/1/v/{parts[1]}/p/all{extra}?formato=json";
                using var doc = JsonDocument.Parse(await Read(url));
                if (doc.RootElement.ValueKind != JsonValueKind.Array || doc.RootElement.GetArrayLength() < 2) throw new InvalidDataException("Empty or invalid SIDRA response.");
                var header = doc.RootElement[0];
                var periodKey = header.EnumerateObject().First(p => p.Name.EndsWith('C') && new[] { "Mês", "Trimestre", "Ano" }.Any(term => p.Value.GetString()!.StartsWith(term, StringComparison.Ordinal))).Name;
                series.Add(new Series("BRA", doc.RootElement.EnumerateArray().Skip(1).Select(row => new Observation(
                    DataRules.SidraPeriod(row.GetProperty(periodKey).GetString()!, definition.Frequency), DataRules.ParseNumber(row.GetProperty("V").GetString()), definition.StatusDefault)).ToArray()));
                note = "Tabela SIDRA " + parts[0] + "; variável " + parts[1] + ". " + definition.Notes;
                break;
            }
            case "undp":
            {
                using var reader = new StringReader(await Read(UndpUrl));
                using var parser = new TextFieldParser(reader) { HasFieldsEnclosedInQuotes = true };
                parser.SetDelimiters(",");
                var headers = parser.ReadFields() ?? throw new InvalidDataException("Missing UNDP header.");
                var columns = headers.Select((name, index) => (name, index)).Where(c => c.name.StartsWith(definition.Code + "_", StringComparison.Ordinal) && c.name.Length == definition.Code.Length + 5).ToArray();
                if (headers[0] != "iso3" || columns.Length == 0) throw new InvalidDataException("UNDP schema changed.");
                while (!parser.EndOfData)
                {
                    var row = parser.ReadFields()!;
                    if (!countries.Contains(row[0])) continue;
                    if (row.Length != headers.Length) throw new InvalidDataException("Malformed UNDP row.");
                    series.Add(new Series(row[0], columns.Select(c => new Observation(c.name[^4..], DataRules.ParseNumber(row[c.index]), definition.StatusDefault)).ToArray()));
                }
                note = "HDR 2025 · complete composite indices time series, 1990–2023. Frozen edition; no automatic substitution of methodology.";
                break;
            }
            case "imf":
            {
                var url = $"https://www.imf.org/external/datamapper/api/v1/{definition.Code}/{string.Join('/', countries)}";
                using var doc = JsonDocument.Parse(await Read(url));
                var values = doc.RootElement.GetProperty("values").GetProperty(definition.Code);
                foreach (var country in values.EnumerateObject().Where(p => countries.Contains(p.Name)))
                    series.Add(new Series(country.Name, country.Value.EnumerateObject().Where(p => int.Parse(p.Name, CultureInfo.InvariantCulture) < asOf.Year)
                        .Select(p => new Observation(p.Name, Number(p.Value), "estimate")).ToArray()));
                note = definition.Notes;
                break;
            }
            case "imf-fm":
            {
                var url = $"https://www.imf.org/external/datamapper/api/v1/{definition.Code}/{string.Join('/', countries)}";
                using var doc = JsonDocument.Parse(await Read(url));
                var values = doc.RootElement.GetProperty("values").GetProperty(definition.Code);
                foreach (var country in values.EnumerateObject().Where(p => countries.Contains(p.Name)))
                    series.Add(new Series(country.Name, country.Value.EnumerateObject()
                        .Select(p => new Observation(p.Name, Number(p.Value), DataRules.FiscalMonitorStatus(p.Name, asOf))).ToArray()));
                note = definition.Notes;
                break;
            }
            case "tesouro-dpf":
            {
                using var reader = new StringReader(await Read(FederalDebtUrl));
                series.Add(new Series("BRA", DataRules.AggregateFederalDebt(reader, definition.StatusDefault)));
                note = "Estoque mensal da DPF em poder do mercado, somando dívida interna e externa. Valores do CSV em reais, convertidos para R$ milhões; títulos na carteira do Banco Central são excluídos para evitar mistura de conceitos.";
                break;
            }
            default: throw new InvalidOperationException("Provider not implemented.");
        }
        if (series.Count == 0) throw new InvalidDataException("Provider returned no selected countries.");
        var allowedCountries = definition.Provider == "worldbank-world" ? countries.Append("WLD").ToHashSet() : countries;
        return new Dataset(1, definition.Id, DateTimeOffset.UtcNow.ToString("O"), note, provenance ?? http.Evidence(urls), DataRules.Validate(series, allowedCountries, asOf, catalog.StartYear));
    }

    private static double? Number(JsonElement value) => value.ValueKind == JsonValueKind.Null ? null : value.ValueKind == JsonValueKind.Number ? value.GetDouble() : DataRules.ParseNumber(value.GetString());
    private static double? Transform(double? value, Indicator definition) => value is null ? null : definition.Transform == "complement" ? 100 - value : value * definition.Factor;
}
