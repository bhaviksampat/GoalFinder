using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using GoalFinder.Application.DTOs;
using GoalFinder.Application.Interfaces;
using GoalFinder.Domain.Entities;
using GoalFinder.Domain.Enums;
using GoalFinder.Domain.Models;
using GoalFinder.Infrastructure.Repositories;
using GoalFinder.Infrastructure.Services;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Logging;
using Xunit;

namespace GoalFinder.Tests;

public sealed class GoalFinderApiFactory : WebApplicationFactory<Program>, IDisposable
{
    public string TempRoot { get; } = Path.Combine(Path.GetTempPath(), $"GoalFinderApiTests_{Guid.NewGuid():N}");

    public GoalFinderApiFactory()
    {
        var configDir = Path.Combine(TempRoot, "Configuration");
        Directory.CreateDirectory(configDir);
        File.WriteAllText(
            Path.Combine(configDir, "rates-config.json"),
            """{"QuarterTag":"Jul–Sep 2026","FreshnessInfo":"Test Baseline","Rates":[]}""");
        File.WriteAllText(Path.Combine(configDir, "investments.json"), "[]");
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.ConfigureServices(services =>
        {
            services.RemoveAll<IRateRepository>();
            services.RemoveAll<IInvestmentRepository>();
            services.RemoveAll<ILiveMarketDataService>();

            var testEnv = new TempHostEnvironment(TempRoot);

            services.AddSingleton<IRateRepository>(sp =>
                new JsonRateRepository(testEnv, sp.GetRequiredService<ILogger<JsonRateRepository>>()));

            services.AddSingleton<IInvestmentRepository>(sp =>
                new JsonInvestmentRepository(testEnv, sp.GetRequiredService<ILogger<JsonInvestmentRepository>>()));

            services.AddScoped<ILiveMarketDataService>(sp =>
            {
                var stubHandler = new StubHttpMessageHandler(req =>
                {
                    string url = req.RequestUri?.ToString() ?? string.Empty;
                    if (url.Contains("api.mfapi.in/mf/"))
                    {
                        string mfJson = """
                        {
                          "meta": { "scheme_code": 120716 },
                          "data": [
                            { "date": "04-12-2026", "nav": "201.1400" },
                            { "date": "04-12-2021", "nav": "100.0000" }
                          ],
                          "status": "SUCCESS"
                        }
                        """;
                        return new HttpResponseMessage(HttpStatusCode.OK)
                        {
                            Content = new StringContent(mfJson, Encoding.UTF8, "application/json")
                        };
                    }

                    if (url.Contains("metals.live") || url.Contains("gold") || url.Contains("frankfurter") || url.Contains("er-api"))
                    {
                        return new HttpResponseMessage(HttpStatusCode.OK)
                        {
                            Content = new StringContent("{\"rates\":{\"INR\":84.0}}", Encoding.UTF8, "application/json")
                        };
                    }

                    return new HttpResponseMessage(HttpStatusCode.NotFound);
                });

                return new LiveMarketDataService(
                    new HttpClient(stubHandler),
                    sp.GetRequiredService<IRateRepository>(),
                    sp.GetRequiredService<ILogger<LiveMarketDataService>>());
            });
        });
    }

    public new void Dispose()
    {
        base.Dispose();
        if (Directory.Exists(TempRoot))
        {
            try { Directory.Delete(TempRoot, recursive: true); } catch { /* best-effort */ }
        }
    }
}

