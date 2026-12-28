using GoalFinder.Application.Common;
using GoalFinder.Application.DTOs;
using GoalFinder.Application.Interfaces;
using GoalFinder.Domain.Entities;
using GoalFinder.Domain.Enums;
using GoalFinder.Domain.Models;
using GoalFinder.Domain.Services;

namespace GoalFinder.Application.Services;

public class RecommendationService : IRecommendationService
{
    private readonly IRateRepository _rateRepository;
    private readonly RecommendationEngine _recommendationEngine;

    public RecommendationService(
        IRateRepository rateRepository,
        RecommendationEngine recommendationEngine)
    {
        _rateRepository = rateRepository;
        _recommendationEngine = recommendationEngine;
    }

    public async Task<RecommendationResult> GetRecommendationsAsync(GoalContext context, CancellationToken ct = default)
    {
        // If target date is provided, calculate months from current date
        if (context.TargetDate.HasValue)
        {
            var now = DateTime.UtcNow;
            int months = ((context.TargetDate.Value.Year - now.Year) * 12) + context.TargetDate.Value.Month - now.Month;
            context.HorizonMonths = Math.Max(1, months);
        }

        var instruments = await _rateRepository.GetAllInstrumentsAsync(ct);
        var serverRates = await _rateRepository.GetActiveRatesAsync(ct);
        var rates = MergeRatesWithOverrides(serverRates, context.CustomRates);
        var taxRules = await _rateRepository.GetActiveTaxRulesAsync(ct);

        var result = _recommendationEngine.GenerateRecommendations(context, instruments, rates, taxRules);

        result.RatesQuarterTag = await _rateRepository.GetQuarterTagAsync(ct);
        result.RatesLastVerified = await _rateRepository.GetFreshnessInfoAsync(ct);

        return result;
    }

    public Task<IReadOnlyList<GoalPreset>> GetPresetsAsync(CancellationToken ct = default)
    {
        return Task.FromResult<IReadOnlyList<GoalPreset>>(GoalPresetsCatalog.All);
    }

    public async Task<ScenarioComparisonResponseDto> GetHorizonScenariosAsync(ScenarioRequestDto request, CancellationToken ct = default)
    {
        var preset = GoalPresetsCatalog.All.FirstOrDefault(p => p.Type == request.GoalType) 
                     ?? GoalPresetsCatalog.All[0];

        int recommendedMonths = preset.DefaultHorizonMonths;
        int conservativeMonths;
        int relaxedMonths;

        if (preset.Type == GoalType.EmergencyFund)
        {
            conservativeMonths = 3;
            recommendedMonths = 6;
            relaxedMonths = 12;
        }
        else
        {
            conservativeMonths = Math.Max(preset.MinHorizonMonths, (int)Math.Round((preset.DefaultHorizonMonths * 0.6) / 6.0) * 6);
            if (conservativeMonths >= recommendedMonths)
            {
                conservativeMonths = preset.MinHorizonMonths;
            }

            relaxedMonths = Math.Min(preset.MaxHorizonMonths, (int)Math.Round((preset.DefaultHorizonMonths * 1.5) / 12.0) * 12);
            if (relaxedMonths <= recommendedMonths)
            {
                relaxedMonths = preset.MaxHorizonMonths;
            }

            // If user specified child's age for ChildEducationMarriage, calibrate
            if (request.GoalType == GoalType.ChildEducationMarriage && request.ChildCurrentAge.HasValue && request.ChildCurrentAge.Value < 18)
            {
                int toAge18 = (18 - request.ChildCurrentAge.Value) * 12;
                recommendedMonths = Math.Clamp(toAge18, preset.MinHorizonMonths, preset.MaxHorizonMonths);
                conservativeMonths = Math.Max(preset.MinHorizonMonths, recommendedMonths - 36);
                relaxedMonths = Math.Min(preset.MaxHorizonMonths, recommendedMonths + 36);
            }
        }

        var instruments = await _rateRepository.GetAllInstrumentsAsync(ct);
        var serverRates = await _rateRepository.GetActiveRatesAsync(ct);
        var customRates = request.CustomRates?.Select(u => new EffectiveRate
        {
            InstrumentId = u.InstrumentId,
            RatePercent = Math.Clamp(u.RatePercent, 0m, 50m),
            Compounding = u.Compounding,
            Source = u.Source,
            Origin = u.Origin ?? RateOrigin.Manual,
            OriginNote = u.OriginNote ?? "Custom rate override (browser-local)"
        }).ToList();
        var rates = MergeRatesWithOverrides(serverRates, customRates);
        var taxRules = await _rateRepository.GetActiveTaxRulesAsync(ct);

        var scenarioConfigs = new[]
        {
            new
            {
                Key = "conservative",
                Label = "Aggressive Saving (Shorter Timeline)",
                Description = "Achieve your goal sooner with higher monthly contributions and greater capital safety.",
                Horizon = conservativeMonths,
                RiskMode = DetermineRiskMode(preset, conservativeMonths, isConservativeScenario: true)
            },
            new
            {
                Key = "recommended",
                Label = "Balanced (Recommended Timeline)",
                Description = "Optimally balances monthly SIP affordability with risk-adjusted compounding.",
                Horizon = recommendedMonths,
                RiskMode = DetermineRiskMode(preset, recommendedMonths, isConservativeScenario: false)
            },
            new
            {
                Key = "relaxed",
                Label = "Relaxed (Longer Timeline with Growth)",
                Description = "Lowest monthly outlay by letting equity and market compounding do more heavy lifting.",
                Horizon = relaxedMonths,
                RiskMode = DetermineRiskMode(preset, relaxedMonths, isConservativeScenario: false)
            }
        };

        var scenarios = new List<ScenarioResultDto>();

        foreach (var sc in scenarioConfigs)
        {
            var ctx = new GoalContext
            {
                GoalType = request.GoalType,
                TargetAmount = request.TargetAmount,
                AdjustForInflation = request.AdjustForInflation,
                InflationRatePercent = request.InflationRatePercent,
                HorizonMonths = sc.Horizon,
                RiskMode = sc.RiskMode,
                TaxRegime = request.TaxRegime,
                UserTaxSlabPercent = request.UserTaxSlabPercent,
                CurrentSavings = request.CurrentSavings,
                HasDaughterUnder10 = request.HasDaughterUnder10,
                ChildCurrentAge = request.ChildCurrentAge,
                IsSeniorCitizen = request.IsSeniorCitizen,
                IsSalaried = request.IsSalaried
            };

            var recResult = _recommendationEngine.GenerateRecommendations(ctx, instruments, rates, taxRules);

            scenarios.Add(new ScenarioResultDto
            {
                ScenarioKey = sc.Key,
                Label = sc.Label,
                Description = sc.Description,
                HorizonMonths = sc.Horizon,
                RiskMode = sc.RiskMode,
                RequiredMonthlySip = recResult.RequiredMonthlySip,
                TodaysValueTargetAmount = recResult.TodaysValueTargetAmount,
                EffectiveFutureTargetAmount = recResult.TargetAmount,
                BlendedAnnualReturn = recResult.BlendedAnnualReturn,
                BlendedPostTaxReturn = recResult.BlendedPostTaxReturn,
                TotalEquityPercent = recResult.TotalEquityPercent,
                TotalDebtPercent = recResult.TotalDebtPercent,
                TopInstruments = recResult.Recommendations.Select(x => x.Instrument.Name).Take(3).ToList()
            });
        }

        return new ScenarioComparisonResponseDto
        {
            Scenarios = scenarios,
            InferredGoalGuidance = preset.Notes,
            TargetAmount = request.TargetAmount,
            GoalType = request.GoalType
        };
    }

