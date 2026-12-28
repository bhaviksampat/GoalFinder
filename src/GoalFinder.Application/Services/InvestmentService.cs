using GoalFinder.Application.DTOs;
using GoalFinder.Application.Interfaces;
using GoalFinder.Domain.Entities;
using GoalFinder.Domain.Enums;
using GoalFinder.Domain.Services;

namespace GoalFinder.Application.Services;

public class InvestmentService : IInvestmentService
{
    private readonly IInvestmentRepository _investmentRepository;
    private readonly IRateRepository _rateRepository;
    private readonly SipCalculator _sipCalculator;

    public InvestmentService(
        IInvestmentRepository investmentRepository,
        IRateRepository rateRepository,
        SipCalculator sipCalculator)
    {
        _investmentRepository = investmentRepository;
        _rateRepository = rateRepository;
        _sipCalculator = sipCalculator;
    }

    public async Task<IReadOnlyList<InvestmentResponseDto>> GetAllAsync(
        string? userName = null,
        GoalType? goalTag = null,
        InvestmentStatus? status = null,
        CancellationToken ct = default)
    {
        var all = await _investmentRepository.GetAllAsync(ct);
        var instruments = (await _rateRepository.GetAllInstrumentsAsync(ct)).ToDictionary(i => i.Id);
        var rates = await _rateRepository.GetActiveRatesAsync(ct);

        var query = all.AsEnumerable();

        if (!string.IsNullOrWhiteSpace(userName))
        {
            query = query.Where(i => i.UserName.Equals(userName.Trim(), StringComparison.OrdinalIgnoreCase));
        }

        if (goalTag.HasValue)
        {
            query = query.Where(i => i.GoalTag == goalTag.Value);
        }

        if (status.HasValue)
        {
            query = query.Where(i => i.Status == status.Value);
        }

        return query
            .OrderByDescending(i => i.CreatedAt)
            .Select(i => MapToResponseDto(i, instruments, rates))
            .ToList();
    }

    public async Task<InvestmentResponseDto?> GetByIdAsync(Guid id, CancellationToken ct = default)
    {
        var item = await _investmentRepository.GetByIdAsync(id, ct);
        if (item == null) return null;

        var instruments = (await _rateRepository.GetAllInstrumentsAsync(ct)).ToDictionary(i => i.Id);
        var rates = await _rateRepository.GetActiveRatesAsync(ct);

        return MapToResponseDto(item, instruments, rates);
    }

