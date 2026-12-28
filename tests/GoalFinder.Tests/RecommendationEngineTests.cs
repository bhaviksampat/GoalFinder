using GoalFinder.Domain.Entities;
using GoalFinder.Domain.Enums;
using GoalFinder.Domain.Models;
using GoalFinder.Domain.Services;
using GoalFinder.Infrastructure.Data;
using Xunit;

namespace GoalFinder.Tests;

public class RecommendationEngineTests
{
    private readonly RecommendationEngine _engine;
    private readonly Dictionary<InstrumentId, EffectiveRate> _rates;
    private readonly Dictionary<InstrumentId, TaxRule> _taxRules;

    public RecommendationEngineTests()
    {
        var taxCalc = new TaxCalculator();
        var sipCalc = new SipCalculator();
        _engine = new RecommendationEngine(taxCalc, sipCalc);

        _rates = new Dictionary<InstrumentId, EffectiveRate>
        {
            [InstrumentId.PPF] = new() { InstrumentId = InstrumentId.PPF, RatePercent = 7.1m },
            [InstrumentId.EPF_VPF] = new() { InstrumentId = InstrumentId.EPF_VPF, RatePercent = 8.25m },
            [InstrumentId.SukanyaSamriddhi] = new() { InstrumentId = InstrumentId.SukanyaSamriddhi, RatePercent = 8.2m },
            [InstrumentId.NSC_5Yr] = new() { InstrumentId = InstrumentId.NSC_5Yr, RatePercent = 7.7m },
            [InstrumentId.SCSS] = new() { InstrumentId = InstrumentId.SCSS, RatePercent = 8.2m },
            [InstrumentId.PostOfficeTD_5Yr] = new() { InstrumentId = InstrumentId.PostOfficeTD_5Yr, RatePercent = 7.5m },
            [InstrumentId.PostOfficeMIS] = new() { InstrumentId = InstrumentId.PostOfficeMIS, RatePercent = 7.4m },
            [InstrumentId.KVP] = new() { InstrumentId = InstrumentId.KVP, RatePercent = 7.5m },
            [InstrumentId.SavingsAccount] = new() { InstrumentId = InstrumentId.SavingsAccount, RatePercent = 3.5m },
            [InstrumentId.BankFD] = new() { InstrumentId = InstrumentId.BankFD, RatePercent = 7.0m },
            [InstrumentId.TaxSaverFD_5Yr] = new() { InstrumentId = InstrumentId.TaxSaverFD_5Yr, RatePercent = 6.8m },
            [InstrumentId.RecurringDeposit] = new() { InstrumentId = InstrumentId.RecurringDeposit, RatePercent = 6.8m },
            [InstrumentId.DebtMutualFund_Short] = new() { InstrumentId = InstrumentId.DebtMutualFund_Short, RatePercent = 7.2m },
            [InstrumentId.IndexFund_Nifty500] = new() { InstrumentId = InstrumentId.IndexFund_Nifty500, RatePercent = 12.0m },
            [InstrumentId.FlexiCapFund] = new() { InstrumentId = InstrumentId.FlexiCapFund, RatePercent = 12.5m },
            [InstrumentId.ELSS] = new() { InstrumentId = InstrumentId.ELSS, RatePercent = 12.5m },
            [InstrumentId.GoldETF] = new() { InstrumentId = InstrumentId.GoldETF, RatePercent = 9.0m },
            [InstrumentId.GoldMutualFund] = new() { InstrumentId = InstrumentId.GoldMutualFund, RatePercent = 8.8m },
            [InstrumentId.REITs_InvITs] = new() { InstrumentId = InstrumentId.REITs_InvITs, RatePercent = 8.0m },
            [InstrumentId.GSecs_RetailDirect] = new() { InstrumentId = InstrumentId.GSecs_RetailDirect, RatePercent = 7.15m },
            [InstrumentId.ArbitrageFund] = new() { InstrumentId = InstrumentId.ArbitrageFund, RatePercent = 7.1m },
            [InstrumentId.Stocks] = new() { InstrumentId = InstrumentId.Stocks, RatePercent = 13.0m },
            [InstrumentId.GeneralMutualFund] = new() { InstrumentId = InstrumentId.GeneralMutualFund, RatePercent = 7.5m },
            [InstrumentId.PhysicalGold] = new() { InstrumentId = InstrumentId.PhysicalGold, RatePercent = 9.0m }
        };


        _taxRules = TaxRulesCatalog.Rules;
    }

