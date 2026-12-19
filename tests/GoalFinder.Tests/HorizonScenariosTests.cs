using GoalFinder.Application.DTOs;
using GoalFinder.Application.Interfaces;
using GoalFinder.Application.Services;
using GoalFinder.Domain.Entities;
using GoalFinder.Domain.Enums;
using GoalFinder.Domain.Models;
using GoalFinder.Domain.Services;
using GoalFinder.Infrastructure.Data;
using Xunit;

namespace GoalFinder.Tests;

public class TestRateRepository : IRateRepository
{
    private readonly Dictionary<InstrumentId, EffectiveRate> _rates = new();

    public TestRateRepository()
    {
        _rates[InstrumentId.PPF] = new() { InstrumentId = InstrumentId.PPF, RatePercent = 7.1m };
        _rates[InstrumentId.EPF_VPF] = new() { InstrumentId = InstrumentId.EPF_VPF, RatePercent = 8.25m };
        _rates[InstrumentId.SukanyaSamriddhi] = new() { InstrumentId = InstrumentId.SukanyaSamriddhi, RatePercent = 8.2m };
        _rates[InstrumentId.NSC_5Yr] = new() { InstrumentId = InstrumentId.NSC_5Yr, RatePercent = 7.7m };
        _rates[InstrumentId.SCSS] = new() { InstrumentId = InstrumentId.SCSS, RatePercent = 8.2m };
        _rates[InstrumentId.PostOfficeTD_5Yr] = new() { InstrumentId = InstrumentId.PostOfficeTD_5Yr, RatePercent = 7.5m };
        _rates[InstrumentId.PostOfficeMIS] = new() { InstrumentId = InstrumentId.PostOfficeMIS, RatePercent = 7.4m };
        _rates[InstrumentId.KVP] = new() { InstrumentId = InstrumentId.KVP, RatePercent = 7.5m };
        _rates[InstrumentId.SavingsAccount] = new() { InstrumentId = InstrumentId.SavingsAccount, RatePercent = 3.5m };
        _rates[InstrumentId.BankFD] = new() { InstrumentId = InstrumentId.BankFD, RatePercent = 7.0m };
        _rates[InstrumentId.TaxSaverFD_5Yr] = new() { InstrumentId = InstrumentId.TaxSaverFD_5Yr, RatePercent = 6.8m };
        _rates[InstrumentId.RecurringDeposit] = new() { InstrumentId = InstrumentId.RecurringDeposit, RatePercent = 6.8m };
        _rates[InstrumentId.DebtMutualFund_Short] = new() { InstrumentId = InstrumentId.DebtMutualFund_Short, RatePercent = 7.2m };
        _rates[InstrumentId.LiquidFund] = new() { InstrumentId = InstrumentId.LiquidFund, RatePercent = 6.6m };
        _rates[InstrumentId.CorporateBondFund] = new() { InstrumentId = InstrumentId.CorporateBondFund, RatePercent = 7.4m };
        _rates[InstrumentId.IndexFund_Nifty50] = new() { InstrumentId = InstrumentId.IndexFund_Nifty50, RatePercent = 11.8m };
        _rates[InstrumentId.IndexFund_Nifty500] = new() { InstrumentId = InstrumentId.IndexFund_Nifty500, RatePercent = 12.0m };
        _rates[InstrumentId.FlexiCapFund] = new() { InstrumentId = InstrumentId.FlexiCapFund, RatePercent = 12.8m };
        _rates[InstrumentId.LargeAndMidCapFund] = new() { InstrumentId = InstrumentId.LargeAndMidCapFund, RatePercent = 13.2m };
        _rates[InstrumentId.MidCapFund] = new() { InstrumentId = InstrumentId.MidCapFund, RatePercent = 14.5m };
        _rates[InstrumentId.SmallCapFund] = new() { InstrumentId = InstrumentId.SmallCapFund, RatePercent = 16.0m };
        _rates[InstrumentId.ArbitrageFund] = new() { InstrumentId = InstrumentId.ArbitrageFund, RatePercent = 7.1m };
        _rates[InstrumentId.BalancedAdvantageFund] = new() { InstrumentId = InstrumentId.BalancedAdvantageFund, RatePercent = 10.2m };

        _rates[InstrumentId.AggressiveHybridFund] = new() { InstrumentId = InstrumentId.AggressiveHybridFund, RatePercent = 11.2m };
        _rates[InstrumentId.MultiAssetAllocationFund] = new() { InstrumentId = InstrumentId.MultiAssetAllocationFund, RatePercent = 10.5m };
        _rates[InstrumentId.ELSS] = new() { InstrumentId = InstrumentId.ELSS, RatePercent = 12.8m };
        _rates[InstrumentId.GoldETF] = new() { InstrumentId = InstrumentId.GoldETF, RatePercent = 9.0m };
        _rates[InstrumentId.GoldMutualFund] = new() { InstrumentId = InstrumentId.GoldMutualFund, RatePercent = 8.8m };
        _rates[InstrumentId.REITs_InvITs] = new() { InstrumentId = InstrumentId.REITs_InvITs, RatePercent = 8.0m };
        _rates[InstrumentId.GSecs_RetailDirect] = new() { InstrumentId = InstrumentId.GSecs_RetailDirect, RatePercent = 7.15m };
        _rates[InstrumentId.Stocks] = new() { InstrumentId = InstrumentId.Stocks, RatePercent = 13.0m };
        _rates[InstrumentId.GeneralMutualFund] = new() { InstrumentId = InstrumentId.GeneralMutualFund, RatePercent = 7.5m };
        _rates[InstrumentId.PhysicalGold] = new() { InstrumentId = InstrumentId.PhysicalGold, RatePercent = 9.0m };
    }

