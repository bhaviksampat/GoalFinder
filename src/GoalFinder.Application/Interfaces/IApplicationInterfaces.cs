using GoalFinder.Domain.Entities;
using GoalFinder.Domain.Enums;
using GoalFinder.Domain.Models;

namespace GoalFinder.Application.Interfaces;

public interface IRateRepository
{
    Task<IReadOnlyList<Instrument>> GetAllInstrumentsAsync(CancellationToken ct = default);
    Task<IReadOnlyDictionary<InstrumentId, EffectiveRate>> GetActiveRatesAsync(CancellationToken ct = default);
    Task<IReadOnlyDictionary<InstrumentId, TaxRule>> GetActiveTaxRulesAsync(CancellationToken ct = default);
    Task<string> GetQuarterTagAsync(CancellationToken ct = default);
    Task<string> GetFreshnessInfoAsync(CancellationToken ct = default);
    Task UpdateRateAsync(InstrumentId instrumentId, decimal newRatePercent, CancellationToken ct = default);
}

public interface IRecommendationService
{
    Task<RecommendationResult> GetRecommendationsAsync(GoalContext context, CancellationToken ct = default);
    Task<IReadOnlyList<GoalPreset>> GetPresetsAsync(CancellationToken ct = default);
}
