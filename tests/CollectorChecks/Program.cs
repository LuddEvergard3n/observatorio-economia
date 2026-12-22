using Observatory;
using System.Diagnostics;
using System.IO.Compression;
using System.Text.Json;

var checks = 0;
void Check(bool condition, string label) { if (!condition) throw new Exception(label); checks++; }
void Reject(Action action, string label) { try { action(); } catch (Exception e) when (e is InvalidDataException or FormatException) { checks++; return; } throw new Exception(label); }
Observation Point(string period, double? value) => new(period, value, "published");
Dataset Data(params Observation[] points) => new(1, "sample", "2026-01-01T00:00:00Z", null, [], [new("BRA", points)]);
var productionCatalog = JsonSerializer.Deserialize<Catalog>(File.ReadAllText(Path.Combine(Directory.GetCurrentDirectory(), "catalog", "catalog.json")), new JsonSerializerOptions(JsonSerializerDefaults.Web))!;
Check(productionCatalog.Indicators.Any(i => i.Id == "labor-productivity" && i.Code == "SL.GDP.PCAP.EM.KD"), "Catalog labor productivity from WDI");
Check(productionCatalog.Indicators.Any(i => i.Id == "poverty-830" && i.Code == "SI.POV.UMIC"), "Catalog comparable poverty line from PIP/WDI");
Check(productionCatalog.Indicators.Any(i => i.Id == "primary-imf" && i.Provider == "imf-fm" && i.Code == "GGXONLB_G01_GDP_PT"), "Catalog IMF Fiscal Monitor primary balance");
Check(productionCatalog.Indicators.Any(i => i.Id == "electricity-dec" && i.Provider == "aneel-continuity"), "Catalog ANEEL continuity quality");
Check(productionCatalog.Indicators.Any(i => i.Id == "household-income-median" && i.Code.Contains("49264")), "Catalog official household income median");
Check(productionCatalog.Indicators.Any(i => i.Id == "ibc-br" && i.Code == "24364"), "Catalog seasonally adjusted IBC-Br");
Check(productionCatalog.Indicators.Any(i => i.Id == "inflation-expectations-12m" && i.Provider == "focus-inflation-12m"), "Catalog Focus 12-month inflation expectations");
Check(productionCatalog.Indicators.Count(i => new[] { "retail-volume", "services-volume", "credit-default-households", "credit-default-companies", "income-commitment", "international-reserves", "current-account" }.Contains(i.Id)) == 7, "Catalog recession-risk source series");
Check(productionCatalog.Indicators.Any(i => i.Id == "gdp-ppp-world" && i.Provider == "worldbank-world"), "Catalog world GDP per capita benchmark");
Check(productionCatalog.Indicators.Any(i => i.Id == "ppp-conversion-brazil" && i.Code == "PA.NUS.PPP"), "Catalog PPP conversion factor");
Check(productionCatalog.Indicators.Count(i => i.Id.StartsWith("trade-") || i.Id.StartsWith("exports-") || i.Id == "terms-of-trade") == 7, "Catalog trade and commodities module");
Check(productionCatalog.Indicators.Count(i => new[] { "productivity-hour", "total-factor-productivity", "capital-stock", "investment-private", "investment-public", "capacity-utilization", "manufacturing-value", "capital-goods-production", "rd-expenditure", "patent-applications", "high-tech-exports", "manufactured-exports", "economic-complexity", "industrial-business-dynamics" }.Contains(i.Id)) == 14, "Catalog productivity and industry module");
Check(productionCatalog.Indicators.Count(i => new[] { "industrial-business-dynamics", "industrial-business-deaths" }.Contains(i.Id) && i.Provider == "ibge" && i.Frequency == "annual") == 2, "Industrial demographic series use annual IBGE events");
Check(productionCatalog.Indicators.Count(i => new[] { "business-openings", "business-closures" }.Contains(i.Id) && i.Provider == "local" && i.Frequency == "monthly") == 2, "All-sector CNPJ events remain distinct from industry");
var business = JsonSerializer.Deserialize<LocalDataset>(File.ReadAllText(Path.Combine(Directory.GetCurrentDirectory(), "catalog", "local", "mapa-empresas-2026.json")), new JsonSerializerOptions(JsonSerializerDefaults.Web))!;
Check(business.Metrics.Values.All(series => series.Length == 1 && series[0].Country == "BRA" && series[0].Observations.Length == 8), "Mapa de Empresas publishes eight national months per event");
Check(business.Metrics["openings"][0].Observations.Take(4).Sum(point => point.Value) == 2066283 && business.Metrics["openings"][0].Observations.Skip(4).Sum(point => point.Value) == 1920695, "Mapa openings reconcile to both official quadrimesters");
Check(business.Metrics["closures"][0].Observations.Take(4).Sum(point => point.Value) == 1127077 && business.Metrics["closures"][0].Observations.Skip(4).Sum(point => point.Value) == 1063529, "Mapa closures reconcile to both official quadrimesters");
Check(productionCatalog.Indicators.Any(i => i.Id == "rail-efficiency" && i.Provider == "antt-rail" && i.Unit == "L / mil TKU"), "Catalog ANTT freight fuel intensity");
Check(productionCatalog.Indicators.Any(i => i.Id == "roads-paved" && i.Provider == "local" && i.Code == "wdi-roads-paved-2012.json#roads-paved"), "Catalog archived WDI road coverage");
var rail = RailFuelEfficiency.Aggregate([new(2024, "A", 100, 2), new(2024, "B", 300, 4), new(2025, "A", 100, null)]);
Check(rail.Length == 1 && rail[0].Year == 2024 && Math.Abs(rail[0].LitersPerThousandTku - 3.5) < 1e-8, "Weight rail fuel intensity and omit incomplete years");
Check(RailFuelEfficiency.Aggregate([new(2020, "A", 100, 3), new(2020, "B", 10, 1315)]).Length == 0, "Omit anomalous rail source year");
Check(DataRules.ParseNumber("12,5") == 12.5, "Decimal comma");
Check(DataRules.ParseNumber("...") is null, "Missing marker");
Reject(() => DataRules.ParseNumber("NaN"), "Reject non-finite values");
var continuity = DataRules.AggregateContinuity(
    Enumerable.Range(1, 12).SelectMany(month => new[] { ("A", month, 1d), ("B", month, 3d) }),
    Enumerable.Range(1, 12).SelectMany(month => new[] { ("A", month, 1d), ("B", month, 3d) }));
