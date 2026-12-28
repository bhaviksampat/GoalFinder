using GoalFinder.Domain.Entities;
using GoalFinder.Domain.Enums;
using GoalFinder.Domain.Models;

namespace GoalFinder.Domain.Services;

public class RecommendationEngine
{
    private readonly TaxCalculator _taxCalculator;
    private readonly SipCalculator _sipCalculator;

    public RecommendationEngine(TaxCalculator taxCalculator, SipCalculator sipCalculator)
    {
        _taxCalculator = taxCalculator;
        _sipCalculator = sipCalculator;
    }

    public RecommendationResult GenerateRecommendations(
        GoalContext goal,
        IReadOnlyList<Instrument> allInstruments,
        IReadOnlyDictionary<InstrumentId, EffectiveRate> rates,
        IReadOnlyDictionary<InstrumentId, TaxRule> taxRules)
    {
        // 1. Filter
        var eligible = FilterEligibleInstruments(goal, allInstruments);

        if (eligible.Count == 0)
        {
            throw new InvalidOperationException("No eligible investment instruments found for the given goal criteria.");
        }

        // 2. Score
        var scoredList = ScoreInstruments(goal, eligible, rates, taxRules);

        // 3. Rank and Select diversified portfolio (top 4-5, or user's custom selection)
        List<InstrumentRecommendation> selected;
        if (goal.SelectedInstrumentIds != null && goal.SelectedInstrumentIds.Count > 0)
        {
            var requestedSet = goal.SelectedInstrumentIds.ToHashSet();
            selected = scoredList
                .Where(x => requestedSet.Contains(x.Instrument.Id))
                .OrderByDescending(x => x.ScoreBreakdown.FinalScore)
                .ToList();

            if (selected.Count == 0)
            {
                selected = SelectDiversifiedPortfolio(goal, scoredList);
            }
        }
        else
        {
            selected = SelectDiversifiedPortfolio(goal, scoredList);
        }

        // 4. Compute preliminary blended rates
        decimal totalScore = selected.Sum(x => x.ScoreBreakdown.FinalScore);
        if (totalScore <= 0) totalScore = 1;

        decimal preliminaryBlendedRate = selected.Sum(x =>
            (x.ScoreBreakdown.FinalScore / totalScore) * x.NominalRate);
        decimal preliminaryBlendedPostTax = selected.Sum(x =>
            (x.ScoreBreakdown.FinalScore / totalScore) * x.PostTaxRate);

        // 5. Calculate effective target (with optional inflation adjustment) and investments
        decimal todaysTarget = goal.TargetAmount;
        decimal clampedInflation = Math.Clamp(goal.InflationRatePercent, 0m, 20m);
        bool isInflationAdjusted = goal.AdjustForInflation && clampedInflation > 0m && goal.HorizonMonths > 0;
        decimal effectiveTarget = todaysTarget;
        if (isInflationAdjusted)
        {
            double years = goal.HorizonMonths / 12.0;
            effectiveTarget = Math.Round(
                todaysTarget * (decimal)Math.Pow(1.0 + (double)(clampedInflation / 100m), years),
                0);
        }
        decimal inflationImpact = Math.Max(0m, effectiveTarget - todaysTarget);

        bool isLumpSumOnly = string.Equals(goal.InvestmentType, "LumpSum", StringComparison.OrdinalIgnoreCase);
        bool isBoth = string.Equals(goal.InvestmentType, "Both", StringComparison.OrdinalIgnoreCase);
        decimal directLumpSum = isLumpSumOnly || isBoth
            ? (goal.LumpSumAmount > 0 ? goal.LumpSumAmount : goal.CurrentSavings)
            : goal.CurrentSavings;

        decimal totalSip = 0m;
        decimal lumpSumFv = 0m;
        decimal netTarget = effectiveTarget;
        decimal projectedCorpus = effectiveTarget;

        bool isSurplusFirst = goal.HasNoSpecificGoal;
        decimal surplusMonthlyInput = isSurplusFirst && !isLumpSumOnly
            ? (goal.MonthlySurplusAmount > 0 ? goal.MonthlySurplusAmount : 10000m)
            : 0m;

        if (isSurplusFirst)
        {
            if (isLumpSumOnly)
            {
                AllocateLumpSum(goal, selected, directLumpSum);
                lumpSumFv = selected.Sum(x => x.LumpSumFutureValue);
                totalSip = 0m;

                foreach (var item in selected)
                {
                    item.MonthlySipAmount = 0m;
                    item.AllocationPercent = directLumpSum > 0
                        ? Math.Round((item.LumpSumAmount / directLumpSum) * 100m, 1)
                        : 0m;
                }
            }
            else if (isBoth)
            {
                if (directLumpSum > 0)
                {
                    AllocateLumpSum(goal, selected, directLumpSum);
                    lumpSumFv = selected.Sum(x => x.LumpSumFutureValue);
                }
                totalSip = surplusMonthlyInput;
                AllocateAndClamp(goal, selected, totalSip);
            }
            else
            {
                totalSip = surplusMonthlyInput;
                AllocateAndClamp(goal, selected, totalSip);
            }
        }
        else if (isLumpSumOnly)
        {
            // Direct Lump-Sum Only: Allocate lump sum across selected portfolio
            AllocateLumpSum(goal, selected, directLumpSum);
            lumpSumFv = selected.Sum(x => x.LumpSumFutureValue);
            projectedCorpus = lumpSumFv;
            netTarget = Math.Max(0m, effectiveTarget - lumpSumFv);
            totalSip = 0m;

            foreach (var item in selected)
            {
                item.MonthlySipAmount = 0m;
                item.AllocationPercent = directLumpSum > 0
                    ? Math.Round((item.LumpSumAmount / directLumpSum) * 100m, 1)
                    : 0m;
            }
        }
        else if (isBoth)
        {
            // Both: Upfront Lump Sum + Ongoing Monthly SIP
            AllocateLumpSum(goal, selected, directLumpSum);
            lumpSumFv = selected.Sum(x => x.LumpSumFutureValue);
            netTarget = Math.Max(0m, effectiveTarget - lumpSumFv);

            if (netTarget > 0)
            {
                var sipResult = _sipCalculator.CalculateRequiredSip(
                    netTarget,
                    preliminaryBlendedRate,
                    goal.HorizonMonths,
                    0m);
                totalSip = sipResult.RequiredMonthlySip;
                AllocateAndClamp(goal, selected, totalSip);
            }
            projectedCorpus = lumpSumFv + (netTarget > 0 ? netTarget : 0m);
        }
        else
        {
            // Standard Monthly SIP mode
            var sipResult = _sipCalculator.CalculateRequiredSip(
                effectiveTarget,
                preliminaryBlendedRate,
                goal.HorizonMonths,
                goal.CurrentSavings);
            totalSip = sipResult.RequiredMonthlySip;
            lumpSumFv = sipResult.LumpSumFutureValue;
            netTarget = sipResult.NetTargetAmount;
            projectedCorpus = effectiveTarget;

            AllocateAndClamp(goal, selected, totalSip);
        }

        // 7. Recompute actual blended returns based on finalized allocations
        decimal finalBlendedNominal = 0m;
        decimal finalBlendedPostTax = 0m;
        if (totalSip > 0)
        {
            finalBlendedNominal = Math.Round(selected.Sum(x => (x.MonthlySipAmount / totalSip) * x.NominalRate), 2);
            finalBlendedPostTax = Math.Round(selected.Sum(x => (x.MonthlySipAmount / totalSip) * x.PostTaxRate), 2);
        }
        else if (directLumpSum > 0)
        {
            finalBlendedNominal = Math.Round(selected.Sum(x => (x.LumpSumAmount / directLumpSum) * x.NominalRate), 2);
            finalBlendedPostTax = Math.Round(selected.Sum(x => (x.LumpSumAmount / directLumpSum) * x.PostTaxRate), 2);
        }
        else
        {
            finalBlendedNominal = preliminaryBlendedRate;
            finalBlendedPostTax = preliminaryBlendedPostTax;
        }

        // Set rank numbers and compute asset allocation split
        for (int i = 0; i < selected.Count; i++)
        {
            selected[i].Rank = i + 1;
            selected[i].IsSelected = true;
        }

        var selectedById = selected.ToDictionary(x => x.Instrument.Id);
        var sortedPool = scoredList.OrderByDescending(x => x.ScoreBreakdown.FinalScore).ToList();
        var rankedPool = new List<InstrumentRecommendation>(sortedPool.Count);
        for (int i = 0; i < sortedPool.Count; i++)
        {
            var src = sortedPool[i];
            if (selectedById.TryGetValue(src.Instrument.Id, out var alloc))
            {
                rankedPool.Add(new InstrumentRecommendation
                {
                    Rank = i + 1,
                    Instrument = alloc.Instrument,
                    NominalRate = alloc.NominalRate,
                    PostTaxRate = alloc.PostTaxRate,
                    MonthlySipAmount = alloc.MonthlySipAmount,
                    LumpSumAmount = alloc.LumpSumAmount,
                    LumpSumFutureValue = alloc.LumpSumFutureValue,
                    AllocationPercent = alloc.AllocationPercent,
                    IsSelected = true,
                    ScoreBreakdown = alloc.ScoreBreakdown,
                    FitHighlight = alloc.FitHighlight
                });
            }
            else
            {
                rankedPool.Add(new InstrumentRecommendation
                {
                    Rank = i + 1,
                    Instrument = src.Instrument,
                    NominalRate = src.NominalRate,
                    PostTaxRate = src.PostTaxRate,
                    MonthlySipAmount = 0m,
                    LumpSumAmount = 0m,
                    LumpSumFutureValue = 0m,
                    AllocationPercent = 0m,
                    IsSelected = false,
                    ScoreBreakdown = src.ScoreBreakdown,
                    FitHighlight = src.FitHighlight
                });
            }
        }

        decimal totalEquityPercent = Math.Round(
            selected.Where(x => IsEquityOrHybrid(x.Instrument)).Sum(x => x.AllocationPercent), 1);
        decimal totalDebtPercent = Math.Max(0m, 100m - totalEquityPercent);

        var surplusProjections = new List<SurplusProjectionPoint>();
        string? advisoryNote = null;

        if (isSurplusFirst)
        {
            decimal upfrontCapital = isLumpSumOnly || isBoth ? directLumpSum : goal.CurrentSavings;
            decimal fvUpfront = upfrontCapital > 0
                ? ComputeCompoundFv(upfrontCapital, finalBlendedNominal, goal.HorizonMonths)
                : 0m;
            decimal fvSip = totalSip > 0
                ? _sipCalculator.CalculateFutureValue(totalSip, finalBlendedNominal, goal.HorizonMonths)
                : 0m;

            lumpSumFv = fvUpfront;
            projectedCorpus = Math.Round(fvUpfront + fvSip, 0);
            effectiveTarget = projectedCorpus;
            todaysTarget = projectedCorpus;
            netTarget = projectedCorpus;
            inflationImpact = 0m;

            var milestones = new[] { 12, 36, 60, 120, goal.HorizonMonths }
                .Where(m => m > 0)
                .Distinct()
                .OrderBy(m => m);

            foreach (int m in milestones)
            {
                decimal contributed = upfrontCapital + (totalSip * m);
                decimal nominalTotal = ComputeCompoundFv(upfrontCapital, finalBlendedNominal, m) +
                                       _sipCalculator.CalculateFutureValue(totalSip, finalBlendedNominal, m);
                decimal postTaxTotal = ComputeCompoundFv(upfrontCapital, finalBlendedPostTax, m) +
                                       _sipCalculator.CalculateFutureValue(totalSip, finalBlendedPostTax, m);

                surplusProjections.Add(new SurplusProjectionPoint
                {
                    Months = m,
                    Years = Math.Round(m / 12m, 1),
                    TotalContributed = Math.Round(contributed, 0),
                    ProjectedCorpus = Math.Round(nominalTotal, 0),
                    ProjectedCorpusPostTax = Math.Round(postTaxTotal, 0)
                });
            }

            if (!goal.HasEmergencyReserve)
            {
                advisoryNote = "Safety First: Since you haven't set aside a 6-month emergency buffer yet, your portfolio prioritizes zero-lock-in liquid options so you can withdraw anytime without market drops.";
            }
            else if (goal.HorizonMonths <= 36 && goal.UserTaxSlabPercent >= 20m)
            {
                advisoryNote = "Tax-Smart Parking: Arbitrage and flexible debt options are prioritized so your 20%–30% tax bracket doesn't erode bank FD returns while keeping T+2 exit flexibility.";
            }
            else
            {
                advisoryNote = "Flexible Wealth Mode: Rigid long-term lock-ins are avoided so you keep full freedom to shift or withdraw whenever a future goal emerges.";
            }
        }

        return new RecommendationResult
        {
            Goal = goal,
            InvestmentType = string.IsNullOrWhiteSpace(goal.InvestmentType) ? "Sip" : goal.InvestmentType,
            TargetAmount = effectiveTarget,
            IsSurplusFirstMode = isSurplusFirst,
            MonthlySurplusInvested = surplusMonthlyInput,
            SurplusProjections = surplusProjections,
            AdvisoryNote = advisoryNote,
            IsInflationAdjusted = isInflationAdjusted,
            InflationRatePercent = isInflationAdjusted ? clampedInflation : 0m,
            TodaysValueTargetAmount = todaysTarget,
            InflationImpactAmount = inflationImpact,
            HorizonMonths = goal.HorizonMonths,
            CurrentSavingsLumpSum = goal.CurrentSavings,
            DirectLumpSumInvested = directLumpSum,
            LumpSumFutureValue = lumpSumFv,
            NetTargetAmount = netTarget,
            RequiredMonthlySip = totalSip,
            ProjectedMaturityCorpus = projectedCorpus,
            BlendedAnnualReturn = finalBlendedNominal,
            BlendedPostTaxReturn = finalBlendedPostTax,
            TotalEquityPercent = totalEquityPercent,
            TotalDebtPercent = totalDebtPercent,
            Recommendations = selected,
            RankedPool = rankedPool
        };

    }

