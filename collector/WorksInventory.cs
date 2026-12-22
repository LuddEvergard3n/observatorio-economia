using System.Collections.Concurrent;
using System.Globalization;
using System.Net;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

namespace Observatory;

public sealed record WorkContract(long Id, string Number, string? Supplier, string? Signed, double? GlobalValue, string? TransparencyUrl);
public sealed record WorkRecord(string Id, string Name, string State, string Status, string Agency,
    string? PlannedStart, string? PlannedEnd, double? PlannedInvestment, int PhysicalRecords,
    double? PhysicalPercent, int CommitmentRecords, double? Committed, double? Paid, WorkContract[] Contracts);
public sealed record WorksIndex(int SchemaVersion, string SourceDate, string GeneratedAt, string SourceUrl,
    int SourceProjectCount, int WorkCount, int InvalidPhysicalRecords, int ContractCount, int InvalidContractValues, Dictionary<string, int> States);

public static class WorksInventory
{
    private const string Api = "https://api-publica.obrasgov.gestao.gov.br/obras";
    private const int PageSize = 200;

    /// <summary>Collect the entire Obrasgov works register and join physical and financial records by official ID.</summary>
    public static async Task<WorksIndex> Collect(string output)
    {
        using var client = new HttpClient { Timeout = TimeSpan.FromSeconds(60) };
        client.DefaultRequestHeaders.UserAgent.ParseAdd("ObservatorioEconomia/0.1 (+https://github.com/LuddEvergard3n/observatorio-economia)");
        var sourceDate = (await Get(client, "/data-atualizacao")).RootElement.GetProperty("data_ultima_atualizacao").GetString()?[..10]
            ?? throw new InvalidDataException("Obrasgov lacks a source date.");
        if (!DateOnly.TryParseExact(sourceDate, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out _))
            throw new InvalidDataException("Obrasgov source date is invalid.");
        var cache = Path.Combine(Directory.GetCurrentDirectory(), ".cache", "obrasgov", sourceDate);
        Directory.CreateDirectory(cache);
        using var unfiltered = await Get(client, $"/projeto-investimento?pagina=1&tamanho_da_pagina=1", cache);
        var sourceProjects = unfiltered.RootElement.GetProperty("total_items").GetInt32();
        var works = new ConcurrentDictionary<string, WorkRecord>(StringComparer.Ordinal);
        await Pages(client, cache, "projeto-investimento", (item) =>
        {
            if (Text(item, "natureza_intervencao") != "Obra") return;
            var id = Text(item, "id_projeto_investimento");
            if (id.Length is < 3 or > 80 || !works.TryAdd(id, new WorkRecord(id, Text(item, "desc_nome"), MaybeText(item, "uf_principal") ?? "NI",
                Text(item, "situacao"), Text(item, "organizacao_resp"), MaybeText(item, "dt_inicial_prevista"),
                MaybeText(item, "dt_final_prevista"), Investment(item), 0, null, 0, null, null, [])))
                throw new InvalidDataException("Obrasgov work ID is absent or duplicated.");
        }, "&natureza_intervencao=Obra");
        var physical = new ConcurrentDictionary<string, (int Count, double? Percent)>();
        var invalidPhysical = 0;
        await Pages(client, cache, "execucao-fisica", item =>
        {
            var id = Text(item, "id_projeto_investimento");
            if (!works.ContainsKey(id)) return;
            var percent = Number(item, "percentual_execucao_fisica");
            if (percent is < 0 or > 100) { Interlocked.Increment(ref invalidPhysical); percent = null; }
            physical.AddOrUpdate(id, _ => (1, percent), (_, prior) => (prior.Count + 1, null));
        });
        var money = new ConcurrentDictionary<string, (int Count, double Committed, double Paid, bool HasCommitted, bool HasPaid)>();
        await Pages(client, cache, "empenho", item =>
        {
            var id = Text(item, "id_projeto_investimento");
            if (!works.ContainsKey(id)) return;
            var committed = Number(item, "valor_empenho");
            var paid = Number(item, "pago");
            if (committed is < 0 || paid is < 0) throw new InvalidDataException("Invalid Obrasgov financial value.");
            money.AddOrUpdate(id, _ => (1, committed ?? 0, paid ?? 0, committed.HasValue, paid.HasValue),
                (_, prior) => (prior.Count + 1, prior.Committed + (committed ?? 0), prior.Paid + (paid ?? 0),
                    prior.HasCommitted || committed.HasValue, prior.HasPaid || paid.HasValue));
        });
        var contracts = new ConcurrentBag<(string Project, WorkContract Contract)>();
        var invalidContractValues = 0;
        await Pages(client, cache, "contrato", item =>
        {
            var id = Text(item, "id_projeto_investimento");
            if (!works.ContainsKey(id)) return;
            var contractId = item.TryGetProperty("id_contrato", out var key) && key.ValueKind == JsonValueKind.Number ? key.GetInt64() : 0;
            var value = Number(item, "valor_global_contrato");
            var url = MaybeText(item, "link_transparencia");
            if (contractId <= 0 || (url is not null && !Uri.TryCreate(url, UriKind.Absolute, out _)))
                throw new InvalidDataException("Obrasgov contract has invalid identity, value or URL.");
            if (url is not null && !url.StartsWith("https://", StringComparison.Ordinal))
                throw new InvalidDataException("Obrasgov contract URL is not HTTPS.");
            if (value is < 0) { Interlocked.Increment(ref invalidContractValues); value = null; }
            contracts.Add((id, new WorkContract(contractId, Text(item, "numero_contrato"), MaybeText(item, "fornecedor_contrato"),
                MaybeText(item, "data_assinatura_contrato"), value, url)));
        });
        var contractsByProject = contracts.GroupBy(item => item.Project).ToDictionary(group => group.Key,
            group => group.Select(item => item.Contract).OrderBy(item => item.Id).ToArray());
        if (contractsByProject.Values.Any(group => group.Select(item => item.Id).Distinct().Count() != group.Length))
            throw new InvalidDataException("Obrasgov contract ID is duplicated within a project.");
        var updated = works.Values.Select(work =>
        {
            physical.TryGetValue(work.Id, out var progress);
            money.TryGetValue(work.Id, out var finance);
            return work with { PhysicalRecords = progress.Count, PhysicalPercent = progress.Count == 1 ? progress.Percent : null,
                CommitmentRecords = finance.Count, Committed = finance.HasCommitted ? finance.Committed : null,
                Paid = finance.HasPaid ? finance.Paid : null, Contracts = contractsByProject.GetValueOrDefault(work.Id) ?? [] };
        }).ToArray();
        if (updated.Length < 100_000 || updated.Any(work => work.State.Length != 2))
            throw new InvalidDataException("Obrasgov works inventory is incomplete or has invalid states.");
        var endingDate = (await Get(client, "/data-atualizacao")).RootElement.GetProperty("data_ultima_atualizacao").GetString()?[..10];
        if (endingDate != sourceDate) throw new InvalidDataException("Obrasgov changed during collection; retain the previous snapshot.");
        var states = updated.GroupBy(work => work.State).ToDictionary(group => group.Key, group => group.Count());
        if (states.Keys.Count(state => state != "NI") != 27 || states.Keys.Any(state => state != "NI" && state.Length != 2))
            throw new InvalidDataException("Obrasgov inventory does not cover all 27 UFs.");
        var folder = Path.Combine(output, "works");
        Directory.CreateDirectory(folder);
        var options = new JsonSerializerOptions(JsonSerializerDefaults.Web);
        foreach (var state in states.Keys.OrderBy(state => state, StringComparer.Ordinal))
        {
            var rows = updated.Where(work => work.State == state).OrderBy(work => work.Id, StringComparer.Ordinal).ToArray();
            var path = Path.Combine(folder, state + ".json");
            var temp = path + ".tmp";
            await File.WriteAllTextAsync(temp, JsonSerializer.Serialize(rows, options));
            File.Move(temp, path, true);
        }
        return new WorksIndex(2, sourceDate, DateTimeOffset.UtcNow.ToString("O"), Api + "/docs", sourceProjects, updated.Length, invalidPhysical, contracts.Count, invalidContractValues, states);
    }