public class ApiIntegrationTests : IClassFixture<GoalFinderApiFactory>
{
    private readonly GoalFinderApiFactory _factory;
    private readonly HttpClient _client;

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true,
        Converters = { new JsonStringEnumConverter() }
    };

    public ApiIntegrationTests(GoalFinderApiFactory factory)
    {
        _factory = factory;
        _client = factory.CreateClient();
    }

    [Fact]
    public async Task HealthEndpoint_ReturnsOk()
    {
        var response = await _client.GetAsync("/health");
        response.EnsureSuccessStatusCode();
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("ok", body.GetProperty("status").GetString());
    }

    [Fact]
    public async Task FeaturesEndpoint_ReturnsDefaultAndRespectsConfigurationOverride()
    {
        var defaultRes = await _client.GetFromJsonAsync<FeatureFlagsDto>("/api/features", JsonOptions);
        Assert.NotNull(defaultRes);
        Assert.True(defaultRes!.EnablePortfolioTracker);

        using var disabledFactory = _factory.WithWebHostBuilder(b =>
        {
            b.ConfigureAppConfiguration((_, cfg) =>
            {
                cfg.AddInMemoryCollection(new Dictionary<string, string?>
                {
                    ["Features:EnablePortfolioTracker"] = "false"
                });
            });
        });
        var disabledClient = disabledFactory.CreateClient();
        var disabledRes = await disabledClient.GetFromJsonAsync<FeatureFlagsDto>("/api/features", JsonOptions);
        Assert.NotNull(disabledRes);
        Assert.False(disabledRes!.EnablePortfolioTracker);
    }

    [Fact]
    public async Task GoalsPresetsEndpoint_ReturnsAllSevenGoalPresets()
    {
        var presets = await _client.GetFromJsonAsync<List<GoalPreset>>("/api/goals/presets", JsonOptions);
        Assert.NotNull(presets);
        Assert.Equal(7, presets!.Count);
        Assert.Contains(presets, p => p.Type == GoalType.EmergencyFund && !p.AllowsGrowth);
        Assert.Contains(presets, p => p.Type == GoalType.Retirement && p.AllowsGrowth);
    }

    [Fact]
    public async Task RecommendationsEndpoint_SupportsMonthDateInflationAndCustomInstrumentSelection()
    {
        // 1. Test yyyy-MM targetDate parsing + inflation adjustment
        var reqPayload = new
        {
            goalType = "HousePurchase",
            targetAmount = 2000000,
            adjustForInflation = true,
            inflationRatePercent = 6,
            targetDate = "2034-06",
            riskMode = "SafePlusGrowth",
            taxRegime = "New",
            userTaxSlabPercent = 20,
            investmentType = "Sip"
        };

        var response = await _client.PostAsJsonAsync("/api/recommendations", reqPayload);
        response.EnsureSuccessStatusCode();

        var recResult = await response.Content.ReadFromJsonAsync<RecommendationResult>(JsonOptions);
        Assert.NotNull(recResult);
        Assert.True(recResult!.TargetAmount > 2000000m, "Inflation adjustment should increase effective target.");
        Assert.True(recResult.RequiredMonthlySip > 0);
        Assert.NotEmpty(recResult.Recommendations);
        Assert.True(recResult.RankedPool.Count >= recResult.Recommendations.Count);

        // 2. Test custom SelectedInstrumentIds reallocation end-to-end over HTTP
        var customReq = new
        {
            goalType = "GeneralWealth",
            targetAmount = 1500000,
            horizonMonths = 60,
            riskMode = "SafePlusGrowth",
            taxRegime = "New",
            userTaxSlabPercent = 15,
            investmentType = "Sip",
            selectedInstrumentIds = new[] { "PostOfficeTD_5Yr", "RecurringDeposit" }
        };

        var customResponse = await _client.PostAsJsonAsync("/api/recommendations", customReq);
        customResponse.EnsureSuccessStatusCode();

        var customResult = await customResponse.Content.ReadFromJsonAsync<RecommendationResult>(JsonOptions);
        Assert.NotNull(customResult);
        Assert.Equal(2, customResult!.Recommendations.Count);
        Assert.Equal(customResult.RequiredMonthlySip, customResult.Recommendations.Sum(r => r.MonthlySipAmount));
        Assert.InRange(customResult.Recommendations.Sum(r => r.AllocationPercent), 99.5m, 100.5m);
        Assert.All(
            customResult.RankedPool.Where(p => !p.IsSelected),
            p =>
            {
                Assert.Equal(0m, p.MonthlySipAmount);
                Assert.Equal(0m, p.AllocationPercent);
            });

        // 3. Test Surplus-First No-Goal mode end-to-end over HTTP
        var noGoalReq = new
        {
            goalType = "GeneralWealth",
            hasNoSpecificGoal = true,
            hasEmergencyReserve = true,
            monthlySurplusAmount = 15000,
            horizonMonths = 36,
            riskMode = "Balanced",
            taxRegime = "New",
            userTaxSlabPercent = 30,
            investmentType = "Sip"
        };

        var noGoalResponse = await _client.PostAsJsonAsync("/api/recommendations", noGoalReq);
        noGoalResponse.EnsureSuccessStatusCode();

        var noGoalResult = await noGoalResponse.Content.ReadFromJsonAsync<RecommendationResult>(JsonOptions);
        Assert.NotNull(noGoalResult);
        Assert.True(noGoalResult!.IsSurplusFirstMode);
        Assert.Equal(15000m, noGoalResult.RequiredMonthlySip);
        Assert.True(noGoalResult.SurplusProjections.Count >= 4);
        Assert.False(string.IsNullOrWhiteSpace(noGoalResult.AdvisoryNote));
    }

    [Fact]
    public async Task ScenariosEndpoint_ReturnsThreeCalibratedScenarios()
    {
        var payload = new ScenarioRequestDto
        {
            GoalType = GoalType.ChildEducationMarriage,
            TargetAmount = 2500000m,
            ChildCurrentAge = 6,
            HasDaughterUnder10 = true,
            AdjustForInflation = true,
            InflationRatePercent = 6m
        };

        var response = await _client.PostAsJsonAsync("/api/recommendations/scenarios", payload, JsonOptions);
        response.EnsureSuccessStatusCode();

        var scenarios = await response.Content.ReadFromJsonAsync<ScenarioComparisonResponseDto>(JsonOptions);
        Assert.NotNull(scenarios);
        Assert.Equal(3, scenarios!.Scenarios.Count);
        Assert.Equal(new[] { "conservative", "recommended", "relaxed" }, scenarios.Scenarios.Select(s => s.ScenarioKey).ToArray());
    }

    [Fact]
    public async Task RatesEndpoints_FullLifecycle_GetUpdateSyncSaveAndReset()
    {
        // GET /api/rates
        var initial = await _client.GetFromJsonAsync<JsonElement>("/api/rates");
        Assert.True(initial.TryGetProperty("rates", out var ratesArray));
        Assert.True(ratesArray.GetArrayLength() >= 30);

        // PUT /api/rates
        var putRes = await _client.PutAsJsonAsync("/api/rates", new UpdateRateRequestDto
        {
            InstrumentId = InstrumentId.PPF,
            NewRatePercent = 7.45m
        }, JsonOptions);
        putRes.EnsureSuccessStatusCode();

        var afterPut = await _client.GetFromJsonAsync<JsonElement>("/api/rates");
        var ppfUpdated = afterPut.GetProperty("rates").EnumerateArray()
            .First(x => x.GetProperty("instrumentId").GetString() == "PPF");
        Assert.Equal(7.45m, ppfUpdated.GetProperty("ratePercent").GetDecimal());
        Assert.Equal("Manual", ppfUpdated.GetProperty("origin").GetString());

        // POST /api/rates/sync-live
        var syncRes = await _client.PostAsync("/api/rates/sync-live", null);
        syncRes.EnsureSuccessStatusCode();
        var syncBody = await syncRes.Content.ReadFromJsonAsync<SyncLiveRatesResponseDto>(JsonOptions);
        Assert.NotNull(syncBody);
        Assert.True(syncBody!.LiveCount > 0);

        // POST /api/rates/save
        var saveRes = await _client.PostAsJsonAsync("/api/rates/save", new SaveRatesConfigurationRequestDto
        {
            QuarterTag = "Oct–Dec 2026",
            FreshnessInfo = "Integration Test Save",
            Rates = new List<RateItemUpdateDto>
            {
                new()
                {
                    InstrumentId = InstrumentId.BankFD,
                    RatePercent = 7.8m,
                    Compounding = CompoundingFrequency.Quarterly,
                    Source = "Test Save"
                }
            }
        }, JsonOptions);
        saveRes.EnsureSuccessStatusCode();

        // POST /api/rates/reset
        var resetRes = await _client.PostAsync("/api/rates/reset", null);
        resetRes.EnsureSuccessStatusCode();
        var afterReset = await _client.GetFromJsonAsync<JsonElement>("/api/rates");
        Assert.Equal("Jul–Sep 2026", afterReset.GetProperty("quarterTag").GetString());
    }

    [Fact]
    public async Task InvestmentsEndpoints_FullCrudDashboardBreakAdvisorAndValidation()
    {
        // Validation 400 on Create
        var badCreate = await _client.PostAsJsonAsync("/api/investments", new CreateInvestmentDto
        {
            UserName = "",
            InvestedAmount = 50000m,
            InstrumentType = InstrumentId.BankFD,
            StartDate = DateTime.UtcNow
        }, JsonOptions);
        Assert.Equal(HttpStatusCode.BadRequest, badCreate.StatusCode);

        // Create
        var createRes = await _client.PostAsJsonAsync("/api/investments", new CreateInvestmentDto
        {
            UserName = "IntegrationTester",
            InstrumentType = InstrumentId.BankFD,
            Platform = "ICICI Bank",
            InvestedAmount = 250000m,
            StartDate = new DateTime(2024, 1, 1, 0, 0, 0, DateTimeKind.Utc),
            MaturityDate = new DateTime(2027, 1, 1, 0, 0, 0, DateTimeKind.Utc),
            GoalTag = GoalType.EmergencyFund,
            Status = InvestmentStatus.Active,
            Notes = "API integration test deposit"
        }, JsonOptions);
        Assert.Equal(HttpStatusCode.Created, createRes.StatusCode);
        var created = await createRes.Content.ReadFromJsonAsync<InvestmentResponseDto>(JsonOptions);
        Assert.NotNull(created);

        // Filter query GET /api/investments?user=IntegrationTester
        var filtered = await _client.GetFromJsonAsync<List<InvestmentResponseDto>>(
            "/api/investments?user=IntegrationTester", JsonOptions);
        Assert.NotNull(filtered);
        Assert.Single(filtered!);
        Assert.Equal(created!.Id, filtered[0].Id);

        // GET by ID & Update
        var fetched = await _client.GetFromJsonAsync<InvestmentResponseDto>($"/api/investments/{created.Id}", JsonOptions);
        Assert.NotNull(fetched);
        Assert.Equal("ICICI Bank", fetched!.Platform);

        var updateRes = await _client.PutAsJsonAsync($"/api/investments/{created.Id}", new UpdateInvestmentDto
        {
            UserName = "IntegrationTester",
            InstrumentType = InstrumentId.BankFD,
            Platform = "ICICI NetBanking",
            InvestedAmount = 300000m,
            StartDate = created.StartDate,
            MaturityDate = created.MaturityDate,
            GoalTag = GoalType.EmergencyFund,
            Status = InvestmentStatus.Active,
            Notes = "Updated via integration test"
        }, JsonOptions);
        updateRes.EnsureSuccessStatusCode();
        var updated = await updateRes.Content.ReadFromJsonAsync<InvestmentResponseDto>(JsonOptions);
        Assert.Equal(300000m, updated!.InvestedAmount);

        // Dashboard
        var dashboard = await _client.GetFromJsonAsync<InvestmentDashboardDto>("/api/investments/dashboard", JsonOptions);
        Assert.NotNull(dashboard);
        Assert.True(dashboard!.TotalInvested >= 300000m);

        // Break Advisor (valid + 400 validation)
        var badBreak = await _client.PostAsJsonAsync("/api/investments/break-advisor", new BreakAdvisorRequestDto
        {
            AmountNeeded = 0m
        }, JsonOptions);
        Assert.Equal(HttpStatusCode.BadRequest, badBreak.StatusCode);

        var breakRes = await _client.PostAsJsonAsync("/api/investments/break-advisor", new BreakAdvisorRequestDto
        {
            AmountNeeded = 200000m,
            UserName = "IntegrationTester"
        }, JsonOptions);
        breakRes.EnsureSuccessStatusCode();
        var breakPlan = await breakRes.Content.ReadFromJsonAsync<BreakAdvisorResponseDto>(JsonOptions);
        Assert.NotNull(breakPlan);
        Assert.NotEmpty(breakPlan!.RankedHoldings);

        // Delete & 404 verify
        var delRes = await _client.DeleteAsync($"/api/investments/{created.Id}");
        Assert.Equal(HttpStatusCode.NoContent, delRes.StatusCode);

        var missingRes = await _client.GetAsync($"/api/investments/{created.Id}");
        Assert.Equal(HttpStatusCode.NotFound, missingRes.StatusCode);
    }

    [Fact]
    public async Task RecommendationsAndScenarios_ApplyRequestScopedCustomRatesWithoutMutatingServerState()
    {
        var recReq = new
        {
            goalType = "GeneralWealth",
            targetAmount = 1500000,
            horizonMonths = 180,
            riskMode = "Safe",
            taxRegime = "New",
            userTaxSlabPercent = 20,
            investmentType = "Sip",
            selectedInstrumentIds = new[] { "PPF" },
            customRates = new[]
            {
                new
                {
                    instrumentId = "PPF",
                    ratePercent = 11.5m,
                    compounding = "Annually",
                    source = "Browser Custom Rate"
                }
            }
        };

        var recResponse = await _client.PostAsJsonAsync("/api/recommendations", recReq);
        recResponse.EnsureSuccessStatusCode();
        var recResult = await recResponse.Content.ReadFromJsonAsync<RecommendationResult>(JsonOptions);
        Assert.NotNull(recResult);
        var ppfRec = Assert.Single(recResult!.Recommendations);
        Assert.Equal(InstrumentId.PPF, ppfRec.Instrument.Id);
        Assert.Equal(11.5m, ppfRec.NominalRate);

        var scenarioResponse = await _client.PostAsJsonAsync("/api/recommendations/scenarios", new
        {
            goalType = "GeneralWealth",
            targetAmount = 1500000,
            taxRegime = "New",
            userTaxSlabPercent = 20,
            customRates = recReq.customRates
        });
        scenarioResponse.EnsureSuccessStatusCode();

        // Confirm shared server rate repository remains untouched for all other users
        var serverRates = await _client.GetFromJsonAsync<JsonElement>("/api/rates");
        var serverPpf = serverRates.GetProperty("rates").EnumerateArray()
            .First(x => x.GetProperty("instrumentId").GetString() == "PPF");
        Assert.NotEqual(11.5m, serverPpf.GetProperty("ratePercent").GetDecimal());
    }

    [Fact]
    public async Task BreakAdvisor_WithInlineBrowserHoldings_AnalyzesStatelesslyWithoutPersisting()
    {
        var req = new BreakAdvisorRequestDto
        {
            AmountNeeded = 120000m,
            Holdings = new List<CreateInvestmentDto>
            {
                new()
                {
                    UserName = "StatelessBrowserUser",
                    InstrumentType = InstrumentId.LiquidFund,
                    Platform = "Direct AMC",
                    InvestedAmount = 200000m,
                    StartDate = DateTime.UtcNow.AddMonths(-6),
                    GoalTag = GoalType.EmergencyFund,
                    Status = InvestmentStatus.Active
                }
            }
        };

        var res = await _client.PostAsJsonAsync("/api/investments/break-advisor", req, JsonOptions);
        res.EnsureSuccessStatusCode();
        var plan = await res.Content.ReadFromJsonAsync<BreakAdvisorResponseDto>(JsonOptions);
        Assert.NotNull(plan);
        Assert.Single(plan!.RankedHoldings);
        Assert.Equal("StatelessBrowserUser", plan.RankedHoldings[0].Investment.UserName);
        Assert.Equal(0m, plan.ShortfallAmount);

        // Verify nothing was saved to server repository
        var stored = await _client.GetFromJsonAsync<List<InvestmentResponseDto>>(
            "/api/investments?user=StatelessBrowserUser", JsonOptions);
        Assert.NotNull(stored);
        Assert.Empty(stored!);
    }
}