    private static decimal ComputeCompoundFv(decimal principal, decimal annualRatePercent, int months)
    {
        if (principal <= 0m || months <= 0) return principal;
        double r = (double)(annualRatePercent / 100m) / 12.0;
        return Math.Round((decimal)((double)principal * Math.Pow(1.0 + r, months)), 2);
    }

    private static bool IsEquityOrHybrid(Instrument inst)
    {
        return inst.Category == InstrumentCategory.EquityGrowth ||
               inst.Category == InstrumentCategory.EquityMidSmallCap ||
               inst.Category == InstrumentCategory.HybridFunds ||
               inst.Category == InstrumentCategory.Stocks ||
               inst.Category == InstrumentCategory.MutualFunds;
    }

    private List<Instrument> FilterEligibleInstruments(GoalContext goal, IReadOnlyList<Instrument> instruments)
    {
        var result = new List<Instrument>();

        bool isGrowthMode = goal.RiskMode == RiskMode.Growth || goal.RiskMode == RiskMode.SafePlusGrowth;
        bool isBalancedMode = goal.RiskMode == RiskMode.Balanced;

        foreach (var inst in instruments)
        {
            if (inst.IsDiscontinued) continue;

            // Direct individual stocks, generic MF tracking buckets, and physical gold are tracked in the Portfolio Ledger, rather than recommended algorithmically for retail goal SIPs
            if (inst.Category == InstrumentCategory.Stocks ||
                inst.Category == InstrumentCategory.MutualFunds ||
                inst.Category == InstrumentCategory.PhysicalGold) continue;

            // Emergency Fund (or No-Goal without an emergency reserve): strictly 0% equity, 0 lock-in
            if (goal.GoalType == GoalType.EmergencyFund || (goal.HasNoSpecificGoal && !goal.HasEmergencyReserve))
            {
                if (inst.LockInMonths > 0) continue;
                if (inst.RiskTier >= RiskTier.Tier2_Moderate) continue;
                if (goal.HasNoSpecificGoal && !goal.HasEmergencyReserve && IsEquityOrHybrid(inst)) continue;
            }

            // No specific goal with emergency reserve: avoid rigid multi-year lock-in schemes unless Old Regime 80C is targeted
            if (goal.HasNoSpecificGoal && goal.HasEmergencyReserve)
            {
                if (inst.LockInMonths >= 60 && !(goal.TaxRegime == TaxRegime.Old && inst.IsSection80CEligible))
                {
                    continue;
                }
            }

            // Safe Mode: strictly 0% equity/hybrids
            if (goal.RiskMode == RiskMode.Safe)
            {
                if (inst.RiskTier >= RiskTier.Tier2_Moderate) continue;
            }

            // Balanced Mode: unlocks Hybrids (BAF, Aggressive Hybrid, Multi-Asset) and Large-Cap Bluechip Index for horizons >= 36 months (3 yrs)
            if (isBalancedMode)
            {
                if (goal.HorizonMonths < 36 && inst.RiskTier >= RiskTier.Tier2_Moderate)
                {
                    continue; // under 3 years, keep in safe debt
                }

                // In Balanced mode, growth sleeve focuses on Hybrid funds & Large-Cap Index
                if (inst.Category == InstrumentCategory.EquityGrowth && inst.Id != InstrumentId.IndexFund_Nifty50)
                {
                    continue;
                }

                // Exclude high-volatility direct stocks, mid & small caps
                if (inst.Category == InstrumentCategory.EquityMidSmallCap || inst.Category == InstrumentCategory.Stocks)
                {
                    continue;
                }
            }

            // Growth Mode: unlocks full equity spectrum based on appropriate holding horizon
            if (isGrowthMode)
            {
                // Mid Cap needs >= 5 years (60 months)
                if (inst.Id == InstrumentId.MidCapFund && goal.HorizonMonths < 60)
                {
                    continue;
                }
                // Small Cap needs >= 7 years (84 months)
                if (inst.Id == InstrumentId.SmallCapFund && goal.HorizonMonths < 84)
                {
                    continue;
                }
                // Direct Stocks need >= 5 years (60 months)
                if (inst.Id == InstrumentId.Stocks && goal.HorizonMonths < 60)
                {
                    continue;
                }
                // Pure equity for very short goals (<36 mo) should be restricted
                if (goal.HorizonMonths < 36 && inst.RiskTier == RiskTier.Tier3_High)
                {
                    continue;
                }
            }

            // Lock-in filter
            int effectiveLockIn = inst.PartialWithdrawalMonths.HasValue && inst.PartialWithdrawalMonths.Value <= goal.HorizonMonths
                ? inst.PartialWithdrawalMonths.Value
                : inst.LockInMonths;

            if (effectiveLockIn > goal.HorizonMonths)
            {
                continue;
            }

            // Specific eligibility checks:
            if (inst.RequiresDaughterUnder10 && (goal.GoalType != GoalType.ChildEducationMarriage || !goal.HasDaughterUnder10))
            {
                continue;
            }

            if (inst.RequiresSeniorCitizen && !goal.IsSeniorCitizen)
            {
                continue;
            }

            if (inst.RequiresSalaried && !goal.IsSalaried)
            {
                continue;
            }

            // Avoid pure savings account for horizons > 24 months unless emergency fund
            if (inst.Id == InstrumentId.SavingsAccount && goal.HorizonMonths > 24 && goal.GoalType != GoalType.EmergencyFund)
            {
                continue;
            }

            result.Add(inst);
        }

        return result;
    }

