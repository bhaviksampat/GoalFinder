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

        // Estimated Current Compounded Value
        decimal estimatedValue = entity.InvestedAmount;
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
            _ => category.ToString()
        };
    }
}
