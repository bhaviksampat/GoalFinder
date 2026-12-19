using System.Globalization;
using System.Text.Json;
using GoalFinder.Application.DTOs;
using GoalFinder.Application.Interfaces;
using GoalFinder.Domain.Entities;
using GoalFinder.Domain.Enums;
using Microsoft.Extensions.Logging;

namespace GoalFinder.Infrastructure.Services;

/// <summary>
/// Fetches live 5-year CAGR market benchmarks and gold spot prices strictly from legal,
/// open-access public JSON APIs (AMFI via mfapi.in, Gold-API, and Frankfurter ECB FX),
/// with automatic per-instrument fallback to built-in defaults on any failure.
/// </summary>
public class LiveMarketDataService : ILiveMarketDataService
{
    private const decimal GramsPerTroyOunce = 31.1034768m;
    // India landed parity (~6% customs/AIDC + 3% GST over international spot)
    private const decimal IndiaGoldDutyAndGstMultiplier = 1.0918m;

    private static readonly IReadOnlyDictionary<InstrumentId, (string SchemeCode, string BenchmarkLabel)> MfSchemeMap =
        new Dictionary<InstrumentId, (string, string)>
        {
            [InstrumentId.LiquidFund] = ("119800", "SBI Liquid Fund Direct-Growth"),
            [InstrumentId.DebtMutualFund_Short] = ("119816", "SBI Short Term Debt Direct-Growth"),
            [InstrumentId.CorporateBondFund] = ("118987", "HDFC Corporate Bond Direct-Growth"),
            [InstrumentId.ArbitrageFund] = ("119771", "Kotak Equity Arbitrage Direct-Growth"),
            [InstrumentId.BalancedAdvantageFund] = ("120377", "ICICI Pru Balanced Advantage Direct-Growth"),
            [InstrumentId.AggressiveHybridFund] = ("120251", "ICICI Pru Equity & Debt Direct-Growth"),
            [InstrumentId.MultiAssetAllocationFund] = ("120334", "ICICI Pru Multi-Asset Direct-Growth"),
            [InstrumentId.IndexFund_Nifty50] = ("120716", "UTI Nifty 50 Index Direct-Growth"),
            [InstrumentId.IndexFund_Nifty500] = ("147625", "Motilal Oswal Nifty 500 Index Direct-Growth"),
            [InstrumentId.Stocks] = ("147625", "Nifty 500 Equity Benchmark (AMFI)"),
            [InstrumentId.FlexiCapFund] = ("122639", "Parag Parikh Flexi Cap Direct-Growth"),
            [InstrumentId.LargeAndMidCapFund] = ("118834", "Mirae Asset Large & Midcap Direct-Growth"),
            [InstrumentId.ELSS] = ("135781", "Mirae Asset ELSS Tax Saver Direct-Growth"),
            [InstrumentId.MidCapFund] = ("118989", "HDFC Mid-Cap Opportunities Direct-Growth"),
            [InstrumentId.SmallCapFund] = ("118778", "Nippon India Small Cap Direct-Growth"),
            [InstrumentId.GoldETF] = ("119132", "HDFC Gold ETF FoF Direct-Growth"),
            [InstrumentId.GoldMutualFund] = ("119132", "HDFC Gold ETF FoF Direct-Growth"),
            [InstrumentId.PhysicalGold] = ("119132", "Gold 5Y CAGR Benchmark (AMFI Gold FoF)")
        };

    private readonly HttpClient _httpClient;
    private readonly IRateRepository _rateRepository;
    private readonly ILogger<LiveMarketDataService> _logger;

    private readonly object _goldCacheLock = new();
    private LiveGoldPriceDto? _cachedGoldPrice;
    private DateTime _goldCacheExpiryUtc = DateTime.MinValue;

    public LiveMarketDataService(
        HttpClient httpClient,
        IRateRepository rateRepository,
        ILogger<LiveMarketDataService> logger)
    {
        _httpClient = httpClient;
        _rateRepository = rateRepository;
        _logger = logger;

        if (!_httpClient.DefaultRequestHeaders.UserAgent.Any())
        {
            _httpClient.DefaultRequestHeaders.UserAgent.ParseAdd("GoalFinder/1.0 (+https://github.com/goalfinder)");
        }
    }

