using System.Text.Json.Serialization;
using GoalFinder.Application.Common;
using GoalFinder.Domain.Entities;
using GoalFinder.Domain.Enums;
using GoalFinder.Domain.Models;

namespace GoalFinder.Application.DTOs;

public class RecommendationRequestDto
{
    public GoalType GoalType { get; set; } = GoalType.GeneralWealth;
    public decimal TargetAmount { get; set; } = 2500000m;
    public int HorizonMonths { get; set; } = 144;

    [JsonConverter(typeof(FlexibleNullableDateTimeConverter))]
    public DateTime? TargetDate { get; set; }
    public RiskMode RiskMode { get; set; } = RiskMode.Safe;
    public TaxRegime TaxRegime { get; set; } = TaxRegime.New;
    public decimal UserTaxSlabPercent { get; set; } = 15m;
    public decimal? DesiredEquityPercent { get; set; }
    public decimal CurrentSavings { get; set; } = 0m;
    public string InvestmentType { get; set; } = "Sip"; // "Sip", "LumpSum", "Both"
    public decimal LumpSumAmount { get; set; } = 0m;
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

public class SaveRatesConfigurationRequestDto
{
    public string QuarterTag { get; set; } = "Jul–Sep 2026";
    public string FreshnessInfo { get; set; } = string.Empty;
    public List<RateItemUpdateDto> Rates { get; set; } = new();
}

public class RateItemUpdateDto
{
    public InstrumentId InstrumentId { get; set; }
    public decimal RatePercent { get; set; }
    public CompoundingFrequency Compounding { get; set; } = CompoundingFrequency.Annually;
    public string Source { get; set; } = string.Empty;
}

public class ScenarioRequestDto
{
    public GoalType GoalType { get; set; } = GoalType.GeneralWealth;
    public decimal TargetAmount { get; set; } = 2500000m;
    public TaxRegime TaxRegime { get; set; } = TaxRegime.New;
    public decimal UserTaxSlabPercent { get; set; } = 15m;
    public decimal CurrentSavings { get; set; } = 0m;
    public bool HasDaughterUnder10 { get; set; }
    public int? ChildCurrentAge { get; set; }
    public bool IsSeniorCitizen { get; set; }
    public bool IsSalaried { get; set; } = true;
}

public class ScenarioResultDto
{
    public string ScenarioKey { get; set; } = string.Empty; // "conservative", "recommended", "relaxed"
    public string Label { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public int HorizonMonths { get; set; }
    public RiskMode RiskMode { get; set; }
    public decimal RequiredMonthlySip { get; set; }
    public decimal BlendedAnnualReturn { get; set; }
    public decimal BlendedPostTaxReturn { get; set; }
    public decimal TotalEquityPercent { get; set; }
    public decimal TotalDebtPercent { get; set; }
    public List<string> TopInstruments { get; set; } = new();
}

public class ScenarioComparisonResponseDto
{
    public List<ScenarioResultDto> Scenarios { get; set; } = new();
    public string InferredGoalGuidance { get; set; } = string.Empty;
    public decimal TargetAmount { get; set; }
    public GoalType GoalType { get; set; }
}

