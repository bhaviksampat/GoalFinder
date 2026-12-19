using GoalFinder.Application.DTOs;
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
    Task SaveConfigurationAsync(string quarterTag, string freshnessInfo, IReadOnlyList<RateItemUpdateDto> rateUpdates, CancellationToken ct = default);
    Task ApplyLiveRatesAsync(IReadOnlyDictionary<InstrumentId, EffectiveRate> syncedRates, string freshnessInfo, CancellationToken ct = default);
    IReadOnlyDictionary<InstrumentId, EffectiveRate> GetBuiltInDefaults();
    Task ResetToDefaultsAsync(CancellationToken ct = default);
}

public interface ILiveMarketDataService
{
    Task<SyncLiveRatesResponseDto> FetchAndApplyLiveRatesAsync(CancellationToken ct = default);
    Task<LiveGoldPriceDto> GetLiveGoldPricesAsync(CancellationToken ct = default);
}

public interface IRecommendationService
{
    Task<RecommendationResult> GetRecommendationsAsync(GoalContext context, CancellationToken ct = default);
    Task<IReadOnlyList<GoalPreset>> GetPresetsAsync(CancellationToken ct = default);
    Task<ScenarioComparisonResponseDto> GetHorizonScenariosAsync(ScenarioRequestDto request, CancellationToken ct = default);
}

public interface IInvestmentRepository
{
    Task<IReadOnlyList<UserInvestment>> GetAllAsync(CancellationToken ct = default);
    Task<UserInvestment?> GetByIdAsync(Guid id, CancellationToken ct = default);
    Task<UserInvestment> CreateAsync(UserInvestment investment, CancellationToken ct = default);
    Task<UserInvestment?> UpdateAsync(UserInvestment investment, CancellationToken ct = default);
    Task<bool> DeleteAsync(Guid id, CancellationToken ct = default);
}

public interface IInvestmentService
{
    Task<IReadOnlyList<InvestmentResponseDto>> GetAllAsync(string? userName = null, GoalType? goalTag = null, InvestmentStatus? status = null, CancellationToken ct = default);
    Task<InvestmentResponseDto?> GetByIdAsync(Guid id, CancellationToken ct = default);
    Task<InvestmentDashboardDto> GetDashboardAsync(CancellationToken ct = default);
    Task<InvestmentResponseDto> CreateAsync(CreateInvestmentDto dto, CancellationToken ct = default);
    Task<InvestmentResponseDto?> UpdateAsync(Guid id, UpdateInvestmentDto dto, CancellationToken ct = default);
    Task<bool> DeleteAsync(Guid id, CancellationToken ct = default);
    Task<BreakAdvisorResponseDto> AnalyzeBreakOrderAsync(BreakAdvisorRequestDto request, CancellationToken ct = default);
}


