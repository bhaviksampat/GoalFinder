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
            if (months > 0)
            {
                context.HorizonMonths = months;
            }
        }

        var instruments = await _rateRepository.GetAllInstrumentsAsync(ct);
        var rates = await _rateRepository.GetActiveRatesAsync(ct);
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
}
