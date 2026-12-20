using System.Globalization;
using System.IO.Compression;

namespace Observatory;

public sealed record DebtSlice(string Id, double Billion);
public sealed record DebtMaturities(double UpTo12Billion, double UpTo24Billion, double UpTo36Billion);
public sealed record DebtProfile(
    int SchemaVersion, string Period, string GeneratedAt, string SourceUrl, string AnnexUrl, string SourceSha256,
    double TotalBillion, double InternalBillion, double ExternalBillion, DebtSlice[] Indexers,
    DebtMaturities Maturities, double AverageMaturityYears, double AverageCost12mPercent,
    double IssuanceCost12mPercent, DebtSlice[] Holders, double LiquidityReserveBillion, double LiquidityMonths);

public static class DebtProfileReader
{
    public const string ReportUrl = "https://www.tesourotransparente.gov.br/publicacoes/relatorio-mensal-da-divida-rmd/2026/10";
    public const string AnnexUrl = "https://thot-arquivos.tesouro.gov.br/publicacao-anexo/29772";
    private const string ReferenceMonth = "2026-10";

    /// <summary>Extract one pinned RMD edition, checking source headings and cross-table totals before publication.</summary>
    public static DebtProfile Read(byte[] archiveBytes, string sourceHash)
    {
        using var archive = new ZipArchive(new MemoryStream(archiveBytes), ZipArchiveMode.Read);
        var files = archive.Entries.Where(entry => entry.FullName.EndsWith(".xlsx", StringComparison.OrdinalIgnoreCase)).ToArray();
        if (files.Length != 1 || files[0].Length is < 1 or > 16_000_000) throw new InvalidDataException("Unexpected RMD annex archive.");
        using var file = new MemoryStream();
        using (var source = files[0].Open()) source.CopyTo(file);
        using var book = new Workbook(file.ToArray());

        var composition = book.Rows("xl/worksheets/sheet13.xml");
        RequireTitle(composition, "ANEXO 2.4");
        var comp = Latest(composition, "L");
        var period = Month(comp);
        if (period != ReferenceMonth) throw new InvalidDataException("RMD composition is not the pinned reference month.");
        string[] indexIds = ["fixed", "inflation", "floating", "exchange", "other"];
        string[] indexColumns = ["B", "D", "F", "H", "J"];
        var indexers = indexIds.Select((id, index) => new DebtSlice(id, Positive(comp, indexColumns[index], true))).ToArray();
        var total = Positive(comp, "L");
        RequireClose(indexers.Sum(item => item.Billion), total, "DPF indexer total");

        var maturityRows = book.Rows("xl/worksheets/sheet19.xml");
        RequireTitle(maturityRows, "ANEXO 3.1");
        var maturity = maturityRows.Where(row => Month(row) == period && row.ContainsKey("N"))
            .SingleOrDefault(row => Math.Abs(Positive(row, "N") - total) < 0.001)
            ?? throw new InvalidDataException("RMD DPF maturity total does not match composition.");
        var upTo12 = Positive(maturity, "B");
        var upTo24 = upTo12 + Positive(maturity, "D");
        var upTo36 = upTo24 + Positive(maturity, "F");
        if (upTo36 > total) throw new InvalidDataException("RMD maturity buckets exceed the DPF stock.");

        var holderRows = book.Rows("xl/worksheets/sheet16.xml");
        RequireTitle(holderRows, "ANEXO 2.7");
        var holder = Latest(holderRows, "R");
        if (Month(holder) != period) throw new InvalidDataException("RMD holder month differs from DPF month.");
        string[] holderIds = ["financial", "funds", "pension", "foreign", "direct", "government", "insurers", "other"];
        string[] holderColumns = ["B", "D", "F", "H", "J", "L", "N", "P"];
        var holders = holderIds.Select((id, index) => new DebtSlice(id, Positive(holder, holderColumns[index], true))).ToArray();
        var internalStock = Positive(holder, "R");
        RequireClose(holders.Sum(item => item.Billion), internalStock, "DPMFi holder total");
        if (internalStock >= total) throw new InvalidDataException("RMD internal debt must be smaller than total DPF.");
        if (!maturityRows.Any(row => Month(row) == period && row.ContainsKey("N") && Math.Abs(Positive(row, "N") - internalStock) < 0.001) ||
            !maturityRows.Any(row => Month(row) == period && row.ContainsKey("N") && Math.Abs(Positive(row, "N") - (total - internalStock)) < 0.001))
            throw new InvalidDataException("RMD domestic and external debt do not reconcile across annex tables.");

        var maturityYears = Horizontal(book.Rows("xl/worksheets/sheet24.xml"), "ANEXO 3.7", "DPF", "Out/26");
        var cost = Horizontal(book.Rows("xl/worksheets/sheet29.xml"), "ANEXO 4.2", "DPF", "Out/26");
        var issuanceRows = book.Rows("xl/worksheets/sheet30.xml");
        RequireTitle(issuanceRows, "ANEXO 4.3");
        var issueColumn = Advance(ColumnForMonth(issuanceRows, "Out/26"), 2);
        if (!issuanceRows.Any(row => row.TryGetValue(issueColumn, out var value) && value.Trim() == "CME"))
            throw new InvalidDataException("RMD issuance cost column changed.");
        var issueRow = LabelRow(issuanceRows, "DPMFi");
        var issuanceCost = Positive(issueRow, issueColumn);

        var liquidityRows = book.Rows("xl/worksheets/sheet38.xml");
        RequireTitle(liquidityRows, "ANEXO 6.1");
        var liquidity = Latest(liquidityRows, "B");
        if (Month(liquidity) != period) throw new InvalidDataException("RMD liquidity month differs from DPF month.");
        return new DebtProfile(1, period, DateTimeOffset.UtcNow.ToString("O"), ReportUrl, AnnexUrl, sourceHash,
            total, internalStock, total - internalStock, indexers, new DebtMaturities(upTo12, upTo24, upTo36),
            maturityYears, cost, issuanceCost, holders, Positive(liquidity, "B"), Positive(liquidity, "D"));
    }

