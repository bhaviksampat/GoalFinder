using GoalFinder.Domain.Enums;
using GoalFinder.Domain.Models;

namespace GoalFinder.Application.DTOs;

public class RecommendationRequestDto
{
    public GoalType GoalType { get; set; } = GoalType.GeneralWealth;
    public decimal TargetAmount { get; set; } = 2500000m;
    public int HorizonMonths { get; set; } = 144;
    public DateTime? TargetDate { get; set; }
    public RiskMode RiskMode { get; set; } = RiskMode.Safe;
    public TaxRegime TaxRegime { get; set; } = TaxRegime.New;
    public decimal UserTaxSlabPercent { get; set; } = 15m;
    public decimal? DesiredEquityPercent { get; set; }
    public decimal CurrentSavings { get; set; } = 0m;
    public bool HasDaughterUnder10 { get; set; }
    public int? ChildCurrentAge { get; set; }
    public bool IsSeniorCitizen { get; set; }
    public bool IsSalaried { get; set; } = true;
}

public class UpdateRateRequestDto
{
    public InstrumentId InstrumentId { get; set; }
    public decimal NewRatePercent { get; set; }
}

public class RateItemDto
{
    public InstrumentId InstrumentId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public decimal RatePercent { get; set; }
    public string Compounding { get; set; } = string.Empty;
    public string Source { get; set; } = string.Empty;
    public string QuarterTag { get; set; } = string.Empty;
    public int LockInMonths { get; set; }
    public bool Is80CEligible { get; set; }
    public string RiskTier { get; set; } = string.Empty;
    public string TaxTreatment { get; set; } = string.Empty;
}