    [Fact]
    public void GenerateRecommendations_ChildEducation_WorkedExample_MatchesWorkedExampleProfile()
    {
        // Worked Example from spec:
        // Goal: Child's higher education · Target: ₹25,00,000 · Horizon: 12 years (144 months)
        // Mode: Safe + Growth · Regime: Old · Daughter under 10 = true
        var goal = new GoalContext
        {
            GoalType = GoalType.ChildEducationMarriage,
            TargetAmount = 2500000m,
            HorizonMonths = 144,
            RiskMode = RiskMode.SafePlusGrowth,
            TaxRegime = TaxRegime.Old,
            UserTaxSlabPercent = 20m,
            HasDaughterUnder10 = true,
            CurrentSavings = 0m
        };

        var result = _engine.GenerateRecommendations(goal, InstrumentCatalog.Instruments, _rates, _taxRules);

        Assert.NotNull(result);
        Assert.True(result.Recommendations.Count >= 4);

        // Required SIP should be around ~8,500 - ~9,700 depending on blended equity exposure
        Assert.InRange(result.RequiredMonthlySip, 8000m, 10500m);

        // Sukanya Samriddhi should be #1 rank due to EEE + high rate + goal fit bonus
        Assert.Equal(InstrumentId.SukanyaSamriddhi, result.Recommendations[0].Instrument.Id);
        // Nifty 500 Index fund should be in the top recommendations for growth sleeve
        Assert.Contains(result.Recommendations, r => r.Instrument.Id == InstrumentId.IndexFund_Nifty500);

        // Monthly SIP split sum must equal total required SIP
        decimal sumSip = result.Recommendations.Sum(r => r.MonthlySipAmount);
        Assert.Equal(result.RequiredMonthlySip, sumSip);

        // Allocation % sum should be ~100%
        decimal sumPercent = result.Recommendations.Sum(r => r.AllocationPercent);
        Assert.InRange(sumPercent, 99.5m, 100.5m);
    }

    [Fact]
    public void GenerateRecommendations_EmergencyFund_StrictlyZeroEquityAndZeroLockIn()
    {
        // Emergency fund: 0-1 yr, immediate liquidity, cap equity/lock-in exposure at zero
        var goal = new GoalContext
        {
            GoalType = GoalType.EmergencyFund,
            TargetAmount = 300000m,
            HorizonMonths = 12,
            RiskMode = RiskMode.Safe,
            TaxRegime = TaxRegime.New,
            UserTaxSlabPercent = 15m
        };

        var result = _engine.GenerateRecommendations(goal, InstrumentCatalog.Instruments, _rates, _taxRules);

        Assert.NotEmpty(result.Recommendations);

        // Zero equity exposure
        Assert.DoesNotContain(result.Recommendations, r => r.Instrument.RiskTier >= RiskTier.Tier2_Moderate);
        Assert.DoesNotContain(result.Recommendations, r => r.Instrument.Category == InstrumentCategory.EquityGrowth);

        // Zero lock-in
        Assert.All(result.Recommendations, r => Assert.Equal(0, r.Instrument.LockInMonths));
    }

    [Fact]
    public void GenerateRecommendations_RespectsPPFAndSSYMonthlyCap()
    {
        // Very large target that would naturally demand huge SIP
        var goal = new GoalContext
        {
            GoalType = GoalType.ChildEducationMarriage,
            TargetAmount = 10000000m, // 1 Crore
            HorizonMonths = 120, // 10 years
            RiskMode = RiskMode.SafePlusGrowth,
            TaxRegime = TaxRegime.Old,
            UserTaxSlabPercent = 30m,
            HasDaughterUnder10 = true
        };

        var result = _engine.GenerateRecommendations(goal, InstrumentCatalog.Instruments, _rates, _taxRules);

        var ssy = result.Recommendations.FirstOrDefault(r => r.Instrument.Id == InstrumentId.SukanyaSamriddhi);
        if (ssy != null)
        {
            // Max cap is ₹12,500/mo (₹1.5L/yr)
            Assert.True(ssy.MonthlySipAmount <= 12500m);
        }

        var ppf = result.Recommendations.FirstOrDefault(r => r.Instrument.Id == InstrumentId.PPF);
        if (ppf != null)
        {
            Assert.True(ppf.MonthlySipAmount <= 12500m);
        }
    }

    [Fact]
    public void GenerateRecommendations_SafeMode_LocksOutGrowthAssetsEvenForLongHorizons()
    {
        // 15-year horizon, but user explicitly selected 'Safe' mode (not Safe + Growth)
        var goal = new GoalContext
        {
            GoalType = GoalType.Retirement,
            TargetAmount = 5000000m,
            HorizonMonths = 180,
            RiskMode = RiskMode.Safe,
            TaxRegime = TaxRegime.New,
            UserTaxSlabPercent = 20m
        };

        var result = _engine.GenerateRecommendations(goal, InstrumentCatalog.Instruments, _rates, _taxRules);

        // No Tier 2 or Tier 3 instruments should be recommended in Safe mode
        Assert.DoesNotContain(result.Recommendations, r => r.Instrument.RiskTier >= RiskTier.Tier2_Moderate);
    }

