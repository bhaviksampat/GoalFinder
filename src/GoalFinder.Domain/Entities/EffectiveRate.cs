using GoalFinder.Domain.Enums;

namespace GoalFinder.Domain.Entities;

public enum CompoundingFrequency
{
    Monthly,
    Quarterly,
    Annually,
    AtMaturity,
    None
}

public enum RateOrigin
{
    Default,
    Live,
    Manual
}

public class EffectiveRate
{
    public InstrumentId InstrumentId { get; set; }
    public decimal RatePercent { get; set; }
    public DateTime EffectiveFrom { get; set; }
    public DateTime? EffectiveTo { get; set; }
    public CompoundingFrequency Compounding { get; set; } = CompoundingFrequency.Annually;
    public string Source { get; set; } = string.Empty;
    public string QuarterTag { get; set; } = "Jul–Sep 2026";
    public RateOrigin Origin { get; set; } = RateOrigin.Default;
    public DateTime? LastSyncedAt { get; set; }
    public string? OriginNote { get; set; }
}

public enum TaxTreatmentType
{
    EEE,                    // PPF, SSY, EPF (under 2.5L own contrib)
    SlabRate,               // FD, RD, NSC, SCSS, POMIS, Debt Funds (post-April 2023)
    EquityCapitalGains,     // STCG 20%, LTCG 12.5% above ₹1.25L exemption
    GoldCapitalGains,       // LTCG 12.5% (>12 mo ETF, >24 mo MF), STCG at slab
    AlternateHybrid         // REIT distribution at slab + LTCG/STCG on unit sale
}

public class TaxRule
{
    public InstrumentId InstrumentId { get; set; }
    public TaxTreatmentType TreatmentType { get; set; }
    public decimal LtcgRatePercent { get; set; } = 12.5m;
    public decimal StcgRatePercent { get; set; } = 20.0m;
    public decimal LtcgExemptionLimit { get; set; } = 125000m;
    public int LtcgHoldingMonthsThreshold { get; set; } = 12;
    public bool HasTds { get; set; }
    public decimal TdsThreshold { get; set; }
    public string Notes { get; set; } = string.Empty;
}
