using System.Globalization;
using System.Text.Json;
using System.Text.Json.Nodes;

namespace Observatory;

/// <summary>Build the auditable state-level snapshot used by the regional module.</summary>
public static class StateRegions
{
    private static readonly JsonSerializerOptions Options = new(JsonSerializerDefaults.Web) { WriteIndented = false };
    private static readonly StateRegion[] States =
    [
        new("11", "RO", "Rondônia", "Norte"), new("12", "AC", "Acre", "Norte"), new("13", "AM", "Amazonas", "Norte"),
        new("14", "RR", "Roraima", "Norte"), new("15", "PA", "Pará", "Norte"), new("16", "AP", "Amapá", "Norte"),
        new("17", "TO", "Tocantins", "Norte"), new("21", "MA", "Maranhão", "Nordeste"), new("22", "PI", "Piauí", "Nordeste"),
        new("23", "CE", "Ceará", "Nordeste"), new("24", "RN", "Rio Grande do Norte", "Nordeste"), new("25", "PB", "Paraíba", "Nordeste"),
        new("26", "PE", "Pernambuco", "Nordeste"), new("27", "AL", "Alagoas", "Nordeste"), new("28", "SE", "Sergipe", "Nordeste"),
        new("29", "BA", "Bahia", "Nordeste"), new("31", "MG", "Minas Gerais", "Sudeste"), new("32", "ES", "Espírito Santo", "Sudeste"),
        new("33", "RJ", "Rio de Janeiro", "Sudeste"), new("35", "SP", "São Paulo", "Sudeste"), new("41", "PR", "Paraná", "Sul"),
        new("42", "SC", "Santa Catarina", "Sul"), new("43", "RS", "Rio Grande do Sul", "Sul"), new("50", "MS", "Mato Grosso do Sul", "Centro-Oeste"),
        new("51", "MT", "Mato Grosso", "Centro-Oeste"), new("52", "GO", "Goiás", "Centro-Oeste"), new("53", "DF", "Distrito Federal", "Centro-Oeste")
    ];

    private static readonly Dictionary<string, double> GdpGrowth2023 = new()
    {
        ["AC"] = 14.7, ["AL"] = 3.5, ["AP"] = 2.9, ["AM"] = 2.1, ["BA"] = 2.3, ["CE"] = 3.0, ["DF"] = 3.3,
        ["ES"] = 3.4, ["GO"] = 4.8, ["MA"] = 3.6, ["MT"] = 12.9, ["MS"] = 13.4, ["MG"] = 3.4, ["PA"] = 1.4,
        ["PB"] = 3.0, ["PR"] = 4.3, ["PE"] = 2.4, ["PI"] = 3.1, ["RJ"] = 5.7, ["RN"] = 4.2, ["RS"] = 1.3,
        ["RO"] = 1.3, ["RR"] = 4.2, ["SC"] = 1.9, ["SP"] = 1.4, ["SE"] = 3.1, ["TO"] = 7.9
    };

    private static readonly Dictionary<string, double> Ideb2023 = new()
    {
        ["AC"] = 4.8, ["AL"] = 5.0, ["AP"] = 4.3, ["AM"] = 4.8, ["BA"] = 4.2, ["CE"] = 5.5, ["DF"] = 5.0,
        ["ES"] = 5.3, ["GO"] = 5.5, ["MA"] = 4.5, ["MT"] = 4.9, ["MS"] = 4.8, ["MG"] = 4.9, ["PA"] = 4.4,
        ["PB"] = 4.5, ["PR"] = 5.5, ["PE"] = 5.0, ["PI"] = 5.2, ["RJ"] = 4.9, ["RN"] = 4.1, ["RS"] = 4.9,
        ["RO"] = 4.8, ["RR"] = 4.3, ["SC"] = 5.2, ["SP"] = 5.4, ["SE"] = 4.4, ["TO"] = 4.9
    };

    private static readonly Dictionary<string, double> GdpPerCapitaRatio2023 = new()
    {
        ["RO"] = 0.90, ["AC"] = 0.59, ["AM"] = 0.76, ["RR"] = 0.73, ["PA"] = 0.58, ["AP"] = 0.71, ["TO"] = 0.79,
        ["MA"] = 0.41, ["PI"] = 0.46, ["CE"] = 0.49, ["RN"] = 0.57, ["PB"] = 0.45, ["PE"] = 0.55, ["AL"] = 0.53,
        ["SE"] = 0.51, ["BA"] = 0.57, ["MG"] = 0.88, ["ES"] = 1.02, ["RJ"] = 1.36, ["SP"] = 1.44, ["PR"] = 1.09,
        ["SC"] = 1.25, ["RS"] = 1.11, ["MS"] = 1.24, ["MT"] = 1.38, ["GO"] = 0.89, ["DF"] = 2.41
    };

