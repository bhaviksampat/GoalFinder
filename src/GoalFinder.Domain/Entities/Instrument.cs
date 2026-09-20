using GoalFinder.Domain.Enums;

namespace GoalFinder.Domain.Entities;

public class Instrument
{
    public InstrumentId Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public InstrumentCategory Category { get; set; }
    public RiskTier RiskTier { get; set; }
    public int LockInMonths { get; set; }
    public int? PartialWithdrawalMonths { get; set; }
    public bool IsSection80CEligible { get; set; }
    public decimal? MaxMonthlyInvestment { get; set; }
    public decimal MinMonthlyInvestment { get; set; } = 500m;
    public string Description { get; set; } = string.Empty;
    public string TaxNotes { get; set; } = string.Empty;
    public string LiquidityNotes { get; set; } = string.Empty;
    
    // Eligibility criteria
    public bool RequiresDaughterUnder10 { get; set; }
    public bool RequiresSeniorCitizen { get; set; }
    public bool RequiresSalaried { get; set; }
    public bool IsDiscontinued { get; set; }

    public Instrument() { }

    public Instrument(
        InstrumentId id,
        string name,
        InstrumentCategory category,
        RiskTier riskTier,
        int lockInMonths,
        bool isSection80CEligible,
        decimal? maxMonthlyInvestment = null,
        decimal minMonthlyInvestment = 500m,
        string description = "",
        string taxNotes = "",
        string liquidityNotes = "",
        int? partialWithdrawalMonths = null,
        bool requiresDaughterUnder10 = false,
        bool requiresSeniorCitizen = false,
        bool requiresSalaried = false,
        bool isDiscontinued = false)
    {
        Id = id;
        Name = name;
        Category = category;
        RiskTier = riskTier;
        LockInMonths = lockInMonths;
        IsSection80CEligible = isSection80CEligible;
        MaxMonthlyInvestment = maxMonthlyInvestment;
        MinMonthlyInvestment = minMonthlyInvestment;
        Description = description;
        TaxNotes = taxNotes;
        LiquidityNotes = liquidityNotes;
        PartialWithdrawalMonths = partialWithdrawalMonths;
        RequiresDaughterUnder10 = requiresDaughterUnder10;
        RequiresSeniorCitizen = requiresSeniorCitizen;
        RequiresSalaried = requiresSalaried;
        IsDiscontinued = isDiscontinued;
    }
}
