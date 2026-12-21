using System.Globalization;
using System.IO.Compression;

namespace Observatory;

public sealed record EducationPoint(int Year, double Mathematics, double Portuguese, double? Ideb);
public sealed record EducationCompletion(int Year, double Percent);
public sealed record EducationStage(string Id, EducationPoint[] Points);
public sealed record EducationOutcomes(int SchemaVersion, string GeneratedAt, string InepUrl, string InepSha256,
    string UnescoUrl, string UnescoSha256, EducationStage[] Stages, EducationCompletion[] UpperSecondaryCompletion);

public static class EducationOutcomesReader
{
    public const string InepUrl = "https://download.inep.gov.br/ideb/resultados/divulgacao_brasil_ideb_2025.zip";
    public const string UnescoUrl = "https://download.uis.unesco.org/SDG4/SDG4-Profile-Brazil.pdf";
    private const string PinnedUnescoSha256 = "3484dedd4ec4983e9f7042018ca8443eaafc23df39921c54c6aaa47f6461aa15";
    private static readonly int[] Years = [2005, 2007, 2009, 2011, 2013, 2015, 2017, 2019, 2021, 2023, 2025];
    // Transcribed from UNESCO UIS Brazil SDG 4 profile, indicator 4.1.2, both sexes, upper secondary, 2013–2023.
    private static readonly double[] Completion = [60.1, 61.1, 63.3, 64.0, 64.2, 66.3, 69.3, 73.0, 73.4, 73.5, 73.7];

    /// <summary>Read national Saeb outcomes from the pinned Ideb workbook and attach the pinned UIS completion series.</summary>
    public static EducationOutcomes Read(byte[] archiveBytes, string inepHash, string unescoHash)
    {
        if (unescoHash != PinnedUnescoSha256) throw new InvalidDataException("UNESCO profile edition changed; verify the completion transcription.");
        using var archive = new ZipArchive(new MemoryStream(archiveBytes), ZipArchiveMode.Read);
        var files = archive.Entries.Where(entry => entry.FullName.EndsWith(".xlsx", StringComparison.OrdinalIgnoreCase)).ToArray();
        if (files.Length != 1 || files[0].Length is < 1 or > 4_000_000) throw new InvalidDataException("Unexpected Ideb archive.");
        using var bytes = new MemoryStream();
        using (var source = files[0].Open()) source.CopyTo(bytes);
        using var book = new Workbook(bytes.ToArray());
        string[] ids = ["early-primary", "late-primary", "upper-secondary"];
        var stages = ids.Select((id, index) => ReadStage(book.Rows($"xl/worksheets/sheet{index + 1}.xml"), id)).ToArray();
        return new EducationOutcomes(1, DateTimeOffset.UtcNow.ToString("O"), InepUrl, inepHash,
            UnescoUrl, unescoHash, stages, Enumerable.Range(0, Completion.Length)
                .Select(index => new EducationCompletion(2013 + index, Completion[index])).ToArray());
    }

    private static EducationStage ReadStage(Dictionary<string, string>[] rows, string id)
    {
        var header = rows.Single(row => row.Values.Contains("VL_NOTA_MATEMATICA_2025"));
        var brazil = rows.Single(row => row.GetValueOrDefault("A") == "Brasil" && row.GetValueOrDefault("B") == "Total");
        var columns = header.ToDictionary(cell => cell.Value, cell => cell.Key);
        double? Value(string field, int year, bool optional = false)
        {
            if (!columns.TryGetValue($"{field}_{year}", out var column))
            {
                if (optional) return null;
                throw new InvalidDataException($"Ideb {id} lacks {field}_{year}.");
            }
            if (optional && string.IsNullOrWhiteSpace(brazil.GetValueOrDefault(column))) return null;
            if (!double.TryParse(brazil.GetValueOrDefault(column), NumberStyles.Float, CultureInfo.InvariantCulture, out var value) || !double.IsFinite(value))
                throw new InvalidDataException($"Ideb {id} has invalid {field}_{year}.");
            return value;
        }
        var points = Years.Select(year => new EducationPoint(year, Value("VL_NOTA_MATEMATICA", year)!.Value,
            Value("VL_NOTA_PORTUGUES", year)!.Value, Value("VL_OBSERVADO", year, true))).ToArray();
        if (points.Any(point => point.Mathematics is < 100 or > 500 || point.Portuguese is < 100 or > 500 || point.Ideb is < 0 or > 10))
            throw new InvalidDataException($"Ideb {id} contains implausible outcomes.");
        return new EducationStage(id, points);
    }
}