    public Task<IReadOnlyList<Instrument>> GetAllInstrumentsAsync(CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<Instrument>>(InstrumentCatalog.Instruments);

    public Task<IReadOnlyDictionary<InstrumentId, EffectiveRate>> GetActiveRatesAsync(CancellationToken ct = default)
        => Task.FromResult<IReadOnlyDictionary<InstrumentId, EffectiveRate>>(_rates);

    public Task<IReadOnlyDictionary<InstrumentId, TaxRule>> GetActiveTaxRulesAsync(CancellationToken ct = default)
        => Task.FromResult<IReadOnlyDictionary<InstrumentId, TaxRule>>(TaxRulesCatalog.Rules);

    public Task<string> GetQuarterTagAsync(CancellationToken ct = default)
        => Task.FromResult("Jul–Sep 2026");

    public Task<string> GetFreshnessInfoAsync(CancellationToken ct = default)
        => Task.FromResult("Test Freshness");

    public Task UpdateRateAsync(InstrumentId instrumentId, decimal newRatePercent, CancellationToken ct = default)
        => Task.CompletedTask;

    public Task SaveConfigurationAsync(string quarterTag, string freshnessInfo, IReadOnlyList<RateItemUpdateDto> rateUpdates, CancellationToken ct = default)
        => Task.CompletedTask;

    public Task ApplyLiveRatesAsync(IReadOnlyDictionary<InstrumentId, EffectiveRate> syncedRates, string freshnessInfo, CancellationToken ct = default)
        => Task.CompletedTask;

    public IReadOnlyDictionary<InstrumentId, EffectiveRate> GetBuiltInDefaults()
        => _rates;

    public Task ResetToDefaultsAsync(CancellationToken ct = default)
        => Task.CompletedTask;
}

public class HorizonScenariosTests
{
    private readonly RecommendationService _service;

    public HorizonScenariosTests()
    {
        var taxCalc = new TaxCalculator();
        var sipCalc = new SipCalculator();
        var engine = new RecommendationEngine(taxCalc, sipCalc);
        var repo = new TestRateRepository();
        _service = new RecommendationService(repo, engine);
    }

    [Fact]
    public async Task GetHorizonScenarios_ChildEducation_Returns3ValidScenarios()
    {
        var request = new ScenarioRequestDto
        {
            GoalType = GoalType.ChildEducationMarriage,
            TargetAmount = 2500000m,
            TaxRegime = TaxRegime.Old,
            UserTaxSlabPercent = 20m,
            HasDaughterUnder10 = true
        };

        var response = await _service.GetHorizonScenariosAsync(request);

        Assert.NotNull(response);
        Assert.Equal(3, response.Scenarios.Count);

        var conservative = response.Scenarios[0];
        var recommended = response.Scenarios[1];
        var relaxed = response.Scenarios[2];

        // Horizons should be in increasing order: Conservative < Recommended < Relaxed
        Assert.True(conservative.HorizonMonths < recommended.HorizonMonths, "Conservative horizon should be less than recommended");
        Assert.True(recommended.HorizonMonths < relaxed.HorizonMonths, "Recommended horizon should be less than relaxed");

        // Required monthly SIP should decrease as horizon lengthens
        Assert.True(conservative.RequiredMonthlySip > recommended.RequiredMonthlySip, "Conservative SIP should exceed recommended SIP");
        Assert.True(recommended.RequiredMonthlySip > relaxed.RequiredMonthlySip, "Recommended SIP should exceed relaxed SIP");

        // Top instruments should be populated
        Assert.NotEmpty(conservative.TopInstruments);
        Assert.NotEmpty(recommended.TopInstruments);
        Assert.NotEmpty(relaxed.TopInstruments);

        // SSY should be in top instruments for daughter under 10
        Assert.Contains(recommended.TopInstruments, name => name.Contains("Sukanya"));
    }

