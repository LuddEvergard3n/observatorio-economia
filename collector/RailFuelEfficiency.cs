namespace Observatory;

public sealed record RailFuelInput(int Year, string Operator, double Tku, double? LitersPerThousandTku);
public sealed record RailFuelPoint(int Year, double LitersPerThousandTku);

/// <summary>Compute the national cargo-fuel intensity only for years with all active operators covered.</summary>
public static class RailFuelEfficiency
{
    /// <summary>Return a TKU-weighted annual average; omit a year when an active operator has missing or implausible intensity.</summary>
    /// <param name="inputs">Annual freight production and fuel intensity for each active operator.</param>
    /// <returns>Valid annual national fuel intensities sorted by year.</returns>
    public static RailFuelPoint[] Aggregate(IEnumerable<RailFuelInput> inputs)
    {
        return inputs.GroupBy(input => input.Year).OrderBy(group => group.Key).Select(group =>
        {
            var rows = group.ToArray();
            if (rows.Select(row => row.Operator).Distinct().Count() != rows.Length ||
                rows.Any(row => row.Tku <= 0 || !double.IsFinite(row.Tku) || row.LitersPerThousandTku is not > 0 or > 100 || !double.IsFinite(row.LitersPerThousandTku.Value)))
                return null;
            var totalTku = rows.Sum(row => row.Tku);
            return new RailFuelPoint(group.Key, rows.Sum(row => row.Tku * row.LitersPerThousandTku!.Value) / totalTku);
        }).Where(point => point is not null).Cast<RailFuelPoint>().ToArray();
    }
}