Check(Math.Abs(continuity - 30) < 1e-8, "Weight and sum monthly DEC/FEC");
Check(Math.Abs(DataRules.AggregateContinuity(Enumerable.Range(1, 12).SelectMany(month => new[] { ("A", month, 2d), ("A", month, 2d) }), Enumerable.Range(1, 12).Select(month => ("A", month, 1d))) - 24) < 1e-8, "Ignore identical ANEEL duplicate rows");
Reject(() => DataRules.AggregateContinuity(Enumerable.Range(1, 12).SelectMany(month => new[] { ("A", month, 2d), ("A", month, month == 1 ? 3d : 2d) }), Enumerable.Range(1, 12).Select(month => ("A", month, 1d))), "Reject conflicting ANEEL duplicate rows");
Reject(() => DataRules.AggregateContinuity([("A", 1, 1d)], [("A", 1, 1d)]), "Reject incomplete continuity year");
Check(DataRules.SidraPeriod("202403", "quarterly") == "2024-Q3", "Quarter code");
Check(DataRules.SidraPeriod("202403", "rolling-quarter") == "2024-03", "Rolling quarter code");
Reject(() => DataRules.SidraPeriod("202405", "quarterly"), "Reject invalid quarter");
var allowed = new HashSet<string> { "BRA" };
var cutoff = new DateOnly(2026, 3, 15);
Check(DataRules.FiscalMonitorStatus("2025", cutoff) == "published" && DataRules.FiscalMonitorStatus("2026", cutoff) == "estimate", "Separate Fiscal Monitor history and current projection");
var valid = DataRules.Validate([new("BRA", [Point("1987", 1), Point("2026-03", 2), Point("2026-04", 3), Point("2026-03-16", 4), Point("2026-Q2", 5)])], allowed, cutoff, 1988);
Check(valid[0].Observations.Length == 1, "Filter out-of-window observations");
Reject(() => DataRules.Validate([new("BRA", [Point("2025", 1), Point("2025", 2)])], allowed, cutoff, 1988), "Reject duplicates");
Reject(() => DataRules.Validate([new("BRA", [Point("2025-13", 1)])], allowed, cutoff, 1988), "Reject invalid month");
var revisions = DataRules.Diff(Data(Point("2020", 1), Point("2021", 2)), Data(Point("2020", 3), Point("2022", 4)), "now");
Check(revisions.Length == 2 && revisions.Any(r => r.Period == "2021" && r.Current is null), "Record revisions and removals, not additions");
var deflated = DataRules.Deflate([Point("2025-01", 100), Point("2025-02", 110), Point("2025-03", 121)], [Point("2025-02", 10), Point("2025-03", 10)], "2025-02");
Check(Math.Abs(deflated[0].Value!.Value - 110) < 1e-8 && Math.Abs(deflated[2].Value!.Value - 110) < 1e-8, "Deflate in both directions");
Check(DataRules.Deflate([Point("2025-01", 100)], [], "2025-02")[0].Value is null, "No imputed inflation");
var localSource = new LocalDataset(1, "https://example.org/source", new string('a', 64), "fixture", new Dictionary<string, Series[]> { ["network"] = [new("BRA", [Point("2023", 59.7)])] });
Check(localSource.Metrics["network"].Single().Observations.Single().Value == 59.7, "Retain local national source value without imputation");
var cagedFixture = JsonSerializer.Deserialize<LocalDataset>(File.ReadAllText(Path.Combine(Directory.GetCurrentDirectory(), "catalog", "local", "novo-caged-2024-2026.json")), new JsonSerializerOptions(JsonSerializerDefaults.Web))!;
var caged = cagedFixture.Metrics["net-balance"].Single().Observations;
Check(caged.Length == 26 && caged.Single(p => p.Period == "2026-08").Value == 165827 && caged.Single(p => p.Period == "2025-12").Value == -618164, "Retain audited Novo Caged monthly balances without aggregation");
var regional = JsonSerializer.Deserialize<StateRegionalDataset>(File.ReadAllText(Path.Combine(Directory.GetCurrentDirectory(), "public", "data", "regions", "states.json")), new JsonSerializerOptions(JsonSerializerDefaults.Web))!;
Check(regional.States.Length == 27 && regional.States.Select(state => state.Uf).Distinct().Count() == 27, "Regional package has 27 unique states");
Check(regional.Metrics.Length == 10 && regional.Metrics.All(metric => metric.Series.Length == 27), "Regional metrics cover every state");
Check(regional.Metrics.Single(metric => metric.Id == "gdp-per-capita").Series.Single(series => series.Country == "SP").Observations.Single(point => point.Period == "2023").Value is > 74000 and < 75000, "Regional GDP per capita retains the published 2023 ratio");
using (var map = JsonDocument.Parse(File.ReadAllText(Path.Combine(Directory.GetCurrentDirectory(), "public", "data", "regions", "brazil-states.geojson"))))
    Check(map.RootElement.GetProperty("features").GetArrayLength() == 27, "Regional GeoJSON has one feature per state");