    public async Task<InvestmentDashboardDto> GetDashboardAsync(CancellationToken ct = default)
    {
        var all = await _investmentRepository.GetAllAsync(ct);
        var instruments = (await _rateRepository.GetAllInstrumentsAsync(ct)).ToDictionary(i => i.Id);
        var rates = await _rateRepository.GetActiveRatesAsync(ct);

        var dtos = all.Select(i => MapToResponseDto(i, instruments, rates)).ToList();
        var active = dtos.Where(i => i.Status == InvestmentStatus.Active).ToList();

        decimal totalInvested = active.Sum(i => i.InvestedAmount);
        decimal totalEstimated = active.Sum(i => i.EstimatedCurrentValue);
        decimal totalMonthlySip = active.Where(i => i.MonthlySipAmount.HasValue).Sum(i => i.MonthlySipAmount!.Value);
        int activeCount = active.Count;
        int maturing1Year = active.Count(i => i.MaturityUrgency == "UrgentUnder1Year");
        int uniqueUsers = active.Select(i => i.UserName.Trim().ToLowerInvariant()).Distinct().Count();

        // 1. By Goal Breakdown
        var byGoal = active
            .GroupBy(i => i.GoalTag)
            .Select(g => new InvestmentGoalSliceDto
            {
                GoalTag = g.Key,
                GoalName = FormatGoalName(g.Key),
                TotalInvested = g.Sum(x => x.InvestedAmount),
                Percentage = totalInvested > 0 ? Math.Round((g.Sum(x => x.InvestedAmount) / totalInvested) * 100m, 1) : 0,
                Count = g.Count()
            })
            .OrderByDescending(x => x.TotalInvested)
            .ToList();

        // 2. By Category Breakdown
        var byCategory = active
            .GroupBy(i => i.Category)
            .Select(g => new InvestmentCategorySliceDto
            {
                Category = g.Key,
                CategoryName = FormatCategoryName(g.Key),
                TotalInvested = g.Sum(x => x.InvestedAmount),
                Percentage = totalInvested > 0 ? Math.Round((g.Sum(x => x.InvestedAmount) / totalInvested) * 100m, 1) : 0,
                Count = g.Count()
            })
            .OrderByDescending(x => x.TotalInvested)
            .ToList();

        // 3. By User Breakdown
        var byUser = active
            .GroupBy(i => i.UserName.Trim(), StringComparer.OrdinalIgnoreCase)
            .Select(g =>
            {
                var topGoal = g.GroupBy(x => x.GoalTag).OrderByDescending(gx => gx.Sum(x => x.InvestedAmount)).FirstOrDefault();
                return new InvestmentUserSliceDto
                {
                    UserName = g.Key,
                    TotalInvested = g.Sum(x => x.InvestedAmount),
                    TotalEstimatedValue = g.Sum(x => x.EstimatedCurrentValue),
                    InvestmentCount = g.Count(),
                    TopGoalName = topGoal != null ? FormatGoalName(topGoal.Key) : "General"
                };
            })
            .OrderByDescending(x => x.TotalInvested)
            .ToList();

        // 4. Maturity Timeline (items with maturity date, ordered by urgency / date)
        var timeline = active
            .Where(i => i.MaturityDate.HasValue)
            .OrderBy(i => i.MaturityDate!.Value)
            .Select(i => new InvestmentMaturityTimelineItemDto
            {
                Id = i.Id,
                UserName = i.UserName,
                InstrumentName = i.InstrumentName,
                Platform = i.Platform,
                GoalName = i.GoalName,
                InvestedAmount = i.InvestedAmount,
                QuantityInGrams = i.QuantityInGrams,
                CurrentPricePerGram = i.CurrentPricePerGram,
                StartDate = i.StartDate,
                MaturityDate = i.MaturityDate,
                DaysRemaining = i.DaysUntilMaturity,
                Urgency = i.MaturityUrgency,
                Notes = i.Notes
            })
            .ToList();

        return new InvestmentDashboardDto
        {
            TotalInvested = totalInvested,
            TotalEstimatedValue = totalEstimated,
            TotalMonthlySip = totalMonthlySip,
            TotalActiveInvestments = activeCount,
            MaturingWithin1YearCount = maturing1Year,
            UniqueUsersCount = uniqueUsers,
            ByGoal = byGoal,
            ByCategory = byCategory,
            ByUser = byUser,
            MaturityTimeline = timeline
        };
    }