    public async Task<SyncLiveRatesResponseDto> FetchAndApplyLiveRatesAsync(CancellationToken ct = default)
    {
        var defaults = _rateRepository.GetBuiltInDefaults();
        var instruments = await _rateRepository.GetAllInstrumentsAsync(ct);
        var taxRules = await _rateRepository.GetActiveTaxRulesAsync(ct);
        var quarterTag = await _rateRepository.GetQuarterTagAsync(ct);
        var nowUtc = DateTime.UtcNow;

        // Fetch unique AMFI scheme codes concurrently with bounded parallelism
        var uniqueCodes = MfSchemeMap.Values.Select(v => v.SchemeCode).Distinct().ToList();
        var schemeResults = new Dictionary<string, (decimal? Cagr, string Note)>();
        using var semaphore = new SemaphoreSlim(6);

        var fetchTasks = uniqueCodes.Select(async code =>
        {
            await semaphore.WaitAsync(ct);
            try
            {
                var result = await FetchFiveYearCagrFromMfApiAsync(code, ct);
                lock (schemeResults)
                {
                    schemeResults[code] = result;
                }
            }
            finally
            {
                semaphore.Release();
            }
        });

        await Task.WhenAll(fetchTasks);

        var syncedRates = new Dictionary<InstrumentId, EffectiveRate>();
        int liveCount = 0;
        int defaultCount = 0;
        int failedLiveCount = 0;

        foreach (var inst in instruments)
        {
            defaults.TryGetValue(inst.Id, out var defRate);
            defRate ??= new EffectiveRate
            {
                InstrumentId = inst.Id,
                RatePercent = 7.0m,
                QuarterTag = quarterTag,
                Source = "Built-in Default",
                Origin = RateOrigin.Default
            };

            if (MfSchemeMap.TryGetValue(inst.Id, out var mapping))
            {
                schemeResults.TryGetValue(mapping.SchemeCode, out var fetched);
                if (fetched.Cagr.HasValue)
                {
                    syncedRates[inst.Id] = new EffectiveRate
                    {
                        InstrumentId = inst.Id,
                        RatePercent = fetched.Cagr.Value,
                        Compounding = defRate.Compounding,
                        QuarterTag = quarterTag,
                        Source = $"AMFI 5Y CAGR · {mapping.BenchmarkLabel} (#{mapping.SchemeCode})",
                        Origin = RateOrigin.Live,
                        LastSyncedAt = nowUtc,
                        OriginNote = fetched.Note
                    };
                    liveCount++;
                    continue;
                }

                // Online fetch failed -> revert cleanly to built-in default
                failedLiveCount++;
                defaultCount++;
                syncedRates[inst.Id] = new EffectiveRate
                {
                    InstrumentId = inst.Id,
                    RatePercent = defRate.RatePercent,
                    Compounding = defRate.Compounding,
                    QuarterTag = quarterTag,
                    Source = defRate.Source,
                    Origin = RateOrigin.Default,
                    LastSyncedAt = nowUtc,
                    OriginNote = $"Live fetch unavailable ({fetched.Note}) — reverted to default"
                };
            }
            else
            {
                defaultCount++;
                syncedRates[inst.Id] = new EffectiveRate
                {
                    InstrumentId = inst.Id,
                    RatePercent = defRate.RatePercent,
                    Compounding = defRate.Compounding,
                    QuarterTag = quarterTag,
                    Source = defRate.Source,
                    Origin = RateOrigin.Default,
                    LastSyncedAt = null,
                    OriginNote = inst.Id == InstrumentId.GeneralMutualFund
                        ? "Fixed 7–8% XIRR tracker default (legacy blended MF bucket)"
                        : "Official circular / fixed-rate default (no open JSON feed)"
                };
            }
        }

        string freshnessInfo = liveCount > 0
            ? $"Live sync {nowUtc:dd MMM yyyy HH:mm} UTC · {liveCount} Live (AMFI 5Y CAGR) · {defaultCount} Default"
            : $"Rates verified: {quarterTag} (Live sync offline — all {defaultCount} using defaults)";

        await _rateRepository.ApplyLiveRatesAsync(syncedRates, freshnessInfo, ct);

        var rateDtos = instruments.Select(inst =>
        {
            var r = syncedRates[inst.Id];
            var rule = taxRules.TryGetValue(inst.Id, out var tr)
                ? tr
                : new TaxRule { TreatmentType = TaxTreatmentType.SlabRate };

            return new RateItemDto
            {
                InstrumentId = inst.Id,
                Name = inst.Name,
                Category = inst.Category.ToString(),
                RatePercent = r.RatePercent,
                Compounding = r.Compounding.ToString(),
                Source = r.Source,
                QuarterTag = r.QuarterTag,
                LockInMonths = inst.LockInMonths,
                Is80CEligible = inst.IsSection80CEligible,
                RiskTier = inst.RiskTier.ToString(),
                TaxTreatment = rule.TreatmentType.ToString(),
                Origin = r.Origin.ToString(),
                LastSyncedAt = r.LastSyncedAt,
                OriginNote = r.OriginNote
            };
        }).ToList();

        return new SyncLiveRatesResponseDto
        {
            LiveCount = liveCount,
            DefaultFallbackCount = defaultCount,
            FailedLiveCount = failedLiveCount,
            SyncedAt = nowUtc,
            QuarterTag = quarterTag,
            FreshnessInfo = freshnessInfo,
            Rates = rateDtos
        };
    }

