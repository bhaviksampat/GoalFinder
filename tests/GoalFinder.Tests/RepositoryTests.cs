using GoalFinder.Application.DTOs;
using GoalFinder.Domain.Entities;
using GoalFinder.Domain.Enums;
using GoalFinder.Infrastructure.Data;
using GoalFinder.Infrastructure.Repositories;
using Microsoft.Extensions.FileProviders;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging.Abstractions;
using Xunit;

namespace GoalFinder.Tests;

internal sealed class TempHostEnvironment : IHostEnvironment
{
    public string EnvironmentName { get; set; } = "Testing";
    public string ApplicationName { get; set; } = "GoalFinder.Tests";
    public string ContentRootPath { get; set; }
    public IFileProvider ContentRootFileProvider { get; set; } = new NullFileProvider();

    public TempHostEnvironment(string contentRootPath)
    {
        ContentRootPath = contentRootPath;
    }
}

public sealed class RepositoryTests : IDisposable
{
    private readonly string _tempRoot;

    public RepositoryTests()
    {
        _tempRoot = Path.Combine(Path.GetTempPath(), $"GoalFinderRepoTests_{Guid.NewGuid():N}");
        Directory.CreateDirectory(_tempRoot);
    }

    public void Dispose()
    {
        if (Directory.Exists(_tempRoot))
        {
            try { Directory.Delete(_tempRoot, recursive: true); } catch { /* best-effort cleanup */ }
        }
    }

    [Fact]
    public async Task JsonRateRepository_UpdateSaveApplyAndReset_PersistsAcrossInstances()
    {
        var isolatedRoot = Path.Combine(_tempRoot, "rates");
        Directory.CreateDirectory(Path.Combine(isolatedRoot, "Configuration"));
        var env = new TempHostEnvironment(isolatedRoot);

        // Write a partial rates config so FillMissingDefaults is also exercised
        await File.WriteAllTextAsync(
            Path.Combine(isolatedRoot, "Configuration", "rates-config.json"),
            """
            {
              "QuarterTag": "Custom Q1",
              "FreshnessInfo": "Custom Freshness",
              "Rates": [
                {
                  "InstrumentId": "PPF",
                  "RatePercent": 7.5,
                  "Compounding": "Annually",
                  "Source": "Custom Test",
                  "QuarterTag": "Custom Q1",
                  "Origin": "Manual"
                }
              ]
            }
            """);

        var repo = new JsonRateRepository(env, NullLogger<JsonRateRepository>.Instance);
        var active = await repo.GetActiveRatesAsync();

        Assert.Equal("Custom Q1", await repo.GetQuarterTagAsync());
        Assert.Equal(7.5m, active[InstrumentId.PPF].RatePercent);
        Assert.Equal(RateOrigin.Manual, active[InstrumentId.PPF].Origin);
        Assert.Equal(InstrumentCatalog.Instruments.Count, active.Count); // Filled missing defaults

        // Update single rate
        await repo.UpdateRateAsync(InstrumentId.BankFD, 7.65m);
        var updatedRepo = new JsonRateRepository(env, NullLogger<JsonRateRepository>.Instance);
        var reloaded = await updatedRepo.GetActiveRatesAsync();
        Assert.Equal(7.65m, reloaded[InstrumentId.BankFD].RatePercent);
        Assert.Equal(RateOrigin.Manual, reloaded[InstrumentId.BankFD].Origin);

        // Save full configuration update
        await updatedRepo.SaveConfigurationAsync("Oct–Dec 2026", "Updated Q4", new List<RateItemUpdateDto>
        {
            new()
            {
                InstrumentId = InstrumentId.IndexFund_Nifty50,
                RatePercent = 13.4m,
                Compounding = CompoundingFrequency.Annually,
                Source = "AMFI"
            }
        });
        Assert.Equal("Oct–Dec 2026", await updatedRepo.GetQuarterTagAsync());
        var afterSave = await updatedRepo.GetActiveRatesAsync();
        Assert.Equal(13.4m, afterSave[InstrumentId.IndexFund_Nifty50].RatePercent);

        // Apply live rates
        await updatedRepo.ApplyLiveRatesAsync(new Dictionary<InstrumentId, EffectiveRate>
        {
            [InstrumentId.FlexiCapFund] = new EffectiveRate
            {
                InstrumentId = InstrumentId.FlexiCapFund,
                RatePercent = 14.2m,
                Origin = RateOrigin.Live,
                Source = "mfapi.in",
                QuarterTag = "Oct–Dec 2026",
                LastSyncedAt = DateTime.UtcNow
            }
        }, "Synced Live");
        Assert.Equal(RateOrigin.Live, (await updatedRepo.GetActiveRatesAsync())[InstrumentId.FlexiCapFund].Origin);

        // Reset to built-in defaults
        await updatedRepo.ResetToDefaultsAsync();
        var resetRates = await updatedRepo.GetActiveRatesAsync();
        Assert.Equal("Jul–Sep 2026", await updatedRepo.GetQuarterTagAsync());
        Assert.Equal(7.1m, resetRates[InstrumentId.PPF].RatePercent);
        Assert.Equal(RateOrigin.Default, resetRates[InstrumentId.FlexiCapFund].Origin);
    }

    [Fact]
    public async Task JsonInvestmentRepository_SeedsDefaultsAndSupportsFullCrudPersistence()
    {
        var isolatedRoot = Path.Combine(_tempRoot, "investments");
        var configDir = Path.Combine(isolatedRoot, "Configuration");
        Directory.CreateDirectory(configDir);
        // Ensure File.Exists(directPath) is true with empty array so repo seeds defaults into isolated temp file
        await File.WriteAllTextAsync(Path.Combine(configDir, "investments.json"), "[]");
        var env = new TempHostEnvironment(isolatedRoot);

        // First load seeds 6 defaults when file contains empty array
        var repo = new JsonInvestmentRepository(env, NullLogger<JsonInvestmentRepository>.Instance);
        var seeded = await repo.GetAllAsync();
        Assert.Equal(6, seeded.Count);

        // Create
        var created = await repo.CreateAsync(new UserInvestment
        {
            Id = Guid.Empty,
            UserName = "TestUser",
            InstrumentType = InstrumentId.LiquidFund,
            Platform = "Kuvera",
            InvestedAmount = 125000m,
            StartDate = new DateTime(2025, 1, 1, 0, 0, 0, DateTimeKind.Utc),
            GoalTag = GoalType.EmergencyFund,
            Status = InvestmentStatus.Active
        });
        Assert.NotEqual(Guid.Empty, created.Id);

        // Reload in new repository instance to verify disk persistence
        var repo2 = new JsonInvestmentRepository(env, NullLogger<JsonInvestmentRepository>.Instance);
        var fetched = await repo2.GetByIdAsync(created.Id);
        Assert.NotNull(fetched);
        Assert.Equal("TestUser", fetched!.UserName);
        Assert.Equal(125000m, fetched.InvestedAmount);

        // Update existing & non-existing
        fetched.InvestedAmount = 175000m;
        var updated = await repo2.UpdateAsync(fetched);
        Assert.NotNull(updated);
        Assert.Equal(175000m, updated!.InvestedAmount);

        var missingUpdate = await repo2.UpdateAsync(new UserInvestment { Id = Guid.NewGuid(), UserName = "Ghost" });
        Assert.Null(missingUpdate);

        // Delete existing & non-existing
        Assert.True(await repo2.DeleteAsync(created.Id));
        Assert.False(await repo2.DeleteAsync(created.Id));
        Assert.Null(await repo2.GetByIdAsync(created.Id));
    }
}
