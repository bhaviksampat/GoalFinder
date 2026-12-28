using GoalFinder.Domain.Entities;

namespace GoalFinder.Domain.Models;

public class ScoreBreakdown
{
    public decimal SafetyScore { get; set; }
    public decimal LiquidityScore { get; set; }
    public decimal NominalReturn { get; set; }
    public decimal PostTaxReturn { get; set; }
    public decimal ReturnScore { get; set; }
    public decimal GoalFitBonus { get; set; }
    public decimal FinalScore { get; set; }
    public decimal WeightSafety { get; set; }
    public decimal WeightLiquidity { get; set; }
    public decimal WeightReturn { get; set; }
    public decimal WeightGoalFit { get; set; }
    public string Rationale { get; set; } = string.Empty;
    public string TaxRationale { get; set; } = string.Empty;
}

public class InstrumentRecommendation
{
    public int Rank { get; set; }
    public Instrument Instrument { get; set; } = null!;
    public decimal NominalRate { get; set; }
    public decimal PostTaxRate { get; set; }
    public decimal MonthlySipAmount { get; set; }
    public decimal LumpSumAmount { get; set; }
    public decimal LumpSumFutureValue { get; set; }
    public decimal AllocationPercent { get; set; }
    public bool IsSelected { get; set; } = true;
    public ScoreBreakdown ScoreBreakdown { get; set; } = null!;
    public string FitHighlight { get; set; } = string.Empty;
}

public class SurplusProjectionPoint
{
    public int Months { get; set; }
    public decimal Years { get; set; }
    public decimal TotalContributed { get; set; }
    public decimal ProjectedCorpus { get; set; }
    public decimal ProjectedCorpusPostTax { get; set; }
}

public class RecommendationResult
{
    public GoalContext Goal { get; set; } = null!;
    public string InvestmentType { get; set; } = "Sip";
    public decimal TargetAmount { get; set; }
    public bool IsSurplusFirstMode { get; set; }
    public decimal MonthlySurplusInvested { get; set; }
    public List<SurplusProjectionPoint> SurplusProjections { get; set; } = new();
    public string? AdvisoryNote { get; set; }
    public bool IsInflationAdjusted { get; set; }
    public decimal InflationRatePercent { get; set; }
    public decimal TodaysValueTargetAmount { get; set; }
    public decimal InflationImpactAmount { get; set; }
    public int HorizonMonths { get; set; }
    public decimal CurrentSavingsLumpSum { get; set; }
    public decimal DirectLumpSumInvested { get; set; }
    public decimal LumpSumFutureValue { get; set; }
    public decimal NetTargetAmount { get; set; }
    public decimal RequiredMonthlySip { get; set; }
    public decimal ProjectedMaturityCorpus { get; set; }
    public decimal BlendedAnnualReturn { get; set; }
    public decimal BlendedPostTaxReturn { get; set; }
    public decimal TotalEquityPercent { get; set; }
    public decimal TotalDebtPercent { get; set; }
    public List<InstrumentRecommendation> Recommendations { get; set; } = new();
    public List<InstrumentRecommendation> RankedPool { get; set; } = new();
    public string RatesQuarterTag { get; set; } = "Jul–Sep 2026";
    public string RatesLastVerified { get; set; } = "Jul–Sep 2026 Quarter (Next small-savings review: 30 Sept 2026)";

    public string Disclaimer { get; set; } = "Planning/educational tool only, not SEBI-registered financial advice. Ranks and returns shown are illustrative and based on published Jul-Sep 2026 rates, which reset periodically.";
}