    public async Task<LiveGoldPriceDto> GetLiveGoldPricesAsync(CancellationToken ct = default)
    {
        lock (_goldCacheLock)
        {
            if (_cachedGoldPrice != null && DateTime.UtcNow < _goldCacheExpiryUtc)
            {
                return _cachedGoldPrice;
            }
        }

        try
        {
            using var timeoutCts = CancellationTokenSource.CreateLinkedTokenSource(ct);
            timeoutCts.CancelAfter(TimeSpan.FromSeconds(5));

            var goldTask = _httpClient.GetStringAsync("https://api.gold-api.com/price/XAU", timeoutCts.Token);
            var fxTask = _httpClient.GetStringAsync("https://api.frankfurter.dev/v1/latest?base=USD&symbols=INR", timeoutCts.Token);

            await Task.WhenAll(goldTask, fxTask);

            using var goldDoc = JsonDocument.Parse(await goldTask);
            using var fxDoc = JsonDocument.Parse(await fxTask);

            decimal xauUsd = goldDoc.RootElement.TryGetProperty("price", out var priceEl)
                ? priceEl.GetDecimal()
                : 0m;

            decimal usdInr = 0m;
            if (fxDoc.RootElement.TryGetProperty("rates", out var ratesEl) &&
                ratesEl.TryGetProperty("INR", out var inrEl))
            {
                usdInr = inrEl.GetDecimal();
            }

            if (xauUsd > 500m && xauUsd < 15000m && usdInr > 40m && usdInr < 250m)
            {
                decimal rawInrPerGram = (xauUsd / GramsPerTroyOunce) * usdInr;
                decimal price24k = Math.Round(rawInrPerGram * IndiaGoldDutyAndGstMultiplier, 0);
                decimal price22k = Math.Round(price24k * (22m / 24m), 0);
                decimal price18k = Math.Round(price24k * (18m / 24m), 0);
                var now = DateTime.UtcNow;

                var liveResult = new LiveGoldPriceDto
                {
                    IsLive = true,
                    Origin = RateOrigin.Live.ToString(),
                    Price24KPerGram = price24k,
                    Price22KPerGram = price22k,
                    Price18KPerGram = price18k,
                    SpotUsdPerOunce = Math.Round(xauUsd, 2),
                    UsdToInrRate = Math.Round(usdInr, 2),
                    Source = "gold-api.com (XAU/USD) + Frankfurter ECB (USD/INR)",
                    OriginNote = $"Live spot ${xauUsd:N2}/oz × ₹{usdInr:N2}/USD (+9.18% India customs & GST parity)",
                    FetchedAt = now
                };

                lock (_goldCacheLock)
                {
                    _cachedGoldPrice = liveResult;
                    _goldCacheExpiryUtc = now.AddMinutes(15);
                }

                return liveResult;
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Live gold price fetch failed; falling back to default benchmarks.");
        }

        return new LiveGoldPriceDto
        {
            IsLive = false,
            Origin = RateOrigin.Default.ToString(),
            Price24KPerGram = 7800m,
            Price22KPerGram = 7150m,
            Price18KPerGram = 5850m,
            SpotUsdPerOunce = null,
            UsdToInrRate = null,
            Source = "Default Benchmark",
            OriginNote = "Live gold feed unavailable — showing default Indian benchmarks",
            FetchedAt = null
        };
    }

    private async Task<(decimal? Cagr, string Note)> FetchFiveYearCagrFromMfApiAsync(string schemeCode, CancellationToken ct)
    {
        try
        {
            using var timeoutCts = CancellationTokenSource.CreateLinkedTokenSource(ct);
            timeoutCts.CancelAfter(TimeSpan.FromSeconds(6));

            using var response = await _httpClient.GetAsync($"https://api.mfapi.in/mf/{schemeCode}", timeoutCts.Token);
            if (!response.IsSuccessStatusCode)
            {
                return (null, $"HTTP {(int)response.StatusCode}");
            }

            await using var stream = await response.Content.ReadAsStreamAsync(timeoutCts.Token);
            using var doc = await JsonDocument.ParseAsync(stream, cancellationToken: timeoutCts.Token);

            if (!doc.RootElement.TryGetProperty("data", out var dataEl) || dataEl.ValueKind != JsonValueKind.Array)
            {
                return (null, "Missing NAV history");
            }

            var parsedPoints = new List<(DateTime Date, decimal Nav)>();
            foreach (var item in dataEl.EnumerateArray())
            {
                if (!item.TryGetProperty("date", out var dEl) || !item.TryGetProperty("nav", out var nEl))
                    continue;

                if (DateTime.TryParseExact(dEl.GetString(), "dd-MM-yyyy", CultureInfo.InvariantCulture, DateTimeStyles.None, out var dt) &&
                    decimal.TryParse(nEl.GetString(), NumberStyles.Any, CultureInfo.InvariantCulture, out var nav) &&
                    nav > 0m)
                {
                    parsedPoints.Add((dt, nav));
                }
            }

            if (parsedPoints.Count < 2)
            {
                return (null, "Insufficient NAV points");
            }

            var ordered = parsedPoints.OrderByDescending(p => p.Date).ToList();
            var latest = ordered[0];
            var targetPastDate = latest.Date.AddYears(-5);

            // Pick closest trading day around 5 years ago, requiring at least ~4 years of track record
            var minPastCutoff = latest.Date.AddYears(-4);
            var pastCandidate = ordered
                .Where(p => p.Date <= minPastCutoff)
                .OrderBy(p => Math.Abs((p.Date - targetPastDate).TotalDays))
                .FirstOrDefault();

            if (pastCandidate.Nav <= 0m)
            {
                return (null, "Less than 4Y NAV history");
            }

            double days = (latest.Date - pastCandidate.Date).TotalDays;
            if (days < 1400)
            {
                return (null, "Insufficient 5Y window");
            }

            double years = days / 365.25;
            double cagr = (Math.Pow((double)(latest.Nav / pastCandidate.Nav), 1.0 / years) - 1.0) * 100.0;
            decimal rounded = Math.Round((decimal)cagr, 2);

            if (rounded <= 0m || rounded > 40m)
            {
                return (null, $"Out-of-bounds CAGR {rounded}%");
            }

            string note = $"Live 5Y CAGR ({pastCandidate.Date:MMM yyyy}–{latest.Date:MMM yyyy}) via AMFI";
            return (rounded, note);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed fetching AMFI 5Y CAGR for scheme {SchemeCode}", schemeCode);
            return (null, ex is OperationCanceledException ? "Request timed out" : "Network error");
        }
    }
}