    /// <summary>Download bounded official inputs and publish the regional JSON and state geometry atomically.</summary>
    public static async Task Collect(HttpStore http, string output, bool refreshGeometry)
    {
        var directory = Path.Combine(output, "regions");
        Directory.CreateDirectory(directory);
        var metrics = new List<StateMetric>();
        var gdp = await Sidra(http, "5938", "37", "annual", factor: 0.000001);
        var population = await Sidra(http, "6579", "9324", "annual");
        metrics.Add(Metric("gdp-total", "PIB total", "R$ bilhões correntes", "annual", "IBGE · Contas Regionais", "https://sidra.ibge.gov.br/tabela/5938", "neutral", "Valores correntes. Não usar a variação nominal como crescimento real.", gdp));
        metrics.Add(Metric("gdp-per-capita", "PIB por habitante", "R$ correntes por habitante", "annual", "IBGE · Contas Regionais e estimativas populacionais", "https://www.ibge.gov.br/estatisticas/economicas/contas-nacionais/9054-contas-regionais-do-brasil.html", "higher", "Cálculo mecânico: PIB estadual dividido pela população no mesmo ano. Para 2023, razão estadual publicada pelo IBGE multiplicada pelo PIB per capita nacional de R$ 51.693,92; anos sem população comparável ficam ausentes.", PerCapita(gdp, population)));
        metrics.Add(Metric("gdp-growth", "Crescimento real do PIB", "% no ano", "annual", "IBGE · Contas Regionais 2023", "https://www.ibge.gov.br/estatisticas/economicas/contas-nacionais/9054-contas-regionais-do-brasil.html", "higher", "Variação em volume de 2023. Uma observação isolada não mede tendência.", StaticSeries("2023", GdpGrowth2023)));
        metrics.Add(Metric("median-income", "Renda domiciliar mediana", "R$ mensais por habitante", "annual", "IBGE · PNAD Contínua", "https://sidra.ibge.gov.br/tabela/7438", "higher", "Limite superior do percentil 50 da renda domiciliar per capita, em preços médios do ano.", await Sidra(http, "7438", "10769", "annual", "/c1019/49264")));
        metrics.Add(Metric("unemployment", "Taxa de desemprego", "% da força de trabalho", "quarterly", "IBGE · PNAD Contínua", "https://sidra.ibge.gov.br/tabela/4099", "lower", "Trimestres calendários; não é a série de trimestre móvel usada em outras telas.", await Sidra(http, "4099", "4099", "quarterly")));
        metrics.Add(Metric("informality", "Taxa de informalidade", "% das pessoas ocupadas", "annual", "IBGE · ODS", "https://sidra.ibge.gov.br/tabela/9535", "lower", "Pessoas de 15 anos ou mais ocupadas; total de homens e mulheres.", await Sidra(http, "9535", "8883", "annual", "/c2/6794")));
        metrics.Add(Metric("poverty", "Pobreza regional", "% da população", "annual", "IBGE · ODS", "https://sidra.ibge.gov.br/tabela/10660", "lower", "Linha de pobreza regional do indicador P1.1.1. Não comparar diretamente com outras linhas sem recalcular o conceito.", await Sidra(http, "10660", "14137", "annual")));
        metrics.Add(Metric("sanitation", "Domicílios com esgotamento adequado", "% dos domicílios", "annual", "IBGE · Censo 2022", "https://sidra.ibge.gov.br/tabela/6805", "higher", "Rede geral, rede pluvial ou fossa ligada à rede. Retrato censitário de 2022.", await Sidra(http, "6805", "1000381", "annual", "/c11558/46290")));
        metrics.Add(Metric("homicide", "Taxa de homicídios intencionais", "óbitos por 100 mil habitantes", "annual", "IBGE · ODS", "https://sidra.ibge.gov.br/tabela/6606", "lower", "Vítimas de homicídios intencionais por 100 mil habitantes.", await Sidra(http, "6606", "13532", "annual")));
        metrics.Add(Metric("ideb", "Ideb · anos finais", "nota de 0 a 10", "biennial", "Inep · Ideb 2023", "https://download.inep.gov.br/ideb/apresentacao_ideb_2023.pdf", "higher", "Resultado total dos anos finais do ensino fundamental por UF em 2023.", StaticSeries("2023", Ideb2023)));

        var dataset = new StateRegionalDataset(1, DateTimeOffset.UtcNow.ToString("O"), States, metrics.ToArray());
        await WriteAtomic(Path.Combine(directory, "states.json"), JsonSerializer.Serialize(dataset, Options));
        var geometryPath = Path.Combine(directory, "brazil-states.geojson");
        if (refreshGeometry || !File.Exists(geometryPath))
        {
            var features = new JsonArray();
            foreach (var state in States)
            {
                var geometry = JsonNode.Parse(await http.Get($"https://servicodados.ibge.gov.br/api/v3/malhas/estados/{state.Code}?formato=application/vnd.geo%2Bjson&qualidade=minima"))?.AsObject()
                    ?? throw new InvalidDataException($"IBGE geometry for {state.Uf} is invalid.");
                var feature = geometry["features"]?.AsArray().Single()?.AsObject()
                    ?? throw new InvalidDataException($"IBGE geometry for {state.Uf} contains no single state feature.");
                feature["properties"] = new JsonObject { ["code"] = state.Code, ["uf"] = state.Uf, ["name"] = state.Name };
                features.Add(feature.DeepClone());
            }
            await WriteAtomic(geometryPath, new JsonObject { ["type"] = "FeatureCollection", ["features"] = features }.ToJsonString(Options));
        }
    }