    private List<InstrumentRecommendation> ScoreInstruments(
        GoalContext goal,
        List<Instrument> eligible,
        IReadOnlyDictionary<InstrumentId, EffectiveRate> rates,
        IReadOnlyDictionary<InstrumentId, TaxRule> taxRules)
    {
        var scored = new List<InstrumentRecommendation>();

        var postTaxReturns = new Dictionary<InstrumentId, decimal>();
        foreach (var inst in eligible)
        {
            var rate = rates.TryGetValue(inst.Id, out var r) ? r : new EffectiveRate { RatePercent = 6.0m };
            var rule = taxRules.TryGetValue(inst.Id, out var tr) ? tr : new TaxRule { TreatmentType = TaxTreatmentType.SlabRate };
            decimal postTax = _taxCalculator.CalculatePostTaxReturn(
                inst, rate, rule, goal.TaxRegime, goal.UserTaxSlabPercent, goal.HorizonMonths);
            postTaxReturns[inst.Id] = postTax;
        }

        decimal maxPostTax = postTaxReturns.Values.Count > 0 ? postTaxReturns.Values.Max() : 10m;
        if (maxPostTax <= 0.001m) maxPostTax = 10m;

        // Weights according to risk mode
        bool isGrowth = goal.RiskMode == RiskMode.Growth || goal.RiskMode == RiskMode.SafePlusGrowth;
        bool isBalanced = goal.RiskMode == RiskMode.Balanced;

        decimal wSafety = isGrowth ? 0.20m : (isBalanced ? 0.30m : 0.40m);
        decimal wLiquidity = isGrowth ? 0.15m : (isBalanced ? 0.20m : 0.25m);
        decimal wReturn = isGrowth ? 0.45m : (isBalanced ? 0.30m : 0.20m);
        decimal wFit = isGrowth ? 0.20m : (isBalanced ? 0.20m : 0.15m);

        foreach (var inst in eligible)
        {
            var rate = rates.TryGetValue(inst.Id, out var r) ? r : new EffectiveRate { RatePercent = 6.0m };
            var rule = taxRules.TryGetValue(inst.Id, out var tr) ? tr : new TaxRule { TreatmentType = TaxTreatmentType.SlabRate };
            decimal postTax = postTaxReturns[inst.Id];

            // 1. Safety score = 100 - (riskTier * 25)
            decimal safetyScore = 100m - ((int)inst.RiskTier * 25m);

            // 2. Liquidity score
            decimal liquidityScore = 100m;
            int effectiveLockIn = inst.PartialWithdrawalMonths.HasValue && inst.PartialWithdrawalMonths.Value <= goal.HorizonMonths
                ? inst.PartialWithdrawalMonths.Value
                : inst.LockInMonths;

            if (effectiveLockIn > goal.HorizonMonths)
            {
                int overshoot = effectiveLockIn - goal.HorizonMonths;
                liquidityScore = Math.Max(0m, 100m - (overshoot * 2m));
            }

            // 3. Return score = proportional to max post-tax return
            decimal returnScore = maxPostTax > 0 ? Math.Round((postTax / maxPostTax) * 100m, 1) : 0m;

            // 4. Goal Fit Bonus
            decimal goalFitBonus = 0m;
            string fitHighlight = "";

            if (goal.HasNoSpecificGoal)
            {
                if (!goal.HasEmergencyReserve &&
                    (inst.Id == InstrumentId.LiquidFund || inst.Id == InstrumentId.SavingsAccount || inst.Id == InstrumentId.DebtMutualFund_Short))
                {
                    goalFitBonus += 15m;
                    fitHighlight = "Zero-lock-in instant access safety cushion before taking any market risk.";
                }
                else if (goal.HasEmergencyReserve &&
                         (inst.Id == InstrumentId.LiquidFund || inst.Id == InstrumentId.DebtMutualFund_Short || inst.Id == InstrumentId.BalancedAdvantageFund || inst.Id == InstrumentId.IndexFund_Nifty500))
                {
                    goalFitBonus += 10m;
                    fitHighlight = "Flexible wealth builder with zero lock-in so you can repurpose anytime a goal arises.";
                }
            }
            else if (goal.GoalType == GoalType.ChildEducationMarriage && inst.Id == InstrumentId.SukanyaSamriddhi)
            {
                goalFitBonus = 15m;
                fitHighlight = "Top choice for daughter's education/marriage: 100% EEE sovereign guaranteed return.";
            }
            else if (goal.GoalType == GoalType.EmergencyFund && (inst.Id == InstrumentId.LiquidFund || inst.Id == InstrumentId.SavingsAccount || inst.Id == InstrumentId.DebtMutualFund_Short))
            {
                goalFitBonus = 15m;
                fitHighlight = "Instant liquidity with zero lock-in for emergencies.";
            }
            else if (goal.GoalType == GoalType.Retirement && (inst.Id == InstrumentId.EPF_VPF || inst.Id == InstrumentId.PPF))
            {
                goalFitBonus = 15m;
                fitHighlight = "Ideal long-term compounding vehicle for retirement corpus.";
            }
            else if ((goal.GoalType == GoalType.ShortPurchase || goal.GoalType == GoalType.MediumGoal) &&
                     (inst.Id == InstrumentId.RecurringDeposit || inst.Id == InstrumentId.DebtMutualFund_Short || inst.Id == InstrumentId.CorporateBondFund))
            {
                goalFitBonus = 15m;
                fitHighlight = "High capital safety matched precisely to 1–5 year goal horizon.";
            }

            // Balanced Mode fit for Hybrid / Balanced Advantage Funds
            if (isBalanced && (inst.Id == InstrumentId.BalancedAdvantageFund || inst.Id == InstrumentId.AggressiveHybridFund))
            {
                goalFitBonus += 15m;
                fitHighlight = "Dynamic equity allocation offering growth while shielding against market drawdowns.";
            }

            // Arbitrage Fund fit: tax shelter for short/medium terms or high tax slabs
            if (inst.Id == InstrumentId.ArbitrageFund)
            {
                if (goal.UserTaxSlabPercent >= 20m)
                {
                    goalFitBonus += 15m;
                    fitHighlight = "Equity taxation shelter delivering post-tax returns superior to bank FDs for 20%–30% tax slabs.";
                }
                else
                {
                    goalFitBonus += 5m;
                    fitHighlight = "Zero lock-in low-risk hybrid fund with equity tax treatment.";
                }
            }

            // Direct Equity Stocks fit: aggressive long-term compounding
            if (inst.Id == InstrumentId.Stocks)
            {
                if (isGrowth && goal.HorizonMonths >= 60)
                {
                    goalFitBonus += 10m;
                    fitHighlight = "Direct equity portfolio for long-term compounding with zero expense ratio drag.";
                }
            }


            // Core passive index diversification bonus
            if (inst.Id == InstrumentId.IndexFund_Nifty500 || inst.Id == InstrumentId.IndexFund_Nifty50)
            {
                goalFitBonus += 10m;
                if (string.IsNullOrEmpty(fitHighlight))
                {
                    fitHighlight = "Broad-market low-cost passive index foundation with zero fund manager risk.";
                }
            }

            // Flexi-Cap multi-cap agility bonus for long horizons
            if (inst.Id == InstrumentId.FlexiCapFund && goal.HorizonMonths >= 60)
            {
                goalFitBonus += 8m;
                if (string.IsNullOrEmpty(fitHighlight))
                {
                    fitHighlight = "Unconstrained multi-cap strategy dynamically capturing market opportunities.";
                }
            }

            // High alpha bonus for mid/small caps on 7+ year goals
            if ((inst.Id == InstrumentId.MidCapFund || inst.Id == InstrumentId.SmallCapFund) && goal.HorizonMonths >= 84)
            {
                goalFitBonus += 8m;
                if (string.IsNullOrEmpty(fitHighlight))
                {
                    fitHighlight = "High-growth alpha engine capitalizing on India's expanding mid & small companies.";
                }
            }

            // ELSS tax bonus in Old Regime
            if (inst.Id == InstrumentId.ELSS && goal.TaxRegime == TaxRegime.Old)
            {
                goalFitBonus += 10m;
                if (string.IsNullOrEmpty(fitHighlight))
                {
                    fitHighlight = "Sec 80C tax deductible equity fund with shortest 3-year lock-in.";
                }
            }

            // Final score
            decimal finalScore = Math.Round(
                (wSafety * safetyScore) +
                (wLiquidity * liquidityScore) +
                (wReturn * returnScore) +
                (wFit * goalFitBonus),
                2);

            string rationale = $"{inst.Name} scores {finalScore:0.##}/100 " +
                               $"[Safety: {safetyScore:0}, Liquidity: {liquidityScore:0}, Post-Tax Return: {postTax:0.##}% (Score: {returnScore:0}), Goal Fit: +{goalFitBonus:0}].";

            string taxRationale = _taxCalculator.GenerateTaxRationale(
                inst, rule, goal.TaxRegime, goal.UserTaxSlabPercent, rate.RatePercent, postTax);

            scored.Add(new InstrumentRecommendation
            {
                Instrument = inst,
                NominalRate = rate.RatePercent,
                PostTaxRate = postTax,
                FitHighlight = string.IsNullOrEmpty(fitHighlight) ? inst.Description : fitHighlight,
                ScoreBreakdown = new ScoreBreakdown
                {
                    SafetyScore = safetyScore,
                    LiquidityScore = liquidityScore,
                    NominalReturn = rate.RatePercent,
                    PostTaxReturn = postTax,
                    ReturnScore = returnScore,
                    GoalFitBonus = goalFitBonus,
                    FinalScore = finalScore,
                    WeightSafety = wSafety,
                    WeightLiquidity = wLiquidity,
                    WeightReturn = wReturn,
                    WeightGoalFit = wFit,
                    Rationale = rationale,
                    TaxRationale = taxRationale
                }
            });
        }

        return scored;
    }