    private static async Task<int> Pages(HttpClient client, string cache, string endpoint, Action<JsonElement> accept, string filter = "")
    {
        using var first = await Get(client, $"/{endpoint}?pagina=1&tamanho_da_pagina={PageSize}{filter}", cache);
        var total = first.RootElement.GetProperty("total_items").GetInt32();
        var pages = first.RootElement.GetProperty("total_pages").GetInt32();
        if (total < 1 || total > 400_000 || pages != (total + PageSize - 1) / PageSize)
            throw new InvalidDataException("Obrasgov pagination is outside expected bounds.");
        foreach (var item in first.RootElement.GetProperty("data").EnumerateArray()) accept(item);
        var observed = first.RootElement.GetProperty("data").GetArrayLength();
        var errors = new ConcurrentQueue<Exception>();
        await Parallel.ForEachAsync(Enumerable.Range(2, pages - 1), new ParallelOptions { MaxDegreeOfParallelism = 12 }, async (page, _) =>
        {
            try
            {
                using var document = await Get(client, $"/{endpoint}?pagina={page}&tamanho_da_pagina={PageSize}{filter}", cache);
                var root = document.RootElement;
                if (root.GetProperty("total_items").GetInt32() != total || root.GetProperty("page_number").GetInt32() != page)
                    throw new InvalidDataException("Obrasgov pagination changed during collection.");
                var items = root.GetProperty("data");
                foreach (var item in items.EnumerateArray()) accept(item);
                Interlocked.Add(ref observed, items.GetArrayLength());
            }
            catch (Exception error) { errors.Enqueue(error); }
        });
        if (errors.TryPeek(out var firstError)) throw new InvalidDataException("Obrasgov collection failed; previous snapshot retained.", firstError);
        if (observed != total) throw new InvalidDataException("Obrasgov page count does not match the register total.");
        return total;
    }