    [Fact]
    public void GenerateRecommendations_GrowthMode_IncludesMultipleMutualFundCategories()
    {
        // 10-year wealth goal in Growth mode
        var goal = new GoalContext
        {
            GoalType = GoalType.GeneralWealth,
            TargetAmount = 5000000m,
            HorizonMonths = 120,
            RiskMode = RiskMode.Growth,
            TaxRegime = TaxRegime.New,
            UserTaxSlabPercent = 20m
        };

        var result = _engine.GenerateRecommendations(goal, InstrumentCatalog.Instruments, _rates, _taxRules);

        // Should include multiple equity mutual funds
        var equityRecs = result.Recommendations.Where(r =>
            r.Instrument.Category == InstrumentCategory.EquityGrowth ||
            r.Instrument.Category == InstrumentCategory.EquityMidSmallCap).ToList();

        Assert.True(equityRecs.Count >= 2, "Should recommend at least 2 equity mutual funds in Growth mode");
        Assert.True(result.TotalEquityPercent >= 50m, $"Equity allocation should be at least 50% in Growth mode, got {result.TotalEquityPercent}%");
    }

    [Fact]
    public void GenerateRecommendations_BalancedMode_IncludesHybridAndBAF()
    {
        // 4-year medium goal in Balanced mode
        var goal = new GoalContext
        {
            GoalType = GoalType.MediumGoal,
            TargetAmount = 1500000m,
            HorizonMonths = 48,
            RiskMode = RiskMode.Balanced,
            TaxRegime = TaxRegime.New,
            UserTaxSlabPercent = 15m
        };

        var result = _engine.GenerateRecommendations(goal, InstrumentCatalog.Instruments, _rates, _taxRules);

        // Balanced mode should include Balanced Advantage Fund or Aggressive Hybrid Fund
        Assert.Contains(result.Recommendations, r =>
            r.Instrument.Category == InstrumentCategory.HybridFunds ||
            r.Instrument.Id == InstrumentId.BalancedAdvantageFund ||
            r.Instrument.Id == InstrumentId.AggressiveHybridFund);

        Assert.True(result.TotalEquityPercent >= 30m && result.TotalEquityPercent <= 50m,
            $"Balanced mode equity should be between 30% and 50%, got {result.TotalEquityPercent}%");
    }

    [Fact]
    public void GenerateRecommendations_CustomEquityTarget_RespectsCustomSlider()
    {
        // User explicitly sets desired equity target to 75%
        var goal = new GoalContext
        {
            GoalType = GoalType.Retirement,
            TargetAmount = 10000000m,
            HorizonMonths = 180,
            RiskMode = RiskMode.Growth,
            DesiredEquityPercent = 75m,
            TaxRegime = TaxRegime.New,
            UserTaxSlabPercent = 25m
        };

        var result = _engine.GenerateRecommendations(goal, InstrumentCatalog.Instruments, _rates, _taxRules);

        // Total equity percent should be close to 75%
        Assert.InRange(result.TotalEquityPercent, 70m, 80m);
    }

    [Fact]
    public void GenerateRecommendations_LumpSumMode_AllocatesDirectLumpSum_ZeroMonthlySip()
    {
        var goal = new GoalContext
        {
            GoalType = GoalType.GeneralWealth,
            InvestmentType = "LumpSum",
            LumpSumAmount = 1000000m,
            TargetAmount = 1000000m,
            HorizonMonths = 60,
            RiskMode = RiskMode.SafePlusGrowth,
            TaxRegime = TaxRegime.New,
            UserTaxSlabPercent = 20m
        };

        var result = _engine.GenerateRecommendations(goal, InstrumentCatalog.Instruments, _rates, _taxRules);

        Assert.NotNull(result);
        Assert.Equal("LumpSum", result.InvestmentType);
        Assert.Equal(1000000m, result.DirectLumpSumInvested);
        Assert.Equal(0m, result.RequiredMonthlySip);
        Assert.True(result.ProjectedMaturityCorpus > 1000000m, "Lump sum compounding should increase maturity corpus");

        // Sum of allocated lump sums must equal total lump sum
        decimal allocatedSum = result.Recommendations.Sum(r => r.LumpSumAmount);
        Assert.Equal(1000000m, allocatedSum);

        // All instruments must have 0 monthly SIP
        Assert.All(result.Recommendations, r => Assert.Equal(0m, r.MonthlySipAmount));

        // Each recommendation should have positive future value
        Assert.All(result.Recommendations, r =>
        {
            if (r.LumpSumAmount > 0)
            {
                Assert.True(r.LumpSumFutureValue > r.LumpSumAmount);
            }
        });
    }

