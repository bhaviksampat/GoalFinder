using GoalFinder.Domain.Enums;

namespace GoalFinder.Application.DTOs;

public class CreateInvestmentDto
{
    public string UserName { get; set; } = string.Empty;
    public InstrumentId InstrumentType { get; set; }
    public string Platform { get; set; } = string.Empty;
    public decimal InvestedAmount { get; set; }
    public decimal? MonthlySipAmount { get; set; }
    public decimal? QuantityInGrams { get; set; }
    public decimal? CurrentPricePerGram { get; set; }
    public DateTime StartDate { get; set; } = DateTime.UtcNow.Date;
    public DateTime? MaturityDate { get; set; }
    public GoalType GoalTag { get; set; } = GoalType.GeneralWealth;
    public string Notes { get; set; } = string.Empty;
    public InvestmentStatus Status { get; set; } = InvestmentStatus.Active;
}

public class UpdateInvestmentDto
{
    public string UserName { get; set; } = string.Empty;
    public InstrumentId InstrumentType { get; set; }
    public string Platform { get; set; } = string.Empty;
    public decimal InvestedAmount { get; set; }
    public decimal? MonthlySipAmount { get; set; }
    public decimal? QuantityInGrams { get; set; }
    public decimal? CurrentPricePerGram { get; set; }
    public DateTime StartDate { get; set; }
    public DateTime? MaturityDate { get; set; }
    public GoalType GoalTag { get; set; } = GoalType.GeneralWealth;
    public string Notes { get; set; } = string.Empty;
    public InvestmentStatus Status { get; set; } = InvestmentStatus.Active;
}

public class InvestmentResponseDto
{
    public Guid Id { get; set; }
    public string UserName { get; set; } = string.Empty;
    public InstrumentId InstrumentType { get; set; }
    public string InstrumentName { get; set; } = string.Empty;
    public InstrumentCategory Category { get; set; }
    public string CategoryName { get; set; } = string.Empty;
    public string Platform { get; set; } = string.Empty;
    public decimal InvestedAmount { get; set; }
    public decimal? MonthlySipAmount { get; set; }
    public decimal? QuantityInGrams { get; set; }
    public decimal? CurrentPricePerGram { get; set; }
    public DateTime StartDate { get; set; }
    public DateTime? MaturityDate { get; set; }
    public GoalType GoalTag { get; set; }
    public string GoalName { get; set; } = string.Empty;
    public string Notes { get; set; } = string.Empty;
    public InvestmentStatus Status { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }

    // Decision-support and computed indicators
    public int? DaysUntilMaturity { get; set; }
    public string MaturityUrgency { get; set; } = "NoMaturityDate"; // "UrgentUnder1Year", "MediumTerm", "LongTerm", "Matured", "NoMaturityDate"
    public decimal EstimatedCurrentValue { get; set; }
    public decimal EstimatedGainLoss { get; set; }
    public decimal EstimatedRatePercent { get; set; }
}

public class InvestmentGoalSliceDto
{
    public GoalType GoalTag { get; set; }
    public string GoalName { get; set; } = string.Empty;
    public decimal TotalInvested { get; set; }
    public decimal Percentage { get; set; }
    public int Count { get; set; }
}

public class InvestmentCategorySliceDto
{
    public InstrumentCategory Category { get; set; }
    public string CategoryName { get; set; } = string.Empty;
    public decimal TotalInvested { get; set; }
    public decimal Percentage { get; set; }
    public int Count { get; set; }
}

public class InvestmentUserSliceDto
{
    public string UserName { get; set; } = string.Empty;
    public decimal TotalInvested { get; set; }
    public decimal TotalEstimatedValue { get; set; }
    public int InvestmentCount { get; set; }
    public string TopGoalName { get; set; } = string.Empty;
}

public class InvestmentMaturityTimelineItemDto
{
    public Guid Id { get; set; }
    public string UserName { get; set; } = string.Empty;
    public string InstrumentName { get; set; } = string.Empty;
    public string Platform { get; set; } = string.Empty;
    public string GoalName { get; set; } = string.Empty;
    public decimal InvestedAmount { get; set; }
    public decimal? QuantityInGrams { get; set; }
    public decimal? CurrentPricePerGram { get; set; }
    public DateTime StartDate { get; set; }
    public DateTime? MaturityDate { get; set; }
    public int? DaysRemaining { get; set; }
    public string Urgency { get; set; } = "NoMaturityDate"; // "UrgentUnder1Year", "MediumTerm", "LongTerm", "Matured"
    public string Notes { get; set; } = string.Empty;
}

public class InvestmentDashboardDto
{
    public decimal TotalInvested { get; set; }
    public decimal TotalEstimatedValue { get; set; }
    public decimal TotalMonthlySip { get; set; }
    public int TotalActiveInvestments { get; set; }
    public int MaturingWithin1YearCount { get; set; }
    public int UniqueUsersCount { get; set; }
    public List<InvestmentGoalSliceDto> ByGoal { get; set; } = new();
    public List<InvestmentCategorySliceDto> ByCategory { get; set; } = new();
    public List<InvestmentUserSliceDto> ByUser { get; set; } = new();
    public List<InvestmentMaturityTimelineItemDto> MaturityTimeline { get; set; } = new();
}

public class FeatureFlagsDto
{
    public bool EnablePortfolioTracker { get; set; } = true;
}

public class BreakAdvisorRequestDto
{
    public decimal AmountNeeded { get; set; } = 100000m;
    public string? UserName { get; set; }
    public List<CreateInvestmentDto>? Holdings { get; set; }
}

public class BreakAdvisorItemDto
{
    public InvestmentResponseDto Investment { get; set; } = null!;
    public int Rank { get; set; }
    public int BreakScore { get; set; }
    public string Tier { get; set; } = "SecondaryOption"; // "BreakFirst", "SecondaryOption", "BreakWithCaution", "LockedOrProtected"
    public bool IsStatutorilyLocked { get; set; }
    public bool ProtectedByUserNote { get; set; }
    public decimal SuggestedWithdrawalAmount { get; set; }
    public string PenaltyAndTaxImpact { get; set; } = string.Empty;
    public List<string> Reasons { get; set; } = new();
}

public class BreakAdvisorResponseDto
{
    public decimal AmountNeeded { get; set; }
    public decimal TotalSafelyAvailable { get; set; }
    public decimal ShortfallAmount { get; set; }
    public string SuggestedPlanSummary { get; set; } = string.Empty;
    public List<BreakAdvisorItemDto> RankedHoldings { get; set; } = new();
}
