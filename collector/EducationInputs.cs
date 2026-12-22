using System.Globalization;
using System.IO.Compression;

namespace Observatory;

public sealed record EducationSpendingPoint(int Year, double Basic, double EarlyPrimary, double LatePrimary, double UpperSecondary);
public sealed record EducationInputs(int SchemaVersion, string GeneratedAt, string DropoutUrl, string DropoutSha256,
    string SpendingUrl, string SpendingSha256, int DropoutYear, double EarlyPrimaryDropout,
    double LatePrimaryDropout, double UpperSecondaryDropout, EducationSpendingPoint[] Spending);

public static class EducationInputsReader
{
    public const string DropoutUrl = "https://download.inep.gov.br/informacoes_estatisticas/indicadores_educacionais/2025/tx_rend_brasil_regioes_ufs_2025.zip";
    public const string SpendingUrl = "https://download.inep.gov.br/informacoes_estatisticas/investimentos_publicos_em_educacao/indicadores_financeiros_educacionais/Investimento_estudante_valor_real.zip";

    /// <summary>Read national dropout rates and real spending per public student from two pinned Inep archives.</summary>
    public static EducationInputs Read(byte[] dropoutArchive, string dropoutHash, byte[] spendingArchive, string spendingHash)
    {
        using var dropoutBook = Book(dropoutArchive);
        var rates = dropoutBook.Rows("xl/worksheets/sheet1.xml");
        if (!rates.Any(row => row.GetValueOrDefault("AO") == "3_CAT_FUN" && row.GetValueOrDefault("BA") == "3_CAT_MED"))
            throw new InvalidDataException("Inep dropout columns changed.");
        var brazil = rates.Single(row => row.GetValueOrDefault("A") == "2025" && row.GetValueOrDefault("B") == "Brasil" &&
            row.GetValueOrDefault("C") == "Total" && row.GetValueOrDefault("D") == "Total");
        using var spendingBook = Book(spendingArchive);
        var rows = spendingBook.Rows("xl/worksheets/sheet1.xml");
        if (!rows.Any(row => row.GetValueOrDefault("A")?.Contains("Valores Atualizados para 2021", StringComparison.Ordinal) == true) ||
            !rows.Any(row => row.GetValueOrDefault("C") == "Educação Básica" && row.GetValueOrDefault("G") == "Ensino Médio"))
            throw new InvalidDataException("Inep spending base or columns changed.");
        var points = rows.Where(row => int.TryParse(row.GetValueOrDefault("A"), out var year) && year is >= 2000 and <= 2021)
            .Select(row => new EducationSpendingPoint(int.Parse(row["A"], CultureInfo.InvariantCulture),
                Value(row, "C", 1_000_000), Value(row, "E", 1_000_000), Value(row, "F", 1_000_000), Value(row, "G", 1_000_000)))
            .OrderBy(point => point.Year).ToArray();
        if (points.Length != 22 || points.Select(point => point.Year).Distinct().Count() != 22)
            throw new InvalidDataException("Inep student spending years are incomplete.");
        return new EducationInputs(1, DateTimeOffset.UtcNow.ToString("O"), DropoutUrl, dropoutHash, SpendingUrl, spendingHash,
            2025, Value(brazil, "AP", 100), Value(brazil, "AQ", 100), Value(brazil, "BA", 100), points);
    }

    private static Workbook Book(byte[] archiveBytes)
    {
        using var archive = new ZipArchive(new MemoryStream(archiveBytes), ZipArchiveMode.Read);
        var entry = archive.Entries.Single(file => file.FullName.EndsWith(".xlsx", StringComparison.OrdinalIgnoreCase));
        if (entry.Length is < 1 or > 8_000_000) throw new InvalidDataException("Inep workbook is absent or oversized.");
        using var stream = new MemoryStream();
        using (var source = entry.Open()) source.CopyTo(stream);
        return new Workbook(stream.ToArray());
    }

    private static double Value(Dictionary<string, string> row, string column, double maximum)
    {
        if (!double.TryParse(row.GetValueOrDefault(column), NumberStyles.Float, CultureInfo.InvariantCulture, out var value) ||
            !double.IsFinite(value) || value < 0 || value > maximum) throw new InvalidDataException("Inep value invalid: " + column);
        return value;
    }
}
