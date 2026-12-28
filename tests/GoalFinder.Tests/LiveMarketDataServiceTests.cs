using System.Net;
using System.Text;
using GoalFinder.Domain.Entities;
using GoalFinder.Domain.Enums;
using GoalFinder.Infrastructure.Data;
using GoalFinder.Infrastructure.Services;
using Microsoft.Extensions.Logging.Abstractions;
using Xunit;

namespace GoalFinder.Tests;

internal sealed class StubHttpMessageHandler : HttpMessageHandler
{
    private readonly Func<HttpRequestMessage, HttpResponseMessage> _responder;

    public StubHttpMessageHandler(Func<HttpRequestMessage, HttpResponseMessage> responder)
    {
        _responder = responder;
    }

    protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
    {
        return Task.FromResult(_responder(request));
    }
}

public class LiveMarketDataServiceTests
{
    [Fact]
    public async Task FetchAndApplyLiveRatesAsync_ValidAmfiNav_Computes5YrCagrAndMarksLiveVsDefault()
    {
        // Mock AMFI NAV history where NAV doubles over exact 5 years (100 -> 201.14 => ~15.0% CAGR)
        var handler = new StubHttpMessageHandler(req =>
        {
            string url = req.RequestUri?.ToString() ?? string.Empty;
            if (url.Contains("api.mfapi.in/mf/"))
            {
                string json = """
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
                    Content = new StringContent(json, Encoding.UTF8, "application/json")
                };
            }

            return new HttpResponseMessage(HttpStatusCode.NotFound);
        });

        var httpClient = new HttpClient(handler);
        var repo = new TestRateRepository();
        var service = new LiveMarketDataService(httpClient, repo, NullLogger<LiveMarketDataService>.Instance);

        var result = await service.FetchAndApplyLiveRatesAsync();

        Assert.Equal(18, result.LiveCount);
        Assert.Equal(0, result.FailedLiveCount);
        Assert.Equal(InstrumentCatalog.Instruments.Count - 18, result.DefaultFallbackCount);

        var nifty50 = result.Rates.First(r => r.InstrumentId == InstrumentId.IndexFund_Nifty50);
        Assert.Equal("Live", nifty50.Origin);
        Assert.InRange(nifty50.RatePercent, 14.95m, 15.05m);
        Assert.NotNull(nifty50.LastSyncedAt);

        var ppf = result.Rates.First(r => r.InstrumentId == InstrumentId.PPF);
        Assert.Equal("Default", ppf.Origin);
        Assert.Equal(7.1m, ppf.RatePercent);

        var generalMf = result.Rates.First(r => r.InstrumentId == InstrumentId.GeneralMutualFund);
        Assert.Equal("Default", generalMf.Origin);
        Assert.Equal(7.5m, generalMf.RatePercent);
    }

    [Fact]
    public async Task FetchAndApplyLiveRatesAsync_WhenOnlineFails_RevertsGracefullyToDefaults()
    {
        var handler = new StubHttpMessageHandler(_ => throw new HttpRequestException("Network unavailable"));
        var httpClient = new HttpClient(handler);
        var repo = new TestRateRepository();
        var service = new LiveMarketDataService(httpClient, repo, NullLogger<LiveMarketDataService>.Instance);

        var result = await service.FetchAndApplyLiveRatesAsync();

        Assert.Equal(0, result.LiveCount);
        Assert.Equal(18, result.FailedLiveCount);
        Assert.Equal(InstrumentCatalog.Instruments.Count, result.DefaultFallbackCount);
        Assert.All(result.Rates, r => Assert.Equal("Default", r.Origin));

        var nifty50 = result.Rates.First(r => r.InstrumentId == InstrumentId.IndexFund_Nifty50);
        Assert.Equal(11.8m, nifty50.RatePercent);
        Assert.Contains("reverted to default", nifty50.OriginNote, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task GetLiveGoldPricesAsync_ValidSpotAndFx_ComputesIndian24K22K18KParity()
    {
        var handler = new StubHttpMessageHandler(req =>
        {
            string url = req.RequestUri?.ToString() ?? string.Empty;
            if (url.Contains("api.gold-api.com/price/XAU"))
            {
                return new HttpResponseMessage(HttpStatusCode.OK)
                {
                    Content = new StringContent("""{"price": 2650.00, "symbol": "XAU"}""", Encoding.UTF8, "application/json")
                };
            }
            if (url.Contains("api.frankfurter.dev"))
            {
                return new HttpResponseMessage(HttpStatusCode.OK)
                {
                    Content = new StringContent("""{"base": "USD", "rates": {"INR": 85.0}}""", Encoding.UTF8, "application/json")
                };
            }
            return new HttpResponseMessage(HttpStatusCode.NotFound);
        });

        var httpClient = new HttpClient(handler);
        var repo = new TestRateRepository();
        var service = new LiveMarketDataService(httpClient, repo, NullLogger<LiveMarketDataService>.Instance);

        var gold = await service.GetLiveGoldPricesAsync();

        Assert.True(gold.IsLive);
        Assert.Equal("Live", gold.Origin);
        // (2650 / 31.1034768) * 85 * 1.0918 ≈ 7907
        Assert.InRange(gold.Price24KPerGram, 7890m, 7925m);
        Assert.True(gold.Price22KPerGram < gold.Price24KPerGram);
        Assert.True(gold.Price18KPerGram < gold.Price22KPerGram);
    }

    [Fact]
    public async Task GetLiveGoldPricesAsync_WhenOffline_FallsBackToDefaultBenchmarks()
    {
        var handler = new StubHttpMessageHandler(_ => throw new HttpRequestException("Offline"));
        var httpClient = new HttpClient(handler);
        var repo = new TestRateRepository();
        var service = new LiveMarketDataService(httpClient, repo, NullLogger<LiveMarketDataService>.Instance);

        var gold = await service.GetLiveGoldPricesAsync();

        Assert.False(gold.IsLive);
        Assert.Equal("Default", gold.Origin);
        Assert.Equal(7800m, gold.Price24KPerGram);
        Assert.Equal(7150m, gold.Price22KPerGram);
        Assert.Equal(5850m, gold.Price18KPerGram);
    }
}