    private static async Task<JsonDocument> Get(HttpClient client, string path, string? cache = null)
    {
        var file = cache is null ? null : Path.Combine(cache, Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(path))) + ".json");
        if (file is not null && File.Exists(file)) return JsonDocument.Parse(await File.ReadAllBytesAsync(file));
        for (var attempt = 0; attempt < 3; attempt++)
        {
            HttpResponseMessage response;
            try { response = await client.GetAsync(Api + path, HttpCompletionOption.ResponseHeadersRead); }
            catch (Exception error) when ((error is HttpRequestException or TaskCanceledException) && attempt < 2)
            {
                await Task.Delay(TimeSpan.FromSeconds(2 << attempt));
                continue;
            }
            using (response)
            {
            if ((response.StatusCode == HttpStatusCode.TooManyRequests || (int)response.StatusCode >= 500) && attempt < 2)
            {
                await Task.Delay(TimeSpan.FromSeconds(2 << attempt));
                continue;
            }
            response.EnsureSuccessStatusCode();
            if (response.Content.Headers.ContentLength > 4 * 1024 * 1024) throw new InvalidDataException("Oversized Obrasgov page.");
            await using var stream = await response.Content.ReadAsStreamAsync();
            using var bytes = new MemoryStream();
            var buffer = new byte[81920];
            int count;
            while ((count = await stream.ReadAsync(buffer)) > 0)
            {
                if (bytes.Length + count > 4 * 1024 * 1024) throw new InvalidDataException("Oversized Obrasgov page.");
                bytes.Write(buffer, 0, count);
            }
            var payload = bytes.ToArray();
            var document = JsonDocument.Parse(payload, new JsonDocumentOptions { MaxDepth = 32 });
            if (file is not null)
            {
                var temp = file + ".tmp";
                await File.WriteAllBytesAsync(temp, payload);
                File.Move(temp, file, true);
            }
            return document;
            }
        }
        throw new HttpRequestException("Obrasgov retry limit reached.");
    }

    private static string Text(JsonElement item, string field) => MaybeText(item, field) ?? "";
    private static string? MaybeText(JsonElement item, string field) =>
        item.TryGetProperty(field, out var value) && value.ValueKind == JsonValueKind.String ? value.GetString() : null;
    private static double? Number(JsonElement item, string field) =>
        item.TryGetProperty(field, out var value) && value.ValueKind == JsonValueKind.Number ? value.GetDouble() : null;
    private static double? Investment(JsonElement item)
    {
        if (!item.TryGetProperty("investimentos_previstos", out var rows) || rows.ValueKind != JsonValueKind.Array) return null;
        var values = rows.EnumerateArray().Select(row => Number(row, "vl_investimento_previsto")).Where(value => value.HasValue).ToArray();
        if (values.Any(value => value < 0)) throw new InvalidDataException("Invalid Obrasgov planned investment.");
        return values.Length > 0 ? values.Sum(value => value!.Value) : null;
    }
}
