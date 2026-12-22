using System.Globalization;
using System.Security.Cryptography;
using System.Text.Json;
using Observatory;

var options = new JsonSerializerOptions(JsonSerializerDefaults.Web) { WriteIndented = false };
var root = Directory.GetCurrentDirectory();
string Argument(string name, string fallback) { var index = Array.IndexOf(args, name); return index >= 0 && index + 1 < args.Length ? args[index + 1] : fallback; }
var output = Path.GetFullPath(Argument("--output", "public/data"));
var catalogPath = Path.GetFullPath(Argument("--catalog", "catalog/catalog.json"));
var catalog = JsonSerializer.Deserialize<Catalog>(await File.ReadAllTextAsync(catalogPath), options) ?? throw new InvalidDataException("Missing catalog.");
var localDate = DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeBySystemTimeZoneId(DateTimeOffset.UtcNow, "America/Sao_Paulo").DateTime);
var asOf = DateOnly.Parse(Argument("--as-of", localDate.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture)), CultureInfo.InvariantCulture);
if (asOf.Year > catalog.EndYear) asOf = new DateOnly(catalog.EndYear, 12, 31);
var localTime = TimeZoneInfo.ConvertTimeBySystemTimeZoneId(DateTimeOffset.UtcNow, "America/Sao_Paulo");
var full = args.Contains("--full") || (localDate.DayOfWeek == DayOfWeek.Sunday && localTime.Hour == 3);
var manifestOnly = args.Contains("--manifest-only");
var skipRegions = args.Contains("--skip-regions");
var filter = Argument("--only", "").Split(',', StringSplitOptions.RemoveEmptyEntries).ToHashSet();
Directory.CreateDirectory(output);
Directory.CreateDirectory(Path.Combine(output, "series"));
using var http = new HttpStore(Path.Combine(root, ".cache", "http"), Path.Combine(root, ".cache", "raw"));
if (args.Contains("--ports-only"))
{
    var source = new FileInfo(Argument("--ports-annex", Path.Combine(root, ".cache", "cppi-2025-annex.xlsx")));
    if (!source.Exists || source.Length is < 1 or > 16_000_000) throw new InvalidDataException("CPPI annex is absent or oversized.");
    var bytes = await File.ReadAllBytesAsync(source.FullName);
    var snapshot = PortEfficiencyReader.Read(bytes, Convert.ToHexStringLower(SHA256.HashData(bytes)));
    await WriteAtomic(Path.Combine(output, "port-efficiency.json"), snapshot);
    Console.WriteLine($"CPPI: {snapshot.Ports.Length} Brazilian ports; {snapshot.Ports.Count(port => port.Scores[5].HasValue)} with a 2025 score.");
    return;
}
if (args.Contains("--historical-early-only"))
{
    var file = new FileInfo(Argument("--maddison-workbook", Path.Combine(root, ".cache", "maddison2023_web.xlsx")));
    if (!file.Exists || file.Length is < 1 or > 16_000_000) throw new InvalidDataException("Maddison workbook is absent or oversized.");
    var source = await File.ReadAllBytesAsync(file.FullName);
    var hash = Convert.ToHexStringLower(SHA256.HashData(source));
    var early = EarlyTrajectoriesReader.Read(source, hash);
    await WriteAtomic(Path.Combine(output, "trajectories-before-1990.json"), early);
    Console.WriteLine($"Maddison: {early.Countries.Length} countries; {early.Countries.Sum(country => country.Points.Length)} historical estimates.");
    return;
}
if (args.Contains("--education-inputs-only"))
{
    var dropout = await File.ReadAllBytesAsync(Argument("--dropout-archive", Path.Combine(root, ".cache", "inep-rendimento-2025.zip")));
    var spending = await File.ReadAllBytesAsync(Argument("--spending-archive", Path.Combine(root, ".cache", "inep-gasto-aluno.zip")));
    if (dropout.Length is < 1 or > 16_000_000 || spending.Length is < 1 or > 16_000_000)
        throw new InvalidDataException("Inep archive is absent or oversized.");
    var inputs = EducationInputsReader.Read(dropout, Convert.ToHexStringLower(SHA256.HashData(dropout)),
        spending, Convert.ToHexStringLower(SHA256.HashData(spending)));
    await WriteAtomic(Path.Combine(output, "education-inputs.json"), inputs);
    Console.WriteLine($"Education inputs: {inputs.DropoutYear} dropout and {inputs.Spending.Length} spending years.");
    return;
}
if (args.Contains("--works-only"))
{
    var index = await WorksInventory.Collect(output);
    await WriteAtomic(Path.Combine(output, "works-index.json"), index);
    Console.WriteLine($"Obrasgov {index.SourceDate}: {index.WorkCount} works from {index.SourceProjectCount} registered interventions; {index.InvalidPhysicalRecords} invalid physical percentages hidden.");
    return;
}
if (args.Contains("--education-outcomes-only"))
{
    async Task<(byte[] Bytes, string Hash)> Source(string flag, string url)
    {
        var path = Argument(flag, "");
        if (path.Length == 0)
        {
            var bytes = Convert.FromBase64String(await http.Get(url, binary: true));
            return (bytes, http.Evidence([url]).Single().Sha256);
        }
        var local = new FileInfo(path);
        if (!local.Exists || local.Length is < 1 or > 32 * 1024 * 1024) throw new InvalidDataException("Education source file is absent or oversized.");
        var content = await File.ReadAllBytesAsync(local.FullName);
        return (content, Convert.ToHexStringLower(SHA256.HashData(content)));
    }
    var inep = await Source("--inep-archive", EducationOutcomesReader.InepUrl);
    var unesco = await Source("--unesco-profile", EducationOutcomesReader.UnescoUrl);
    if (unesco.Bytes.Length < 4 || System.Text.Encoding.ASCII.GetString(unesco.Bytes, 0, 4) != "%PDF")
        throw new InvalidDataException("UNESCO source is not a PDF.");
    var outcomes = EducationOutcomesReader.Read(inep.Bytes, inep.Hash, unesco.Hash);
    await WriteAtomic(Path.Combine(output, "education-outcomes.json"), outcomes);
    Console.WriteLine($"Education: {outcomes.Stages.Length} Saeb stages, {outcomes.UpperSecondaryCompletion.Length} completion years.");
    return;
}
if (args.Contains("--debt-profile-only"))
{
    var archive = Convert.FromBase64String(await http.Get(DebtProfileReader.AnnexUrl, binary: true));
    var source = http.Evidence([DebtProfileReader.AnnexUrl]).Single();
    var profile = DebtProfileReader.Read(archive, source.Sha256);
    await WriteAtomic(Path.Combine(output, "debt-profile-2026-10.json"), profile);
    Console.WriteLine($"RMD debt profile: {profile.Period}; DPF R$ {profile.TotalBillion:F1} billion; source SHA-256 {profile.SourceSha256}.");
    return;
}
if (args.Contains("--trajectories-only"))
{
    string[] historicalIds = ["BRA", "FIN", "GRC", "KOR", "POL", "EST"];
    var historicalCatalog = catalog with
    {
        StartYear = 1990,
        Countries = historicalIds.Select(id => catalog.Countries.FirstOrDefault(country => country.Id == id) ?? new Country(id, id, "", "")).ToArray()
    };
    string[] historicalIndicators = ["gdp-ppp", "population", "investment", "manufacturing-value"];
    var historicalProvider = new Providers(http, historicalCatalog, asOf, output, catalogPath);
    var historical = new List<Dataset>();
    foreach (var id in historicalIndicators)
    {
        var definition = catalog.Indicators.Single(indicator => indicator.Id == id && indicator.Provider == "worldbank");
        var dataset = await historicalProvider.Fetch(definition, null, true);
        if (dataset.Series.Length != historicalIds.Length || dataset.Series.Any(series =>
                !series.Observations.Any(point => int.TryParse(point.Period, CultureInfo.InvariantCulture, out var year) && year <= 1995 && point.Value is > 0) ||
                !series.Observations.Any(point => int.TryParse(point.Period, CultureInfo.InvariantCulture, out var year) && year >= 2020 && point.Value is > 0)))
            throw new InvalidDataException($"Historical {id} lacks a required country or reference period.");
        historical.Add(dataset);
    }
    await WriteAtomic(Path.Combine(output, "trajectories-gdp-ppp.json"), new { schemaVersion = 1, generatedAt = DateTimeOffset.UtcNow.ToString("O"), datasets = historical });
    Console.WriteLine($"Historical trajectories: {historicalIds.Length} countries; {historical.Sum(dataset => dataset.Series.Sum(series => series.Observations.Count(point => point.Value is > 0)))} observations across {historical.Count} indicators.");
    return;
}
var providers = new Providers(http, catalog, asOf, output, catalogPath);
var entries = new List<Entry>();
var revisions = new List<Revision>();
var revisionPath = Path.Combine(output, "revisions.json");
if (File.Exists(revisionPath)) revisions.AddRange(JsonSerializer.Deserialize<Revision[]>(await File.ReadAllTextAsync(revisionPath), options) ?? []);
Manifest? previousManifest = File.Exists(Path.Combine(output, "manifest.json")) ? JsonSerializer.Deserialize<Manifest>(await File.ReadAllTextAsync(Path.Combine(output, "manifest.json")), options) : null;
foreach (var definition in catalog.Indicators)
{
    var file = Path.Combine(output, "series", definition.Id + ".json");
    Dataset? dataset = File.Exists(file) ? JsonSerializer.Deserialize<Dataset>(await File.ReadAllTextAsync(file), options) : null;
    var oldEntry = previousManifest?.Indicators.FirstOrDefault(e => e.Definition.Id == definition.Id);
    var lastSuccess = dataset?.RetrievedAt;
    var at = DateTimeOffset.UtcNow.ToString("O");
    var status = "pending";
    string? error = null;
    if (manifestOnly)
    {
        at = oldEntry?.LastAttempt ?? at;
        status = definition.Provider == "pending" ? "pending" : dataset?.Series.Any(s => s.Observations.Any(p => p.Value.HasValue)) == true ? "ready" : "empty";
        if (oldEntry?.Status == "error" && oldEntry.Definition.Provider == definition.Provider) { status = "error"; error = oldEntry.Error; }
    }
    else if (filter.Count > 0 && !filter.Contains(definition.Id))
    {
        if (oldEntry is not null) { entries.Add(oldEntry); continue; }
    }
    else if (definition.Provider != "pending")
    {
        try
        {
            if (definition.Provider == "derived" && new[] { "minimum-wage", "inpc" }.Any(id => entries.FirstOrDefault(e => e.Definition.Id == id)?.Status != "ready"))
                throw new InvalidDataException("A source needed for this calculation is unavailable; retained prior derived series.");
            var fresh = await providers.Fetch(definition, dataset, full || dataset is null);
            revisions.AddRange(DataRules.Diff(dataset, fresh, at));
            dataset = fresh;
            lastSuccess = fresh.RetrievedAt;
            status = fresh.Series.Any(s => s.Observations.Any(p => p.Value.HasValue)) ? "ready" : "empty";
            await WriteAtomic(file, fresh);
            Console.WriteLine($"OK {definition.Id}: {fresh.Series.Sum(s => s.Observations.Count(p => p.Value.HasValue))} observations");
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or IOException or InvalidDataException or JsonException or FormatException or InvalidOperationException or KeyNotFoundException)
        {
            status = "error";
            error = ex.Message.Length > 240 ? ex.Message[..240] : ex.Message;
            Console.Error.WriteLine($"RETAINED {definition.Id}: {error}");
        }
    }
    var summaries = new Dictionary<string, Summary>();
    foreach (var country in catalog.Countries)
    {
        var points = dataset?.Series.FirstOrDefault(s => s.Country == country.Id)?.Observations.Where(p => p.Value.HasValue).ToArray() ?? [];
        summaries[country.Id] = new Summary(points.FirstOrDefault()?.Period, points.LastOrDefault()?.Period, points.LastOrDefault()?.Value, points.Length, points.TakeLast(16).ToArray());
    }
    entries.Add(new Entry(definition, status, at, lastSuccess, error, summaries));
}
var failures = entries.Count(e => e.Status == "error");
var manifest = new Manifest(1, DateTimeOffset.UtcNow.ToString("O"), asOf.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture), catalog.StartYear, catalog.EndYear, catalog.Countries, entries.ToArray(), entries.Sum(e => e.Summaries.Values.Sum(s => s.Count)), failures);
await WriteAtomic(revisionPath, revisions.Distinct().ToArray());
await WriteAtomic(Path.Combine(output, "manifest.json"), manifest);
if (!manifestOnly && !skipRegions)
{
    await StateRegions.Collect(http, output, full);
    Console.WriteLine("Published regional snapshot for 27 states.");
}
Console.WriteLine($"Published snapshot: {manifest.ObservationCount} observations; {failures} failed connectors; {entries.Count(e => e.Status == "pending")} pending definitions.");
if (!entries.Any(e => e.Status == "ready")) Environment.ExitCode = 1;

/// Write through a temporary file on the same volume to avoid incomplete snapshots.
async Task WriteAtomic<T>(string path, T value)
{
    var temp = path + ".tmp";
    await File.WriteAllTextAsync(temp, JsonSerializer.Serialize(value, options));
    File.Move(temp, path, true);
}
