using System.Globalization;

namespace Observatory;

public sealed record PortScore(string Name, string Locode, double?[] Scores, int? Rank2025, int? Calls2025);
public sealed record PortEfficiencySnapshot(int SchemaVersion, string SourceUrl, string SourceSha256, int[] Years, PortScore[] Ports);

/// <summary>Extract the Brazilian port series from the World Bank CPPI 2025 annex without creating a national score.</summary>
public static class PortEfficiencyReader
{
    public const string AnnexUrl = "https://openknowledge.worldbank.org/server/api/core/bitstreams/9cf20807-7dcd-4de7-9de2-fdb2d0589a73/content";

    /// <summary>Validate the annex layout and return scores for each Brazilian UN/LOCODE.</summary>
    public static PortEfficiencySnapshot Read(byte[] bytes, string sha256)
    {
        using var workbook = new Workbook(bytes);
        var rows = workbook.Rows("xl/worksheets/sheet1.xml");
        if (rows.Length == 0 || rows[0].GetValueOrDefault("A") != "Port" || rows[0].GetValueOrDefault("B") != "UN/LOCODE" ||
            rows[0].GetValueOrDefault("C") != "Territory" || rows[0].GetValueOrDefault("O") != "CPPI 2025" ||
            rows[0].GetValueOrDefault("P") != "Rank 2025" || rows[0].GetValueOrDefault("T") != "Number of calls in sample")
            throw new InvalidDataException("Unexpected CPPI annex layout.");
        static double? Score(Dictionary<string, string> row, string column) =>
            double.TryParse(row.GetValueOrDefault(column), NumberStyles.Float, CultureInfo.InvariantCulture, out var value) && double.IsFinite(value) ? value : null;
        static int? Integer(Dictionary<string, string> row, string column) =>
            int.TryParse(row.GetValueOrDefault(column), NumberStyles.Integer, CultureInfo.InvariantCulture, out var value) ? value : null;
        var ports = rows.Skip(1).Where(row => row.GetValueOrDefault("C") == "Brazil").Select(row => new PortScore(
            row.GetValueOrDefault("A") ?? "", row.GetValueOrDefault("B") ?? "",
            [Score(row, "J"), Score(row, "K"), Score(row, "L"), Score(row, "M"), Score(row, "N"), Score(row, "O")],
            Integer(row, "P"), Integer(row, "T"))).OrderBy(port => port.Name, StringComparer.Ordinal).ToArray();
        if (ports.Length != 15 || ports.Select(port => port.Locode).Distinct().Count() != 15 ||
            ports.Any(port => !port.Locode.StartsWith("BR", StringComparison.Ordinal) || port.Name.Length == 0 || port.Scores.Length != 6) ||
            ports.Count(port => port.Scores[5].HasValue) != 14 || ports.Single(port => port.Locode == "BRVIX").Scores[5].HasValue)
            throw new InvalidDataException("Unexpected Brazilian CPPI coverage.");
        return new PortEfficiencySnapshot(1, AnnexUrl, sha256, [2020, 2021, 2022, 2023, 2024, 2025], ports);
    }
}