    [Fact]
    public void GenerateRecommendations_BothMode_AllocatesLumpSumAndMonthlySip()
    {
        var goal = new GoalContext
        {
            GoalType = GoalType.HousePurchase,
            InvestmentType = "Both",
            LumpSumAmount = 500000m,
            TargetAmount = 3000000m,
            HorizonMonths = 60,
            RiskMode = RiskMode.Balanced,
            TaxRegime = TaxRegime.New,
            UserTaxSlabPercent = 20m
        };

        var result = _engine.GenerateRecommendations(goal, InstrumentCatalog.Instruments, _rates, _taxRules);

        Assert.NotNull(result);
        Assert.Equal("Both", result.InvestmentType);
        Assert.Equal(500000m, result.DirectLumpSumInvested);
        Assert.True(result.RequiredMonthlySip > 0m, "Should require monthly SIP to bridge the target corpus gap");

        decimal allocatedLumpSum = result.Recommendations.Sum(r => r.LumpSumAmount);
        Assert.Equal(500000m, allocatedLumpSum);

        decimal allocatedSip = result.Recommendations.Sum(r => r.MonthlySipAmount);
        Assert.Equal(result.RequiredMonthlySip, allocatedSip);
    }

    [Fact]
    public void GenerateRecommendations_WithInflationAdjustment_ScalesTargetAndRequiredSip()
    {
        var nominalGoal = new GoalContext
        {
            GoalType = GoalType.ChildEducationMarriage,
            TargetAmount = 2500000m,
            AdjustForInflation = false,
            HorizonMonths = 144, // 12 years
            RiskMode = RiskMode.Balanced,
            TaxRegime = TaxRegime.New,
            UserTaxSlabPercent = 20m
        };

        var inflatedGoal = new GoalContext
        {
            GoalType = GoalType.ChildEducationMarriage,
            TargetAmount = 2500000m,
            AdjustForInflation = true,
            InflationRatePercent = 6.0m,
            HorizonMonths = 144, // 12 years => 25L * 1.06^12 ≈ 50,30,491
            RiskMode = RiskMode.Balanced,
            TaxRegime = TaxRegime.New,
            UserTaxSlabPercent = 20m
        };

        var nominalResult = _engine.GenerateRecommendations(nominalGoal, InstrumentCatalog.Instruments, _rates, _taxRules);
        var inflatedResult = _engine.GenerateRecommendations(inflatedGoal, InstrumentCatalog.Instruments, _rates, _taxRules);

        Assert.False(nominalResult.IsInflationAdjusted);
        Assert.Equal(2500000m, nominalResult.TargetAmount);

        Assert.True(inflatedResult.IsInflationAdjusted);
        Assert.Equal(6.0m, inflatedResult.InflationRatePercent);
        Assert.Equal(2500000m, inflatedResult.TodaysValueTargetAmount);
        Assert.InRange(inflatedResult.TargetAmount, 5025000m, 5035000m);
        Assert.Equal(inflatedResult.TargetAmount - 2500000m, inflatedResult.InflationImpactAmount);
        Assert.True(inflatedResult.RequiredMonthlySip > nominalResult.RequiredMonthlySip * 1.9m);
    }

    [Fact]
    public void GenerateRecommendations_WithCustomSelectedInstrumentIds_RecomputesSipAndPercentagesAndRankedPool()
    {
        var goal = new GoalContext
        {
            GoalType = GoalType.GeneralWealth,
            TargetAmount = 2000000m,
            HorizonMonths = 120,
            RiskMode = RiskMode.Growth,
            TaxRegime = TaxRegime.New,
            UserTaxSlabPercent = 20m,
            SelectedInstrumentIds = new List<InstrumentId>
            {
                InstrumentId.IndexFund_Nifty500,
                InstrumentId.FlexiCapFund
            }
        };

        var result = _engine.GenerateRecommendations(goal, InstrumentCatalog.Instruments, _rates, _taxRules);

        Assert.Equal(2, result.Recommendations.Count);
        Assert.All(result.Recommendations, r => Assert.True(r.IsSelected));
        Assert.Equal(result.RequiredMonthlySip, result.Recommendations.Sum(r => r.MonthlySipAmount));
        Assert.InRange(result.Recommendations.Sum(r => r.AllocationPercent), 99.8m, 100.2m);
        Assert.Equal(100m, result.TotalEquityPercent);

        // RankedPool must include other eligible options marked unselected with 0 allocation
        Assert.True(result.RankedPool.Count > 2);
        var unselected = result.RankedPool.Where(r => !r.IsSelected).ToList();
        Assert.NotEmpty(unselected);
        Assert.All(unselected, r =>
        {
            Assert.Equal(0m, r.MonthlySipAmount);
            Assert.Equal(0m, r.AllocationPercent);
        });
    }