    private static RiskMode DetermineRiskMode(GoalPreset preset, int horizonMonths, bool isConservativeScenario)
    {
        if (preset.Type == GoalType.EmergencyFund || !preset.AllowsGrowth)
        {
            return RiskMode.Safe;
        }

        if (horizonMonths < 36)
        {
            return RiskMode.Safe;
        }

        if (horizonMonths < 60)
        {
            return RiskMode.Balanced;
        }

        // 60+ months
        return isConservativeScenario ? RiskMode.Balanced : RiskMode.Growth;
    }

    /// <summary>
    /// Creates a request-scoped copy of server benchmark rates with per-user browser overrides applied,
    /// leaving the shared repository state untouched.
    /// </summary>
    private static IReadOnlyDictionary<InstrumentId, EffectiveRate> MergeRatesWithOverrides(
        IReadOnlyDictionary<InstrumentId, EffectiveRate> serverRates,
        IReadOnlyList<EffectiveRate>? customRates)
    {
        if (customRates is null || customRates.Count == 0)
        {
            return serverRates;
        }

        var merged = new Dictionary<InstrumentId, EffectiveRate>(serverRates.Count);
        foreach (var kvp in serverRates)
        {
            merged[kvp.Key] = kvp.Value;
        }

        foreach (var custom in customRates)
        {
            merged.TryGetValue(custom.InstrumentId, out var existing);
            merged[custom.InstrumentId] = new EffectiveRate
            {
                InstrumentId = custom.InstrumentId,
                RatePercent = Math.Clamp(custom.RatePercent, 0m, 50m),
                EffectiveFrom = existing?.EffectiveFrom ?? custom.EffectiveFrom,
                EffectiveTo = existing?.EffectiveTo ?? custom.EffectiveTo,
                Compounding = custom.Compounding,
                Source = !string.IsNullOrWhiteSpace(custom.Source)
                    ? custom.Source
                    : (existing?.Source ?? "Custom User Rate"),
                QuarterTag = existing?.QuarterTag ?? custom.QuarterTag,
                Origin = RateOrigin.Manual,
                LastSyncedAt = null,
                OriginNote = !string.IsNullOrWhiteSpace(custom.OriginNote)
                    ? custom.OriginNote
                    : "Custom rate override (browser-local)"
            };
        }

        return merged;
    }
}