var debtCsv = "Titulo/Contrato;Vencimento do Titulo/Contrato;Valor do Estoque;Quantidade do Estoque;Mes do Estoque;Classe da Carteira;Tipo de Divida\nA;01/01/2030;1000000,00;1;08/2026;Mercado;Dívida Interna\nB;01/01/2030;500000,00;1;08/2026;Mercado;Dívida Externa\nC;01/01/2030;9000000,00;1;08/2026;Banco Central;Dívida Interna";
var debt = DataRules.AggregateFederalDebt(new StringReader(debtCsv), "published");
Check(debt.Length == 1 && debt[0].Period == "2026-08" && debt[0].Value == 1.5, "Aggregate DPF market stock without BCB portfolio");
using var workbookBytes = new MemoryStream();
using (var zip = new ZipArchive(workbookBytes, ZipArchiveMode.Create, true))
{
    var strings = zip.CreateEntry("xl/sharedStrings.xml");
    await using (var writer = new StreamWriter(strings.Open())) await writer.WriteAsync("<sst xmlns=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\"><si><t>BRA</t></si></sst>");
    var sheet = zip.CreateEntry("xl/worksheets/sheet2.xml");
    await using var sheetWriter = new StreamWriter(sheet.Open());
    await sheetWriter.WriteAsync("<worksheet xmlns=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\"><sheetData><row r=\"1\"><c r=\"B1\" t=\"s\"><v>0</v></c><c r=\"AY1\"><v>0.909</v></c></row><row r=\"2\"><c r=\"B2\" t=\"s\"><v>0</v></c><c r=\"AY2\"><v>0.910</v></c></row></sheetData></worksheet>");
}
using (var workbook = new Workbook(workbookBytes.ToArray()))
{
    var rows = workbook.Rows("xl/worksheets/sheet2.xml");
    Check(rows.Length == 2 && rows[0]["B"] == "BRA" && rows[0]["AY"] == "0.909", "Read XLSX shared strings and sparse columns");
    var streamed = workbook.FindRows("xl/worksheets/sheet2.xml", r => r.GetValueOrDefault("B") == "BRA").ToArray();
    Check(streamed.Length == 2 && streamed[1]["AY"] == "0.910", "Stream consecutive XLSX rows without skipping");
}
// Exercise the real publication boundary without network: an unsupported provider must preserve the existing file.
var fixture = Path.GetFullPath(Path.Combine(".cache", "retention-check", Guid.NewGuid().ToString("N")));
Directory.CreateDirectory(Path.Combine(fixture, "series"));
var options = new JsonSerializerOptions(JsonSerializerDefaults.Web);
var datasetFile = Path.Combine(fixture, "series", "sample.json");
var original = JsonSerializer.Serialize(Data(Point("2025", 42)), options);
await File.WriteAllTextAsync(datasetFile, original);
var catalogFile = Path.Combine(fixture, "catalog.json");
foreach (var provider in new[] { "unsupported-test-provider", "derived" })
{
    var catalog = new Catalog(1, 1988, 2026, [new("BRA", "Brasil", "América", "#000000")], [new("sample", "Sample", "", "activity", "%", "annual", provider, "Fixture", "https://example.org", "Fixture", "", "published")]);
    await File.WriteAllTextAsync(catalogFile, JsonSerializer.Serialize(catalog, options));
    using var process = new Process { StartInfo = new ProcessStartInfo("dotnet") { RedirectStandardOutput = true, RedirectStandardError = true, UseShellExecute = false } };
    foreach (var argument in new[] { typeof(Providers).Assembly.Location, "--catalog", catalogFile, "--output", fixture, "--as-of", "2026-03-15", "--skip-regions" }) process.StartInfo.ArgumentList.Add(argument);
    process.Start();
    var stdout = process.StandardOutput.ReadToEndAsync();
    var stderr = process.StandardError.ReadToEndAsync();
    await process.WaitForExitAsync();
    await Task.WhenAll(stdout, stderr);
    Check(process.ExitCode == 1, "All-failed collection signals failure");
    Check(await File.ReadAllTextAsync(datasetFile) == original, "Failed connector never overwrites existing series");
    var retainedManifest = JsonSerializer.Deserialize<Manifest>(await File.ReadAllTextAsync(Path.Combine(fixture, "manifest.json")), options)!;
    Check(retainedManifest.Indicators[0].Status == "error" && retainedManifest.Indicators[0].Summaries["BRA"].Value == 42, "Manifest preserves the value and reports the failure");
}
var reconciledCatalog = new Catalog(1, 1988, 2026, [new("BRA", "Brasil", "América", "#000000")], [new("sample", "Current definition", "", "activity", "%", "annual", "worldbank", "Fixture", "https://example.org", "Fixture", "", "published")]);
await File.WriteAllTextAsync(catalogFile, JsonSerializer.Serialize(reconciledCatalog, options));
using (var process = new Process { StartInfo = new ProcessStartInfo("dotnet") { RedirectStandardOutput = true, RedirectStandardError = true, UseShellExecute = false } })
{
    foreach (var argument in new[] { typeof(Providers).Assembly.Location, "--catalog", catalogFile, "--output", fixture, "--as-of", "2026-03-15", "--manifest-only" }) process.StartInfo.ArgumentList.Add(argument);
    process.Start();
    var stdout = process.StandardOutput.ReadToEndAsync();
    var stderr = process.StandardError.ReadToEndAsync();
    await process.WaitForExitAsync();
    await Task.WhenAll(stdout, stderr);
    Check(process.ExitCode == 0, "Manifest-only reconciliation succeeds without fetching the configured provider");
}
var reconciled = JsonSerializer.Deserialize<Manifest>(await File.ReadAllTextAsync(Path.Combine(fixture, "manifest.json")), options)!;
Check(reconciled.Indicators[0].Definition.Name == "Current definition" && reconciled.Indicators[0].Status == "ready" && reconciled.ObservationCount == 1, "Manifest-only reconciliation uses the current catalog and restored series");
Console.WriteLine($"{checks} collector checks passed.");