    private static StateMetric Metric(string id, string name, string unit, string frequency, string source, string url, string direction, string note, Series[] series) =>
        new(id, name, unit, frequency, source, url, direction, note, series);

    private static Series[] StaticSeries(string period, Dictionary<string, double> values) => States
        .Select(state => new Series(state.Uf, [new Observation(period, values[state.Uf], "published")])).ToArray();

    private static Series[] PerCapita(Series[] gdp, Series[] population) => States.Select(state =>
    {
        var populations = population.Single(series => series.Country == state.Uf).Observations.ToDictionary(point => point.Period, point => point.Value);
        var points = gdp.Single(series => series.Country == state.Uf).Observations.Select(point => new Observation(point.Period,
            point.Period == "2023" ? GdpPerCapitaRatio2023[state.Uf] * 51_693.92 : point.Value is not null && populations.GetValueOrDefault(point.Period) is > 0 ? point.Value * 1_000_000_000 / populations[point.Period] : null, "derived")).ToArray();
        return new Series(state.Uf, points);
    }).ToArray();

    private static async Task<Series[]> Sidra(HttpStore http, string table, string variable, string frequency, string categories = "", double factor = 1)
    {
        var url = $"https://apisidra.ibge.gov.br/values/t/{table}/n3/all/v/{variable}/p/all{categories}?formato=json";
        using var document = JsonDocument.Parse(await http.Get(url));
        if (document.RootElement.ValueKind != JsonValueKind.Array || document.RootElement.GetArrayLength() < 2)
            throw new InvalidDataException($"SIDRA table {table} returned no state observations.");
        var header = document.RootElement[0];
        var periodKey = header.EnumerateObject().First(property => property.Name.EndsWith('C') && new[] { "Ano", "Trimestre" }.Any(label => property.Value.GetString()!.StartsWith(label, StringComparison.Ordinal))).Name;
        var rows = document.RootElement.EnumerateArray().Skip(1).Where(row => States.Any(state => state.Code == row.GetProperty("D1C").GetString()));
        return rows.GroupBy(row => row.GetProperty("D1C").GetString()!).Select(group =>
        {
            var state = States.Single(item => item.Code == group.Key);
            var observations = group.Select(row => new Observation(Period(row.GetProperty(periodKey).GetString()!, frequency), Parse(row.GetProperty("V").GetString()) * factor, "published")).ToArray();
            return new Series(state.Uf, observations);
        }).OrderBy(series => Array.FindIndex(States, state => state.Uf == series.Country)).ToArray();
    }

    private static string Period(string value, string frequency) => frequency == "quarterly" && value.Length == 6
        ? $"{value[..4]}-Q{value[^1]}" : value[..4];

    private static double? Parse(string? value) => double.TryParse(value, NumberStyles.Float, CultureInfo.InvariantCulture, out var parsed) ? parsed : null;

    private static async Task WriteAtomic(string path, string content)
    {
        var temporary = path + ".tmp";
        await File.WriteAllTextAsync(temporary, content);
        File.Move(temporary, path, true);
    }
}