    [Fact]
    public void GenerateRecommendations_LumpSumWithSelectedDebtOnly_DividesProportionally()
    {
        var goal = new GoalContext
        {
            GoalType = GoalType.HousePurchase,
            InvestmentType = "LumpSum",
            LumpSumAmount = 600000m,
            TargetAmount = 1000000m,
            HorizonMonths = 60,
            RiskMode = RiskMode.Balanced,
            TaxRegime = TaxRegime.New,
            UserTaxSlabPercent = 20m,
            SelectedInstrumentIds = new List<InstrumentId>
            {
                InstrumentId.DebtMutualFund_Short,
                InstrumentId.CorporateBondFund
            }
        };

        var result = _engine.GenerateRecommendations(goal, InstrumentCatalog.Instruments, _rates, _taxRules);

        Assert.Equal(2, result.Recommendations.Count);
        Assert.Equal(600000m, result.Recommendations.Sum(r => r.LumpSumAmount));
        Assert.InRange(result.Recommendations.Sum(r => r.AllocationPercent), 99.8m, 100.2m);
        Assert.True(result.Recommendations[0].LumpSumAmount > 0m);
        Assert.True(result.Recommendations[1].LumpSumAmount > 0m);
    }

    [Fact]
    public void GenerateRecommendations_NoSpecificGoalWithSurplus_ProjectsMilestonesAndAvoidsRigidLockIns()
    {
        var goal = new GoalContext
        {
            GoalType = GoalType.GeneralWealth,
            HasNoSpecificGoal = true,
            HasEmergencyReserve = true,
            MonthlySurplusAmount = 15000m,
            HorizonMonths = 36,
            RiskMode = RiskMode.Balanced,
            TaxRegime = TaxRegime.New,
            UserTaxSlabPercent = 30m,
            InvestmentType = "Sip"
        };

        var result = _engine.GenerateRecommendations(goal, InstrumentCatalog.Instruments, _rates, _taxRules);

        Assert.True(result.IsSurplusFirstMode);
        Assert.Equal(15000m, result.MonthlySurplusInvested);
        Assert.Equal(15000m, result.RequiredMonthlySip);
        Assert.Equal(15000m, result.Recommendations.Sum(r => r.MonthlySipAmount));
        Assert.True(result.ProjectedMaturityCorpus > 15000m * 36m);
        Assert.False(string.IsNullOrWhiteSpace(result.AdvisoryNote));
        Assert.All(result.Recommendations, r => Assert.True(r.Instrument.LockInMonths < 60));
        Assert.Contains(result.SurplusProjections, p => p.Months == 12);
        Assert.Contains(result.SurplusProjections, p => p.Months == 36);
        Assert.Contains(result.SurplusProjections, p => p.Months == 120);
        Assert.True(result.SurplusProjections.Last().ProjectedCorpus > result.SurplusProjections.First().ProjectedCorpus);
    }

    [Fact]
    public void GenerateRecommendations_NoSpecificGoalWithoutEmergencyReserve_KeepsZeroLockInZeroEquity()
    {
        var goal = new GoalContext
        {
            GoalType = GoalType.GeneralWealth,
            HasNoSpecificGoal = true,
            HasEmergencyReserve = false,
            MonthlySurplusAmount = 10000m,
            HorizonMonths = 60,
            RiskMode = RiskMode.Growth,
            TaxRegime = TaxRegime.New,
            UserTaxSlabPercent = 20m,
            InvestmentType = "Sip"
        };

        var result = _engine.GenerateRecommendations(goal, InstrumentCatalog.Instruments, _rates, _taxRules);

        Assert.True(result.IsSurplusFirstMode);
        Assert.Equal(0m, result.TotalEquityPercent);
        Assert.All(result.Recommendations, r =>
        {
            Assert.Equal(0, r.Instrument.LockInMonths);
            Assert.True(r.Instrument.RiskTier <= RiskTier.Tier1_Low);
        });
        Assert.Contains("emergency buffer", result.AdvisoryNote!, StringComparison.OrdinalIgnoreCase);
    }
}