    [Fact]
    public async Task GetHorizonScenarios_EmergencyFund_AllScenariosAreSafeMode()
    {
        var request = new ScenarioRequestDto
        {
            GoalType = GoalType.EmergencyFund,
            TargetAmount = 500000m,
            TaxRegime = TaxRegime.New,
            UserTaxSlabPercent = 15m
        };

        var response = await _service.GetHorizonScenariosAsync(request);

        Assert.NotNull(response);
        Assert.Equal(3, response.Scenarios.Count);

        foreach (var sc in response.Scenarios)
        {
            Assert.Equal(RiskMode.Safe, sc.RiskMode);
            Assert.Equal(0m, sc.TotalEquityPercent);
            Assert.Equal(100m, sc.TotalDebtPercent);
            Assert.True(sc.HorizonMonths <= 12, "Emergency Fund horizon should never exceed 12 months");
        }
    }

    [Fact]
    public async Task GetHorizonScenarios_Retirement_RelaxedScenarioHasLowestSIP()
    {
        var request = new ScenarioRequestDto
        {
            GoalType = GoalType.Retirement,
            TargetAmount = 20000000m, // ₹2 Crores
            TaxRegime = TaxRegime.New,
            UserTaxSlabPercent = 30m
        };

        var response = await _service.GetHorizonScenariosAsync(request);

        Assert.NotNull(response);
        Assert.Equal(3, response.Scenarios.Count);

        var conservative = response.Scenarios[0];
        var recommended = response.Scenarios[1];
        var relaxed = response.Scenarios[2];

        Assert.True(relaxed.RequiredMonthlySip < recommended.RequiredMonthlySip);
        Assert.True(recommended.RequiredMonthlySip < conservative.RequiredMonthlySip);

        // For retirement, growth risk mode should unlock equity
        Assert.True(relaxed.TotalEquityPercent >= 50m);
    }

    [Fact]
    public void TargetDate_Deserialization_HandlesAllFormats()
    {
        var options = new System.Text.Json.JsonSerializerOptions
        {
            PropertyNameCaseInsensitive = true
        };
        options.Converters.Add(new System.Text.Json.Serialization.JsonStringEnumConverter());
        options.Converters.Add(new GoalFinder.Application.Common.FlexibleNullableDateTimeConverter());

        // 1. "YYYY-MM" from HTML input type="month"
        var dto1 = System.Text.Json.JsonSerializer.Deserialize<RecommendationRequestDto>(
            "{\"targetDate\":\"2028-06\"}", options);
        Assert.NotNull(dto1?.TargetDate);
        Assert.Equal(2028, dto1.TargetDate.Value.Year);
        Assert.Equal(6, dto1.TargetDate.Value.Month);

        // 2. Full ISO string "YYYY-MM-DD"
        var dto2 = System.Text.Json.JsonSerializer.Deserialize<RecommendationRequestDto>(
            "{\"targetDate\":\"2030-12-15\"}", options);
        Assert.NotNull(dto2?.TargetDate);
        Assert.Equal(2030, dto2.TargetDate.Value.Year);
        Assert.Equal(12, dto2.TargetDate.Value.Month);
        Assert.Equal(15, dto2.TargetDate.Value.Day);

        // 3. Empty string should deserialize to null without throwing
        var dto3 = System.Text.Json.JsonSerializer.Deserialize<RecommendationRequestDto>(
            "{\"targetDate\":\"\"}", options);
        Assert.Null(dto3?.TargetDate);

        // 4. Whitespace string should deserialize to null
        var dto4 = System.Text.Json.JsonSerializer.Deserialize<RecommendationRequestDto>(
            "{\"targetDate\":\"   \"}", options);
        Assert.Null(dto4?.TargetDate);

        // 5. null literal
        var dto5 = System.Text.Json.JsonSerializer.Deserialize<RecommendationRequestDto>(
            "{\"targetDate\":null}", options);
        Assert.Null(dto5?.TargetDate);
    }

    [Fact]
    public async Task GetRecommendations_WithTargetDate_ComputesHorizonCorrectly()
    {
        var futureDate = DateTime.UtcNow.AddYears(5);
        var context = new GoalContext
        {
            GoalType = GoalType.ChildEducationMarriage,
            TargetAmount = 2500000m,
            TargetDate = futureDate,
            HorizonMonths = 12 // Initial dummy value that should be updated from TargetDate
        };

        var result = await _service.GetRecommendationsAsync(context);
        Assert.NotNull(result);
        Assert.True(result.HorizonMonths >= 58 && result.HorizonMonths <= 62,
            $"Expected horizon ~60 months, got {result.HorizonMonths}");
    }
}