    private List<InstrumentRecommendation> SelectDiversifiedPortfolio(
        GoalContext goal,
        List<InstrumentRecommendation> scoredList)
    {
        int targetCount = 4;
        bool isGrowth = goal.RiskMode == RiskMode.Growth || goal.RiskMode == RiskMode.SafePlusGrowth;
        bool isBalanced = goal.RiskMode == RiskMode.Balanced;

        if (isGrowth && goal.HorizonMonths >= 84)
        {
            targetCount = 5; // allow 5 instruments for rich long-term multi-fund diversification
        }

        var sorted = scoredList.OrderByDescending(x => x.ScoreBreakdown.FinalScore).ToList();
        var selected = new List<InstrumentRecommendation>();

        if (goal.RiskMode == RiskMode.Safe || goal.GoalType == GoalType.EmergencyFund)
        {
            // Pure safe portfolio: take top safe/debt instruments
            foreach (var item in sorted)
            {
                if (!IsEquityOrHybrid(item.Instrument))
                {
                    selected.Add(item);
                    if (selected.Count == targetCount) break;
                }
            }
            return selected;
        }

        // In Balanced or Growth mode:
        // We ensure BOTH equity mutual funds AND safe debt anchors are present!
        int maxEquityFunds = isGrowth ? (targetCount >= 5 ? 3 : 2) : 2;
        int maxDebtFunds = targetCount - (isGrowth ? 2 : 1);

        int equityCount = 0;
        int debtCount = 0;

        // Categorized candidate picking:
        foreach (var item in sorted)
        {
            bool isEq = IsEquityOrHybrid(item.Instrument);
            if (isEq && equityCount < maxEquityFunds)
            {
                selected.Add(item);
                equityCount++;
            }
            else if (!isEq && debtCount < maxDebtFunds)
            {
                selected.Add(item);
                debtCount++;
            }

            if (selected.Count == targetCount) break;
        }

        // If still need slots, fill from remaining highest scoring
        if (selected.Count < targetCount)
        {
            foreach (var item in sorted)
            {
                if (!selected.Contains(item))
                {
                    selected.Add(item);
                    if (selected.Count == targetCount) break;
                }
            }
        }

        return selected.OrderByDescending(x => x.ScoreBreakdown.FinalScore).ToList();
    }