    private static void RequireTitle(Dictionary<string, string>[] rows, string title)
    {
        if (!rows.Any(row => row.TryGetValue("A", out var value) && value.StartsWith(title, StringComparison.Ordinal)))
            throw new InvalidDataException("RMD annex sheet changed: " + title);
    }

    private static Dictionary<string, string> Latest(Dictionary<string, string>[] rows, string valueColumn) =>
        rows.Where(row => Month(row) is not null && row.ContainsKey(valueColumn))
            .OrderBy(row => Month(row)).LastOrDefault() ?? throw new InvalidDataException("RMD annex has no dated values.");

    private static string? Month(Dictionary<string, string> row)
    {
        if (!row.TryGetValue("A", out var raw) || !double.TryParse(raw, NumberStyles.Float, CultureInfo.InvariantCulture, out var serial) || serial is < 30000 or > 60000) return null;
        return DateTime.FromOADate(serial).ToString("yyyy-MM", CultureInfo.InvariantCulture);
    }

    private static double Horizontal(Dictionary<string, string>[] rows, string title, string label, string month)
    {
        RequireTitle(rows, title);
        return Positive(LabelRow(rows, label), ColumnForMonth(rows, month));
    }

    private static Dictionary<string, string> LabelRow(Dictionary<string, string>[] rows, string label) =>
        rows.SingleOrDefault(row => row.TryGetValue("A", out var value) && value.Trim() == label)
        ?? throw new InvalidDataException("RMD annex row changed: " + label);

    private static string ColumnForMonth(Dictionary<string, string>[] rows, string month) =>
        rows.SelectMany(row => row.Where(cell => cell.Value == month).Select(cell => cell.Key)).SingleOrDefault()
        ?? throw new InvalidDataException("RMD annex month column changed: " + month);

    private static string Advance(string column, int steps)
    {
        var number = column.Aggregate(0, (value, letter) => value * 26 + letter - 'A' + 1) + steps;
        var result = "";
        while (number > 0) { number--; result = (char)('A' + number % 26) + result; number /= 26; }
        return result;
    }

    private static double Positive(Dictionary<string, string> row, string column, bool allowZero = false)
    {
        if (!row.TryGetValue(column, out var raw) || !double.TryParse(raw, NumberStyles.Float, CultureInfo.InvariantCulture, out var value) || !double.IsFinite(value) || value < 0 || (!allowZero && value == 0))
            throw new InvalidDataException("RMD annex value invalid: " + column);
        return value;
    }

    private static void RequireClose(double components, double total, string name)
    {
        if (Math.Abs(components - total) > 0.001) throw new InvalidDataException("RMD annex components do not reconcile: " + name);
    }
}
