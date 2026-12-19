using System.Text.Json;
using GoalFinder.Application.Common;
using GoalFinder.Application.Services;
using GoalFinder.Domain.Enums;
using GoalFinder.Domain.Models;
using GoalFinder.Domain.Services;
using Xunit;

namespace GoalFinder.Tests;

public class ApplicationLayerTests
{
    private static JsonSerializerOptions CreateOptions()
    {
        var opts = new JsonSerializerOptions();
        opts.Converters.Add(new FlexibleNullableDateTimeConverter());
        opts.Converters.Add(new FlexibleDateTimeConverter());
        return opts;
    }

    [Theory]
    [InlineData("\"2028-06\"", 2028, 6, 1)]
    [InlineData("\"2028-06-15\"", 2028, 6, 15)]
    [InlineData("\"2030/03/20\"", 2030, 3, 20)]
    [InlineData("\"2027-01-10T00:00:00Z\"", 2027, 1, 10)]
    public void FlexibleNullableDateTimeConverter_ParsesSupportedFormats(string json, int year, int month, int day)
    {
        var dt = JsonSerializer.Deserialize<DateTime?>(json, CreateOptions());
        Assert.NotNull(dt);
        Assert.Equal(year, dt!.Value.Year);
        Assert.Equal(month, dt.Value.Month);
        Assert.Equal(day, dt.Value.Day);
        Assert.Equal(DateTimeKind.Utc, dt.Value.Kind);
    }

    [Theory]
    [InlineData("null")]
    [InlineData("\"\"")]
    [InlineData("\"   \"")]
    [InlineData("12345")]
    public void FlexibleNullableDateTimeConverter_EmptyOrInvalidReturnsNull(string json)
    {
        var dt = JsonSerializer.Deserialize<DateTime?>(json, CreateOptions());
        Assert.Null(dt);
    }

    [Fact]
    public void FlexibleDateTimeConverter_SerializesAndHandlesEmptyFallback()
    {
        var opts = CreateOptions();
        var serialized = JsonSerializer.Serialize(new DateTime(2029, 11, 5, 0, 0, 0, DateTimeKind.Utc), opts);
        Assert.Equal("\"2029-11-05\"", serialized);

        DateTime? nullDt = null;
        Assert.Equal("null", JsonSerializer.Serialize(nullDt, opts));

        var defaulted = JsonSerializer.Deserialize<DateTime>("\"\"", opts);
        Assert.Equal(default, defaulted);
    }

    [Fact]
    public async Task RecommendationService_WithTargetDate_ComputesHorizonAndQuarterMetadata()
    {
        var engine = new RecommendationEngine(new TaxCalculator(), new SipCalculator());
        var repo = new TestRateRepository();
        var service = new RecommendationService(repo, engine);

        var targetDate = DateTime.UtcNow.AddMonths(30);
        var context = new GoalContext
        {
            GoalType = GoalType.GeneralWealth,
            TargetAmount = 1000000m,
            TargetDate = targetDate,
            HorizonMonths = 12, // Should be overridden by TargetDate
            RiskMode = RiskMode.Safe,
            TaxRegime = TaxRegime.New,
            UserTaxSlabPercent = 20m
        };

        var result = await service.GetRecommendationsAsync(context);

        Assert.InRange(result.Goal.HorizonMonths, 29, 31);
        Assert.Equal("Jul–Sep 2026", result.RatesQuarterTag);
        Assert.Equal("Test Freshness", result.RatesLastVerified);
        Assert.NotEmpty(result.Recommendations);
    }

    [Fact]
    public async Task RecommendationService_WithPastTargetDate_ClampsHorizonToAtLeastOneMonth()
    {
        var engine = new RecommendationEngine(new TaxCalculator(), new SipCalculator());
        var repo = new TestRateRepository();
        var service = new RecommendationService(repo, engine);

        var context = new GoalContext
        {
            GoalType = GoalType.EmergencyFund,
            TargetAmount = 200000m,
            TargetDate = DateTime.UtcNow.AddMonths(-6),
            RiskMode = RiskMode.Safe
        };

        var result = await service.GetRecommendationsAsync(context);
        Assert.Equal(1, result.Goal.HorizonMonths);
    }

    [Fact]
    public async Task RecommendationService_GetPresetsAsync_ReturnsFullCatalog()
    {
        var engine = new RecommendationEngine(new TaxCalculator(), new SipCalculator());
        var service = new RecommendationService(new TestRateRepository(), engine);

        var presets = await service.GetPresetsAsync();
        Assert.Equal(GoalPresetsCatalog.All.Count, presets.Count);
    }
}