    private static decimal ComputeTargetEquityRatio(GoalContext goal)
    {
        if (goal.DesiredEquityPercent.HasValue)
        {
            return Math.Clamp(goal.DesiredEquityPercent.Value / 100m, 0m, 0.85m);
        }
        if (goal.RiskMode == RiskMode.Growth || goal.RiskMode == RiskMode.SafePlusGrowth)
        {
            return goal.HorizonMonths >= 120 ? 0.70m : 0.60m; // 60%–70% equity in Growth mode
        }
        if (goal.RiskMode == RiskMode.Balanced)
        {
            return 0.40m; // 40% equity/hybrids in Balanced mode
        }
        return 0m;
    }

    private void AllocateAndClamp(GoalContext goal, List<InstrumentRecommendation> instruments, decimal totalSip)
    {
        if (instruments.Count == 0 || totalSip <= 0) return;

        decimal targetEquityRatio = ComputeTargetEquityRatio(goal);
        var equityItems = instruments.Where(x => IsEquityOrHybrid(x.Instrument)).ToList();
        var debtItems = instruments.Where(x => !IsEquityOrHybrid(x.Instrument)).ToList();

        decimal targetEquitySip;
        decimal targetDebtSip;
        if (equityItems.Count == 0)
        {
            targetEquitySip = 0m;
            targetDebtSip = totalSip;
        }
        else if (debtItems.Count == 0)
        {
            targetEquitySip = totalSip;
            targetDebtSip = 0m;
        }
        else
        {
            targetEquitySip = targetEquityRatio > 0 ? Math.Round(totalSip * targetEquityRatio, 0) : 0m;
            targetDebtSip = totalSip - targetEquitySip;
        }

        var allocations = new Dictionary<InstrumentId, decimal>();

        // Distribute equity portion proportionally among equity instruments
        if (equityItems.Count > 0 && targetEquitySip > 0)
        {
            decimal totalEquityScore = equityItems.Sum(x => x.ScoreBreakdown.FinalScore);
            if (totalEquityScore <= 0) totalEquityScore = 1m;

            foreach (var item in equityItems)
            {
                decimal sip = Math.Round(targetEquitySip * (item.ScoreBreakdown.FinalScore / totalEquityScore), 0);
                allocations[item.Instrument.Id] = Math.Max(item.Instrument.MinMonthlyInvestment, sip);
            }
        }

        // Distribute debt portion proportionally among debt instruments with statutory caps
        if (debtItems.Count > 0 && targetDebtSip > 0)
        {
            decimal totalDebtScore = debtItems.Sum(x => x.ScoreBreakdown.FinalScore);
            if (totalDebtScore <= 0) totalDebtScore = 1m;

            foreach (var item in debtItems)
            {
                decimal propAmount = Math.Round(targetDebtSip * (item.ScoreBreakdown.FinalScore / totalDebtScore), 0);

                // Apply legal cap (PPF/SSY <= ₹12,500)
                if (item.Instrument.MaxMonthlyInvestment.HasValue && propAmount > item.Instrument.MaxMonthlyInvestment.Value)
                {
                    allocations[item.Instrument.Id] = item.Instrument.MaxMonthlyInvestment.Value;
                }
                else
                {
                    allocations[item.Instrument.Id] = propAmount;
                }
            }
        }

        // If some items were unallocated (fallback)
        foreach (var item in instruments)
        {
            if (!allocations.ContainsKey(item.Instrument.Id))
            {
                allocations[item.Instrument.Id] = item.Instrument.MinMonthlyInvestment;
            }
        }

        // Reconcile rounding differences so sum == totalSip
        decimal currentSum = allocations.Values.Sum();
        decimal diff = totalSip - currentSum;
        if (diff != 0 && instruments.Count > 0)
        {
            var targetItem = instruments.FirstOrDefault(x =>
                !x.Instrument.MaxMonthlyInvestment.HasValue ||
                (allocations[x.Instrument.Id] + diff <= x.Instrument.MaxMonthlyInvestment.Value)) ?? instruments[0];

            allocations[targetItem.Instrument.Id] += diff;
        }

        // Apply final numbers and percentage
        foreach (var item in instruments)
        {
            decimal monthly = allocations.TryGetValue(item.Instrument.Id, out var m) ? m : 0m;
            item.MonthlySipAmount = monthly;
            item.AllocationPercent = totalSip > 0 ? Math.Round((monthly / totalSip) * 100m, 1) : 0m;
        }
    }

