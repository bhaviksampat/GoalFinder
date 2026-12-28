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
    public bool AdjustForInflation { get; set; } = false;
    public decimal InflationRatePercent { get; set; } = 6.0m;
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
    public bool HasNoSpecificGoal { get; set; } = false;
    public bool HasEmergencyReserve { get; set; } = true;
    public decimal MonthlySurplusAmount { get; set; } = 0m;
    public List<InstrumentId>? SelectedInstrumentIds { get; set; }
    public List<RateItemUpdateDto>? CustomRates { get; set; }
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
    public string Origin { get; set; } = "Default"; // "Live", "Default", "Manual"
    public DateTime? LastSyncedAt { get; set; }
    public string? OriginNote { get; set; }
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
    public RateOrigin? Origin { get; set; }
    public DateTime? LastSyncedAt { get; set; }
    public string? OriginNote { get; set; }
}

public class SyncLiveRatesResponseDto
{
    public int LiveCount { get; set; }
    public int DefaultFallbackCount { get; set; }
    public int FailedLiveCount { get; set; }
    public DateTime SyncedAt { get; set; }
    public string QuarterTag { get; set; } = string.Empty;
    public string FreshnessInfo { get; set; } = string.Empty;
    public List<RateItemDto> Rates { get; set; } = new();
}

public class LiveGoldPriceDto
{
    public bool IsLive { get; set; }
    public string Origin { get; set; } = "Default";
    public decimal Price24KPerGram { get; set; }
    public decimal Price22KPerGram { get; set; }
    public decimal Price18KPerGram { get; set; }
    public decimal? SpotUsdPerOunce { get; set; }
    public decimal? UsdToInrRate { get; set; }
    public string Source { get; set; } = string.Empty;
    public string OriginNote { get; set; } = string.Empty;
    public DateTime? FetchedAt { get; set; }
}

public class ScenarioRequestDto
{
    public GoalType GoalType { get; set; } = GoalType.GeneralWealth;
    public decimal TargetAmount { get; set; } = 2500000m;
    public bool AdjustForInflation { get; set; } = false;
    public decimal InflationRatePercent { get; set; } = 6.0m;
    public TaxRegime TaxRegime { get; set; } = TaxRegime.New;
    public decimal UserTaxSlabPercent { get; set; } = 15m;
    public decimal CurrentSavings { get; set; } = 0m;
    public bool HasDaughterUnder10 { get; set; }
    public int? ChildCurrentAge { get; set; }
    public bool IsSeniorCitizen { get; set; }
    public bool IsSalaried { get; set; } = true;
    public bool HasNoSpecificGoal { get; set; } = false;
    public bool HasEmergencyReserve { get; set; } = true;
    public decimal MonthlySurplusAmount { get; set; } = 0m;
    public List<InstrumentId>? SelectedInstrumentIds { get; set; }
    public List<RateItemUpdateDto>? CustomRates { get; set; }
}

public class ScenarioResultDto
{
    public string ScenarioKey { get; set; } = string.Empty; // "conservative", "recommended", "relaxed"
    public string Label { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public int HorizonMonths { get; set; }
    public RiskMode RiskMode { get; set; }
    public decimal RequiredMonthlySip { get; set; }
    public decimal TodaysValueTargetAmount { get; set; }
    public decimal EffectiveFutureTargetAmount { get; set; }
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

