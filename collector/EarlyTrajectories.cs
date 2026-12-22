using System.Globalization;

namespace Observatory;

public sealed record EarlyPoint(int Year, double Value);
public sealed record EarlyCountry(string Id, EarlyPoint[] Points);
public sealed record EarlyTrajectories(int SchemaVersion, string SourceUrl, string SourceSha256, string GeneratedAt, EarlyCountry[] Countries);

public static class EarlyTrajectoriesReader
{
    public const string SourceUrl = "https://doi.org/10.34894/INZBF2";
    private static readonly string[] Ids = ["BRA", "FIN", "GRC", "KOR", "POL", "EST"];

    /// <summary>Read annual pre-1990 GDP per capita estimates from the Maddison Project 2023 full-data sheet.</summary>
    public static EarlyTrajectories Read(byte[] source, string sha256)
    {
        using var book = new Workbook(source);
        var rows = book.FindRows("xl/worksheets/sheet5.xml", row =>
            row.TryGetValue("A", out var id) && (id == "countrycode" || Ids.Contains(id, StringComparer.Ordinal))).ToArray();
        if (!rows.Any(row => row.GetValueOrDefault("A") == "countrycode" && row.GetValueOrDefault("D") == "year" && row.GetValueOrDefault("E") == "gdppc"))
            throw new InvalidDataException("Maddison full-data columns changed.");
        var countries = Ids.Select(id => new EarlyCountry(id, rows.Where(row => row.GetValueOrDefault("A") == id)
            .Select(row => (Year: int.Parse(row["D"], CultureInfo.InvariantCulture), Raw: row.GetValueOrDefault("E")))
            .Where(row => row.Year is >= 1900 and <= 1989 && !string.IsNullOrWhiteSpace(row.Raw))
            .Select(row => new EarlyPoint(row.Year, double.Parse(row.Raw!, CultureInfo.InvariantCulture)))
            .OrderBy(point => point.Year).ToArray())).ToArray();
        if (countries.Any(country => country.Points.Length < 10 || country.Points.Any(point => !double.IsFinite(point.Value) || point.Value <= 0) ||
            country.Points.Select(point => point.Year).Distinct().Count() != country.Points.Length) ||
            countries.Single(country => country.Id == "BRA").Points.Length < 85)
            throw new InvalidDataException("Maddison early trajectories are incomplete.");
        return new EarlyTrajectories(1, SourceUrl, sha256, DateTimeOffset.UtcNow.ToString("O"), countries);
    }
}