    private void AllocateLumpSum(GoalContext goal, List<InstrumentRecommendation> instruments, decimal totalLumpSum)
    {
        if (instruments.Count == 0 || totalLumpSum <= 0) return;

        decimal targetEquityRatio = ComputeTargetEquityRatio(goal);
        var equityItems = instruments.Where(x => IsEquityOrHybrid(x.Instrument)).ToList();
        var debtItems = instruments.Where(x => !IsEquityOrHybrid(x.Instrument)).ToList();

        decimal targetEquityLumpSum;
        decimal targetDebtLumpSum;
        if (equityItems.Count == 0)
        {
            targetEquityLumpSum = 0m;
            targetDebtLumpSum = totalLumpSum;
        }
        else if (debtItems.Count == 0)
        {
            targetEquityLumpSum = totalLumpSum;
            targetDebtLumpSum = 0m;
        }
        else
        {
            targetEquityLumpSum = targetEquityRatio > 0 ? Math.Round(totalLumpSum * targetEquityRatio, 0) : 0m;
            targetDebtLumpSum = totalLumpSum - targetEquityLumpSum;
        }

        var allocations = new Dictionary<InstrumentId, decimal>();

        if (equityItems.Count > 0 && targetEquityLumpSum > 0)
        {
            decimal totalEquityScore = equityItems.Sum(x => x.ScoreBreakdown.FinalScore);
            if (totalEquityScore <= 0) totalEquityScore = 1m;

            foreach (var item in equityItems)
            {
                decimal amount = Math.Round(targetEquityLumpSum * (item.ScoreBreakdown.FinalScore / totalEquityScore), 0);
                allocations[item.Instrument.Id] = amount;
            }
        }

        if (debtItems.Count > 0 && targetDebtLumpSum > 0)
        {
            decimal totalDebtScore = debtItems.Sum(x => x.ScoreBreakdown.FinalScore);
            if (totalDebtScore <= 0) totalDebtScore = 1m;

            foreach (var item in debtItems)
            {
                decimal amount = Math.Round(targetDebtLumpSum * (item.ScoreBreakdown.FinalScore / totalDebtScore), 0);

                // Small savings annual deposit ceiling (PPF/SSY <= ₹1.5 Lakhs)
                if ((item.Instrument.Id == InstrumentId.PPF || item.Instrument.Id == InstrumentId.SukanyaSamriddhi) && amount > 150000m)
                {
                    allocations[item.Instrument.Id] = 150000m;
                }
                else
                {
                    allocations[item.Instrument.Id] = amount;
                }
            }
        }

        // Reconcile rounding differences
        decimal allocatedSum = allocations.Values.Sum();
        decimal diff = totalLumpSum - allocatedSum;
        if (diff != 0 && instruments.Count > 0)
        {
            var uncapped = instruments.FirstOrDefault(x =>
                x.Instrument.Id != InstrumentId.PPF && x.Instrument.Id != InstrumentId.SukanyaSamriddhi) ?? instruments[0];

            if (allocations.ContainsKey(uncapped.Instrument.Id))
            {
                allocations[uncapped.Instrument.Id] += diff;
            }
            else
            {
                allocations[uncapped.Instrument.Id] = diff;
            }
        }

        foreach (var item in instruments)
        {
            decimal amt = allocations.TryGetValue(item.Instrument.Id, out var a) ? a : 0m;
            item.LumpSumAmount = amt;

            // Future value: A = P * (1 + r/12)^n
            double r = (double)(item.NominalRate / 100m) / 12.0;
            double fv = (double)amt * Math.Pow(1.0 + r, goal.HorizonMonths);
            item.LumpSumFutureValue = Math.Round((decimal)fv, 0);
        }
    }
}