    public async Task<InvestmentResponseDto> CreateAsync(CreateInvestmentDto dto, CancellationToken ct = default)
    {
        var entity = new UserInvestment
        {
            Id = Guid.NewGuid(),
            UserName = dto.UserName.Trim(),
            InstrumentType = dto.InstrumentType,
            Platform = dto.Platform.Trim(),
            InvestedAmount = dto.InvestedAmount,
            MonthlySipAmount = dto.MonthlySipAmount,
            QuantityInGrams = dto.QuantityInGrams,
            CurrentPricePerGram = dto.CurrentPricePerGram,
            StartDate = dto.StartDate,
            MaturityDate = dto.MaturityDate,
            GoalTag = dto.GoalTag,
            Notes = dto.Notes.Trim(),
            Status = dto.Status,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        var created = await _investmentRepository.CreateAsync(entity, ct);
        var instruments = (await _rateRepository.GetAllInstrumentsAsync(ct)).ToDictionary(i => i.Id);
        var rates = await _rateRepository.GetActiveRatesAsync(ct);

        return MapToResponseDto(created, instruments, rates);
    }

    public async Task<InvestmentResponseDto?> UpdateAsync(Guid id, UpdateInvestmentDto dto, CancellationToken ct = default)
    {
        var existing = await _investmentRepository.GetByIdAsync(id, ct);
        if (existing == null) return null;

        existing.UserName = dto.UserName.Trim();
        existing.InstrumentType = dto.InstrumentType;
        existing.Platform = dto.Platform.Trim();
        existing.InvestedAmount = dto.InvestedAmount;
        existing.MonthlySipAmount = dto.MonthlySipAmount;
        existing.QuantityInGrams = dto.QuantityInGrams;
        existing.CurrentPricePerGram = dto.CurrentPricePerGram;
        existing.StartDate = dto.StartDate;
        existing.MaturityDate = dto.MaturityDate;
        existing.GoalTag = dto.GoalTag;
        existing.Notes = dto.Notes.Trim();
        existing.Status = dto.Status;
        existing.UpdatedAt = DateTime.UtcNow;

        var updated = await _investmentRepository.UpdateAsync(existing, ct);
        if (updated == null) return null;

        var instruments = (await _rateRepository.GetAllInstrumentsAsync(ct)).ToDictionary(i => i.Id);
        var rates = await _rateRepository.GetActiveRatesAsync(ct);

        return MapToResponseDto(updated, instruments, rates);
    }

    public Task<bool> DeleteAsync(Guid id, CancellationToken ct = default)
    {
        return _investmentRepository.DeleteAsync(id, ct);
    }

    public async Task<BreakAdvisorResponseDto> AnalyzeBreakOrderAsync(
        BreakAdvisorRequestDto request,
        CancellationToken ct = default)
    {
        IReadOnlyList<UserInvestment> all = request.Holdings != null
            ? request.Holdings.Select(h => new UserInvestment
            {
                Id = Guid.NewGuid(),
                UserName = h.UserName.Trim(),
                InstrumentType = h.InstrumentType,
                Platform = h.Platform.Trim(),
                InvestedAmount = h.InvestedAmount,
                MonthlySipAmount = h.MonthlySipAmount,
                QuantityInGrams = h.QuantityInGrams,
                CurrentPricePerGram = h.CurrentPricePerGram,
                StartDate = h.StartDate,
                MaturityDate = h.MaturityDate,
                GoalTag = h.GoalTag,
                Notes = h.Notes.Trim(),
                Status = h.Status,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            }).ToList()
            : await _investmentRepository.GetAllAsync(ct);

        var instruments = (await _rateRepository.GetAllInstrumentsAsync(ct)).ToDictionary(i => i.Id);
        var rates = await _rateRepository.GetActiveRatesAsync(ct);
        var taxRules = await _rateRepository.GetActiveTaxRulesAsync(ct);

        var candidates = all
            .Where(i => i.Status == InvestmentStatus.Active || i.Status == InvestmentStatus.Matured);

        if (!string.IsNullOrWhiteSpace(request.UserName) &&
            !request.UserName.Trim().Equals("All", StringComparison.OrdinalIgnoreCase))
        {
            string targetUser = request.UserName.Trim();
            candidates = candidates.Where(i => i.UserName.Equals(targetUser, StringComparison.OrdinalIgnoreCase));
        }

        var evaluated = candidates
            .Select(entity =>
            {
                var dto = MapToResponseDto(entity, instruments, rates);
                instruments.TryGetValue(entity.InstrumentType, out var inst);
                taxRules.TryGetValue(entity.InstrumentType, out var taxRule);
                return EvaluateHoldingForLiquidation(entity, dto, inst, taxRule);
            })
            .OrderBy(x => x.IsStatutorilyLocked)
            .ThenBy(x => x.ProtectedByUserNote)
            .ThenByDescending(x => x.BreakScore)
            .ThenByDescending(x => x.Investment.EstimatedCurrentValue)
            .ToList();

        decimal totalSafelyAvailable = evaluated
            .Where(x => !x.IsStatutorilyLocked && !x.ProtectedByUserNote)
            .Sum(x => x.Investment.EstimatedCurrentValue);

        decimal remainingNeeded = Math.Max(0m, request.AmountNeeded);
        var selectedParts = new List<string>();

        for (int i = 0; i < evaluated.Count; i++)
        {
            var item = evaluated[i];
            item.Rank = i + 1;

            if (remainingNeeded > 0m && !item.IsStatutorilyLocked && !item.ProtectedByUserNote)
            {
                decimal available = Math.Max(0m, item.Investment.EstimatedCurrentValue);
                if (available > 0m)
                {
                    decimal take = Math.Min(remainingNeeded, available);
                    item.SuggestedWithdrawalAmount = Math.Round(take, 0);
                    remainingNeeded = Math.Max(0m, remainingNeeded - take);
                    selectedParts.Add(
                        $"{item.Investment.UserName}'s {item.Investment.InstrumentName} (₹{item.SuggestedWithdrawalAmount:N0})");
                }
            }
        }

        decimal shortfall = Math.Round(remainingNeeded, 0);
        string summary;
        if (evaluated.Count == 0)
        {
            summary = "No active or matured holdings found to evaluate.";
        }
        else if (shortfall <= 0m)
        {
            summary = $"Full amount can be raised cleanly without touching locked or note-protected funds via: {string.Join(" + ", selectedParts)}.";
        }
        else if (selectedParts.Count > 0)
        {
            summary = $"Up to ₹{totalSafelyAvailable:N0} available cleanly via {string.Join(" + ", selectedParts)}; remaining ₹{shortfall:N0} would require breaking locked/protected holdings.";
        }
        else
        {
            summary = $"All ₹{request.AmountNeeded:N0} faces statutory lock-in or explicit 'Do Not Break' protection rules.";
        }

        return new BreakAdvisorResponseDto
        {
            AmountNeeded = request.AmountNeeded,
            TotalSafelyAvailable = Math.Round(totalSafelyAvailable, 0),
            ShortfallAmount = shortfall,
            SuggestedPlanSummary = summary,
            RankedHoldings = evaluated
        };
    }

    private static BreakAdvisorItemDto EvaluateHoldingForLiquidation(
        UserInvestment entity,
        InvestmentResponseDto dto,
        Instrument? instrument,
        TaxRule? taxRule)
    {
        int score = 40;
        var reasons = new List<string>();
        bool isLocked = false;
        bool protectedByNote = false;
        var today = DateTime.UtcNow.Date;
        double monthsHeld = Math.Max(0, (today - entity.StartDate.Date).TotalDays / 30.4375);

        // 1. Maturity & Open-Ended Liquidity
        bool isMatured = entity.Status == InvestmentStatus.Matured ||
                         (entity.MaturityDate.HasValue && entity.MaturityDate.Value.Date <= today);
        if (isMatured)
        {
            score += 40;
            reasons.Add("Already matured — ideal to redeem first with zero premature exit friction.");
        }
        else if ((instrument?.LockInMonths ?? 0) == 0 && !entity.MaturityDate.HasValue)
        {
            score += 25;
            reasons.Add("Open-ended holding with zero lock-in.");
        }
        else
        {
            score += 5;
            if (entity.MaturityDate.HasValue)
            {
                reasons.Add($"Pending target maturity ({entity.MaturityDate.Value:MMM yyyy}).");
            }
        }

        // 2. Statutory Lock-In Check (when not already matured)
        int lockInMonths = instrument?.LockInMonths ?? 0;
        if (!isMatured && lockInMonths > 0 && monthsHeld < lockInMonths)
        {
            int? partialMonths = instrument?.PartialWithdrawalMonths;
            if (!partialMonths.HasValue || monthsHeld < partialMonths.Value)
            {
                isLocked = true;
                score -= 50;
                int remMonths = Math.Max(1, (int)Math.Ceiling(lockInMonths - monthsHeld));
                reasons.Add($"Under statutory lock-in (~{remMonths} months remaining).");
            }
            else
            {
                score -= 10;
                reasons.Add("Partial withdrawal window open, though full statutory lock-in is ongoing.");
            }
        }

        // 3. Goal Purpose & Explicit User Note Guard
        switch (entity.GoalTag)
        {
            case GoalType.EmergencyFund:
                score += 18;
                reasons.Add("Tagged as Emergency Fund — explicitly built for urgent cash needs.");
                break;
            case GoalType.GeneralWealth:
                score += 12;
                reasons.Add("General Wealth corpus — flexible to tap without derailing fixed milestones.");
                break;
            case GoalType.ShortPurchase:
                score += 8;
                break;
            case GoalType.MediumGoal:
                score += 4;
                break;
            case GoalType.HousePurchase:
                score -= 6;
                reasons.Add("Earmarked for long-term House Purchase goal.");
                break;
            case GoalType.ChildEducationMarriage:
                score -= 15;
                reasons.Add("Critical Child Education/Marriage goal — preserve if alternatives exist.");
                break;
            case GoalType.Retirement:
                score -= 20;
                reasons.Add("Core Retirement corpus — breaking permanently hurts compounding.");
                break;
        }

        string lowerNotes = (entity.Notes ?? string.Empty).ToLowerInvariant();
        if (lowerNotes.Contains("do not break") ||
            lowerNotes.Contains("don't break") ||
            lowerNotes.Contains("never break") ||
            lowerNotes.Contains("not break") ||
            lowerNotes.Contains("locked"))
        {
            protectedByNote = true;
            score -= 35;
            reasons.Add("Protected by your explicit note warning not to break.");
        }

        // 4. Tax & Exit Penalty Impact
        string taxPenaltyImpact = "Standard taxation on realized gains.";
        if (entity.InstrumentType is InstrumentId.LiquidFund or InstrumentId.SavingsAccount or InstrumentId.ArbitrageFund)
        {
            score += 15;
            taxPenaltyImpact = entity.InstrumentType == InstrumentId.ArbitrageFund
                ? "Zero lock-in; equity tax treatment (20% STCG <=12m / 12.5% LTCG >12m)."
                : "Instant liquidity with negligible exit friction.";
            reasons.Add("Low exit friction and high liquidity.");
        }
        else if (taxRule?.TreatmentType == TaxTreatmentType.EEE)
        {
            score -= 20;
            taxPenaltyImpact = "Sacrifices rare Tax-Free (EEE) sovereign compounding.";
            reasons.Add("Tax-free EEE sovereign instrument — keep intact if possible.");
        }
        else if (entity.InstrumentType == InstrumentId.PhysicalGold)
        {
            score -= 8;
            taxPenaltyImpact = "Physical sale may incur making-charge/spread loss; LTCG 12.5% (>24m) or slab STCG.";
            reasons.Add("Physical gold carries spread/making-charge friction on liquidation.");
        }
        else if (!isMatured && entity.InstrumentType is InstrumentId.BankFD or InstrumentId.RecurringDeposit)
        {
            score -= 6;
            taxPenaltyImpact = "Early FD/RD closure typically incurs 0.5%–1.0% interest penalty; interest taxed at slab.";
            reasons.Add("Unmatured FD/RD incurs premature closure interest penalty.");
        }
        else if (taxRule?.TreatmentType == TaxTreatmentType.EquityCapitalGains)
        {
            if (monthsHeld <= 12)
            {
                score -= 8;
                taxPenaltyImpact = "Held <= 12 months: gains taxed at 20% STCG (instead of 12.5% LTCG).";
                reasons.Add("Short-term holding (<=12m) triggers higher 20% STCG tax.");
            }
            else
            {
                taxPenaltyImpact = "LTCG 12.5% above ₹1.25L annual equity exemption.";
            }
        }
        else if (isMatured)
        {
            taxPenaltyImpact = "Matured holding — ₹0 premature break penalty.";
        }

        int finalScore = Math.Clamp(score, 0, 100);
        string tier;
        if (isLocked || protectedByNote || finalScore < 25)
        {
            tier = "LockedOrProtected";
        }
        else if (finalScore >= 70)
        {
            tier = "BreakFirst";
        }
        else if (finalScore >= 50)
        {
            tier = "SecondaryOption";
        }
        else
        {
            tier = "BreakWithCaution";
        }

        return new BreakAdvisorItemDto
        {
            Investment = dto,
            BreakScore = finalScore,
            Tier = tier,
            IsStatutorilyLocked = isLocked,
            ProtectedByUserNote = protectedByNote,
            SuggestedWithdrawalAmount = 0m,
            PenaltyAndTaxImpact = taxPenaltyImpact,
            Reasons = reasons
        };
    }

    private InvestmentResponseDto MapToResponseDto(
        UserInvestment entity,
        IReadOnlyDictionary<InstrumentId, Instrument> instruments,
        IReadOnlyDictionary<InstrumentId, EffectiveRate> rates)
    {
        instruments.TryGetValue(entity.InstrumentType, out var instrument);
        rates.TryGetValue(entity.InstrumentType, out var rate);

        decimal ratePercent = rate?.RatePercent ?? 7.0m;
        string instrumentName = instrument?.Name ?? entity.InstrumentType.ToString();
        var category = instrument?.Category ?? InstrumentCategory.GovernmentSavings;

        // Days until maturity & urgency
        int? daysUntilMaturity = null;
        string urgency = "NoMaturityDate";

        if (entity.Status == InvestmentStatus.Matured)
        {
            urgency = "Matured";
        }
        else if (entity.Status == InvestmentStatus.Broken)
        {
            urgency = "Broken";
        }
        else if (entity.MaturityDate.HasValue)
        {
            daysUntilMaturity = (int)Math.Round((entity.MaturityDate.Value.Date - DateTime.UtcNow.Date).TotalDays);
            if (daysUntilMaturity <= 0)
            {
                urgency = "Matured";
            }
            else if (daysUntilMaturity <= 365)
            {
                urgency = "UrgentUnder1Year";
            }
            else if (daysUntilMaturity <= 365 * 3)
            {
                urgency = "MediumTerm";
            }
            else
            {
                urgency = "LongTerm";
            }
        }

        // Estimated Current Value: Physical Gold uses direct grams * current market rate if provided
        decimal estimatedValue = entity.InvestedAmount;
        if (entity.InstrumentType == InstrumentId.PhysicalGold &&
            entity.QuantityInGrams.HasValue && entity.QuantityInGrams.Value > 0 &&
            entity.CurrentPricePerGram.HasValue && entity.CurrentPricePerGram.Value > 0)
        {
            estimatedValue = Math.Round(entity.QuantityInGrams.Value * entity.CurrentPricePerGram.Value, 0);
        }
        else
        {
            double daysElapsed = Math.Max(0, (DateTime.UtcNow.Date - entity.StartDate.Date).TotalDays);
            double yearsElapsed = daysElapsed / 365.25;

            if (yearsElapsed > 0.05 && ratePercent > 0)
            {
                if (entity.MonthlySipAmount.HasValue && entity.MonthlySipAmount.Value > 0)
                {
                    int monthsElapsed = (int)Math.Round(yearsElapsed * 12.0);
                    if (monthsElapsed > 0)
                    {
                        decimal sipFv = _sipCalculator.CalculateFutureValue(entity.MonthlySipAmount.Value, ratePercent, monthsElapsed);
                        estimatedValue = Math.Round(sipFv, 0);
                    }
                }
                else
                {
                    // Compound lump sum: A = P * (1 + r)^t
                    double r = (double)(ratePercent / 100m);
                    double fv = (double)entity.InvestedAmount * Math.Pow(1.0 + r, yearsElapsed);
                    estimatedValue = Math.Round((decimal)fv, 0);
                }
            }
        }

        decimal gainLoss = estimatedValue - entity.InvestedAmount;

        return new InvestmentResponseDto
        {
            Id = entity.Id,
            UserName = entity.UserName,
            InstrumentType = entity.InstrumentType,
            InstrumentName = instrumentName,
            Category = category,
            CategoryName = FormatCategoryName(category),
            Platform = entity.Platform,
            InvestedAmount = entity.InvestedAmount,
            MonthlySipAmount = entity.MonthlySipAmount,
            QuantityInGrams = entity.QuantityInGrams,
            CurrentPricePerGram = entity.CurrentPricePerGram,
            StartDate = entity.StartDate,
            MaturityDate = entity.MaturityDate,
            GoalTag = entity.GoalTag,
            GoalName = FormatGoalName(entity.GoalTag),
            Notes = entity.Notes,
            Status = entity.Status,
            CreatedAt = entity.CreatedAt,
            UpdatedAt = entity.UpdatedAt,
            DaysUntilMaturity = daysUntilMaturity,
            MaturityUrgency = urgency,
            EstimatedCurrentValue = estimatedValue,
            EstimatedGainLoss = gainLoss,
            EstimatedRatePercent = ratePercent
        };
    }

    private static string FormatGoalName(GoalType goal)
    {
        return goal switch
        {
            GoalType.EmergencyFund => "Emergency Fund",
            GoalType.ShortPurchase => "Short Purchase (< 3 yrs)",
            GoalType.MediumGoal => "Medium Goal (3–7 yrs)",
            GoalType.ChildEducationMarriage => "Child Education / Marriage",
            GoalType.HousePurchase => "House Purchase",
            GoalType.Retirement => "Retirement Corpus",
            GoalType.GeneralWealth => "General Wealth Creation",
            _ => goal.ToString()
        };
    }

    private static string FormatCategoryName(InstrumentCategory category)
    {
        return category switch
        {
            InstrumentCategory.GovernmentSavings => "Government / Small Savings",
            InstrumentCategory.BankDeposits => "Bank Term Deposits",
            InstrumentCategory.DebtMutualFunds => "Debt Mutual Funds",
            InstrumentCategory.EquityGrowth => "Equity Mutual Funds (Index & Large)",
            InstrumentCategory.EquityMidSmallCap => "Equity Mutual Funds (Mid / Small Cap)",
            InstrumentCategory.HybridFunds => "Hybrid Mutual Funds",
            InstrumentCategory.Gold => "Gold & Precious Metals",
            InstrumentCategory.Alternates => "Alternates & Real Estate",
            InstrumentCategory.Stocks => "Stocks",
            InstrumentCategory.MutualFunds => "Mutual Funds",
            InstrumentCategory.PhysicalGold => "Physical Gold",
            _ => category.ToString()
        };
    }
}
