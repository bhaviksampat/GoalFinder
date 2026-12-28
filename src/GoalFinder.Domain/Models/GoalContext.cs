using GoalFinder.Domain.Entities;
using GoalFinder.Domain.Enums;

namespace GoalFinder.Domain.Models;

public class GoalContext
{
    public GoalType GoalType { get; set; } = GoalType.GeneralWealth;
    public decimal TargetAmount { get; set; }
    public bool AdjustForInflation { get; set; } = false;
    public decimal InflationRatePercent { get; set; } = 6.0m;
    public int HorizonMonths { get; set; } = 60;
    public DateTime? TargetDate { get; set; }
    public RiskMode RiskMode { get; set; } = RiskMode.Safe;
    public TaxRegime TaxRegime { get; set; } = TaxRegime.New;
    public decimal UserTaxSlabPercent { get; set; } = 15m; // e.g., 0, 5, 10, 15, 20, 25, 30
    public decimal? DesiredEquityPercent { get; set; } // e.g. 0 to 80% custom equity target
    public decimal CurrentSavings { get; set; } = 0m;
    public string InvestmentType { get; set; } = "Sip"; // "Sip", "LumpSum", "Both"
    public decimal LumpSumAmount { get; set; } = 0m;
    public bool HasDaughterUnder10 { get; set; }
    public int? ChildCurrentAge { get; set; }
    public bool IsSeniorCitizen { get; set; }
    public bool IsSalaried { get; set; } = true;
    public bool HasNoSpecificGoal { get; set; } = false;
    public bool HasEmergencyReserve { get; set; } = true;
    public decimal MonthlySurplusAmount { get; set; } = 0m;
    public List<InstrumentId>? SelectedInstrumentIds { get; set; }
    public IReadOnlyList<EffectiveRate>? CustomRates { get; set; }
}


public class GoalPreset
{
    public GoalType Type { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public int DefaultHorizonMonths { get; set; }
    public int MinHorizonMonths { get; set; }
    public int MaxHorizonMonths { get; set; }
    public string LiquidityNeed { get; set; } = "Medium";
    public string Notes { get; set; } = string.Empty;
    public bool AllowsGrowth { get; set; } = true;
}
