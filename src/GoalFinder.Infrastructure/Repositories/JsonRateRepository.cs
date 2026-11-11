using System.Collections.Concurrent;
using System.Text.Json;
using System.Text.Json.Serialization;
using GoalFinder.Application.Interfaces;
using GoalFinder.Domain.Entities;
using GoalFinder.Domain.Enums;
using GoalFinder.Infrastructure.Data;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace GoalFinder.Infrastructure.Repositories;

public class RatesConfigFileModel
{
    public string QuarterTag { get; set; } = "Jul–Sep 2026";
    public string FreshnessInfo { get; set; } = "Rates last verified: Jul–Sep 2026 Quarter (Small-savings rates review: 30 Sept 2026)";
    public List<EffectiveRateDto> Rates { get; set; } = new();
}

public class EffectiveRateDto
{
    public string InstrumentId { get; set; } = string.Empty;
    public decimal RatePercent { get; set; }
    public DateTime EffectiveFrom { get; set; }
    public DateTime? EffectiveTo { get; set; }
    public string Compounding { get; set; } = "Annually";
    public string Source { get; set; } = string.Empty;
    public string QuarterTag { get; set; } = "Jul–Sep 2026";
}

public class JsonRateRepository : IRateRepository
{
    private readonly string _configFilePath;
    private readonly ILogger<JsonRateRepository> _logger;
    private readonly ConcurrentDictionary<InstrumentId, EffectiveRate> _rates = new();
    private string _quarterTag = "Jul–Sep 2026";
    private string _freshnessInfo = "Rates last verified: Jul–Sep 2026 Quarter (Small-savings rates review: 30 Sept 2026)";
    private readonly object _lock = new();

    public JsonRateRepository(IHostEnvironment env, ILogger<JsonRateRepository> logger)
    {
        _logger = logger;
        
        // Find configuration path (look in current dir, AppContext, or ContentRoot)
        string basePath = env.ContentRootPath;
        string directPath = Path.Combine(basePath, "Configuration", "rates-config.json");
        string infraPath = Path.Combine(basePath, "..", "GoalFinder.Infrastructure", "Configuration", "rates-config.json");
        string localPath = Path.Combine(AppContext.BaseDirectory, "Configuration", "rates-config.json");

        if (File.Exists(directPath))
            _configFilePath = directPath;
        else if (File.Exists(infraPath))
            _configFilePath = Path.GetFullPath(infraPath);
        else if (File.Exists(localPath))
            _configFilePath = localPath;
        else
            _configFilePath = directPath;

        LoadRates();
    }

    private void LoadRates()
    {
        try
        {
            if (File.Exists(_configFilePath))
            {
                string json = File.ReadAllText(_configFilePath);
                var options = new JsonSerializerOptions
                {
                    PropertyNameCaseInsensitive = true,
                    Converters = { new JsonStringEnumConverter() }
                };

                var model = JsonSerializer.Deserialize<RatesConfigFileModel>(json, options);
                if (model != null && model.Rates.Count > 0)
                {
                    _quarterTag = model.QuarterTag;
                    _freshnessInfo = model.FreshnessInfo;

                    foreach (var item in model.Rates)
                    {
                        if (Enum.TryParse<InstrumentId>(item.InstrumentId, true, out var instId))
                        {
                            Enum.TryParse<CompoundingFrequency>(item.Compounding, true, out var comp);
                            _rates[instId] = new EffectiveRate
                            {
                                InstrumentId = instId,
                                RatePercent = item.RatePercent,
                                EffectiveFrom = item.EffectiveFrom,
                                EffectiveTo = item.EffectiveTo,
                                Compounding = comp,
                                Source = item.Source,
                                QuarterTag = item.QuarterTag
                            };
                        }
                    }
                    _logger.LogInformation("Loaded {Count} active rates from {Path} for quarter {Quarter}", _rates.Count, _configFilePath, _quarterTag);
                    return;
                }
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed reading {Path}, falling back to defaults", _configFilePath);
        }

        // Fallback defaults
        PopulateDefaultRates();
    }

    private void PopulateDefaultRates()
    {
        _rates[InstrumentId.PPF] = new EffectiveRate { InstrumentId = InstrumentId.PPF, RatePercent = 7.1m, QuarterTag = "Jul–Sep 2026", Source = "MoF Circular" };
        _rates[InstrumentId.EPF_VPF] = new EffectiveRate { InstrumentId = InstrumentId.EPF_VPF, RatePercent = 8.25m, QuarterTag = "Jul–Sep 2026", Source = "EPFO" };
        _rates[InstrumentId.SukanyaSamriddhi] = new EffectiveRate { InstrumentId = InstrumentId.SukanyaSamriddhi, RatePercent = 8.2m, QuarterTag = "Jul–Sep 2026", Source = "MoF Circular" };
        _rates[InstrumentId.NSC_5Yr] = new EffectiveRate { InstrumentId = InstrumentId.NSC_5Yr, RatePercent = 7.7m, QuarterTag = "Jul–Sep 2026", Source = "MoF Circular" };
        _rates[InstrumentId.SCSS] = new EffectiveRate { InstrumentId = InstrumentId.SCSS, RatePercent = 8.2m, QuarterTag = "Jul–Sep 2026", Source = "MoF Circular" };
        _rates[InstrumentId.PostOfficeTD_5Yr] = new EffectiveRate { InstrumentId = InstrumentId.PostOfficeTD_5Yr, RatePercent = 7.5m, QuarterTag = "Jul–Sep 2026", Source = "DoP Table" };
        _rates[InstrumentId.PostOfficeMIS] = new EffectiveRate { InstrumentId = InstrumentId.PostOfficeMIS, RatePercent = 7.4m, QuarterTag = "Jul–Sep 2026", Source = "DoP Table" };
        _rates[InstrumentId.KVP] = new EffectiveRate { InstrumentId = InstrumentId.KVP, RatePercent = 7.5m, QuarterTag = "Jul–Sep 2026", Source = "DoP Table" };
        _rates[InstrumentId.SavingsAccount] = new EffectiveRate { InstrumentId = InstrumentId.SavingsAccount, RatePercent = 3.5m, QuarterTag = "Jul–Sep 2026", Source = "Bank Average" };
        _rates[InstrumentId.BankFD] = new EffectiveRate { InstrumentId = InstrumentId.BankFD, RatePercent = 7.0m, QuarterTag = "Jul–Sep 2026", Source = "Bank Card Rates" };
        _rates[InstrumentId.TaxSaverFD_5Yr] = new EffectiveRate { InstrumentId = InstrumentId.TaxSaverFD_5Yr, RatePercent = 6.8m, QuarterTag = "Jul–Sep 2026", Source = "Bank Card Rates" };
        _rates[InstrumentId.RecurringDeposit] = new EffectiveRate { InstrumentId = InstrumentId.RecurringDeposit, RatePercent = 6.8m, QuarterTag = "Jul–Sep 2026", Source = "Bank Card Rates" };
        _rates[InstrumentId.LiquidFund] = new EffectiveRate { InstrumentId = InstrumentId.LiquidFund, RatePercent = 6.6m, QuarterTag = "Jul–Sep 2026", Source = "Money Market" };
        _rates[InstrumentId.DebtMutualFund_Short] = new EffectiveRate { InstrumentId = InstrumentId.DebtMutualFund_Short, RatePercent = 7.2m, QuarterTag = "Jul–Sep 2026", Source = "AMFI YTM" };
        _rates[InstrumentId.CorporateBondFund] = new EffectiveRate { InstrumentId = InstrumentId.CorporateBondFund, RatePercent = 7.4m, QuarterTag = "Jul–Sep 2026", Source = "Corporate Bond YTM" };
        _rates[InstrumentId.ArbitrageFund] = new EffectiveRate { InstrumentId = InstrumentId.ArbitrageFund, RatePercent = 7.1m, QuarterTag = "Jul–Sep 2026", Source = "Arbitrage Category 1-Yr Average" };
        _rates[InstrumentId.BalancedAdvantageFund] = new EffectiveRate { InstrumentId = InstrumentId.BalancedAdvantageFund, RatePercent = 10.2m, QuarterTag = "Jul–Sep 2026", Source = "BAF Category CAGR" };

        _rates[InstrumentId.AggressiveHybridFund] = new EffectiveRate { InstrumentId = InstrumentId.AggressiveHybridFund, RatePercent = 11.2m, QuarterTag = "Jul–Sep 2026", Source = "Hybrid CAGR" };
        _rates[InstrumentId.MultiAssetAllocationFund] = new EffectiveRate { InstrumentId = InstrumentId.MultiAssetAllocationFund, RatePercent = 10.5m, QuarterTag = "Jul–Sep 2026", Source = "Multi-Asset CAGR" };
        _rates[InstrumentId.IndexFund_Nifty50] = new EffectiveRate { InstrumentId = InstrumentId.IndexFund_Nifty50, RatePercent = 11.8m, QuarterTag = "Jul–Sep 2026", Source = "Nifty 50 CAGR" };
        _rates[InstrumentId.IndexFund_Nifty500] = new EffectiveRate { InstrumentId = InstrumentId.IndexFund_Nifty500, RatePercent = 12.0m, QuarterTag = "Jul–Sep 2026", Source = "Index CAGR" };
        _rates[InstrumentId.FlexiCapFund] = new EffectiveRate { InstrumentId = InstrumentId.FlexiCapFund, RatePercent = 12.8m, QuarterTag = "Jul–Sep 2026", Source = "Category CAGR" };
        _rates[InstrumentId.LargeAndMidCapFund] = new EffectiveRate { InstrumentId = InstrumentId.LargeAndMidCapFund, RatePercent = 13.2m, QuarterTag = "Jul–Sep 2026", Source = "Category CAGR" };
        _rates[InstrumentId.ELSS] = new EffectiveRate { InstrumentId = InstrumentId.ELSS, RatePercent = 12.8m, QuarterTag = "Jul–Sep 2026", Source = "Category CAGR" };
        _rates[InstrumentId.MidCapFund] = new EffectiveRate { InstrumentId = InstrumentId.MidCapFund, RatePercent = 14.5m, QuarterTag = "Jul–Sep 2026", Source = "Mid Cap CAGR" };
        _rates[InstrumentId.SmallCapFund] = new EffectiveRate { InstrumentId = InstrumentId.SmallCapFund, RatePercent = 16.0m, QuarterTag = "Jul–Sep 2026", Source = "Small Cap CAGR" };
        _rates[InstrumentId.GoldETF] = new EffectiveRate { InstrumentId = InstrumentId.GoldETF, RatePercent = 9.0m, QuarterTag = "Jul–Sep 2026", Source = "Gold CAGR" };
        _rates[InstrumentId.GoldMutualFund] = new EffectiveRate { InstrumentId = InstrumentId.GoldMutualFund, RatePercent = 8.8m, QuarterTag = "Jul–Sep 2026", Source = "Gold FoF" };
        _rates[InstrumentId.REITs_InvITs] = new EffectiveRate { InstrumentId = InstrumentId.REITs_InvITs, RatePercent = 8.0m, QuarterTag = "Jul–Sep 2026", Source = "Yield + Growth" };
        _rates[InstrumentId.GSecs_RetailDirect] = new EffectiveRate { InstrumentId = InstrumentId.GSecs_RetailDirect, RatePercent = 7.15m, QuarterTag = "Jul–Sep 2026", Source = "RBI Benchmark" };
    }

    public Task<IReadOnlyList<Instrument>> GetAllInstrumentsAsync(CancellationToken ct = default)
    {
        return Task.FromResult<IReadOnlyList<Instrument>>(InstrumentCatalog.Instruments);
    }

    public Task<IReadOnlyDictionary<InstrumentId, EffectiveRate>> GetActiveRatesAsync(CancellationToken ct = default)
    {
        return Task.FromResult<IReadOnlyDictionary<InstrumentId, EffectiveRate>>(_rates);
    }

    public Task<IReadOnlyDictionary<InstrumentId, TaxRule>> GetActiveTaxRulesAsync(CancellationToken ct = default)
    {
        return Task.FromResult<IReadOnlyDictionary<InstrumentId, TaxRule>>(TaxRulesCatalog.Rules);
    }

    public Task<string> GetQuarterTagAsync(CancellationToken ct = default)
    {
        return Task.FromResult(_quarterTag);
    }

    public Task<string> GetFreshnessInfoAsync(CancellationToken ct = default)
    {
        return Task.FromResult(_freshnessInfo);
    }

    public Task UpdateRateAsync(InstrumentId instrumentId, decimal newRatePercent, CancellationToken ct = default)
    {
        lock (_lock)
        {
            if (_rates.TryGetValue(instrumentId, out var existing))
            {
                existing.RatePercent = newRatePercent;
            }
            else
            {
                _rates[instrumentId] = new EffectiveRate
                {
                    InstrumentId = instrumentId,
                    RatePercent = newRatePercent,
                    QuarterTag = _quarterTag
                };
            }

            PersistToFileLocked();
        }

        return Task.CompletedTask;
    }

    public Task SaveConfigurationAsync(
        string quarterTag,
        string freshnessInfo,
        IReadOnlyList<GoalFinder.Application.DTOs.RateItemUpdateDto> rateUpdates,
        CancellationToken ct = default)
    {
        lock (_lock)
        {
            if (!string.IsNullOrWhiteSpace(quarterTag))
                _quarterTag = quarterTag;

            if (!string.IsNullOrWhiteSpace(freshnessInfo))
                _freshnessInfo = freshnessInfo;

            foreach (var update in rateUpdates)
            {
                if (_rates.TryGetValue(update.InstrumentId, out var existing))
                {
                    existing.RatePercent = update.RatePercent;
                    existing.Compounding = update.Compounding;
                    if (!string.IsNullOrWhiteSpace(update.Source))
                        existing.Source = update.Source;
                    existing.QuarterTag = _quarterTag;
                }
                else
                {
                    _rates[update.InstrumentId] = new EffectiveRate
                    {
                        InstrumentId = update.InstrumentId,
                        RatePercent = update.RatePercent,
                        Compounding = update.Compounding,
                        Source = update.Source,
                        QuarterTag = _quarterTag
                    };
                }
            }

            PersistToFileLocked();
        }

        return Task.CompletedTask;
    }

    public Task ResetToDefaultsAsync(CancellationToken ct = default)
    {
        lock (_lock)
        {
            _quarterTag = "Jul–Sep 2026";
            _freshnessInfo = "Rates last verified: Jul–Sep 2026 Quarter (Small-savings rates review: 30 Sept 2026)";
            _rates.Clear();
            PopulateDefaultRates();
            PersistToFileLocked();
        }

        return Task.CompletedTask;
    }

    private void PersistToFileLocked()
    {
        try
        {
            var model = new RatesConfigFileModel
            {
                QuarterTag = _quarterTag,
                FreshnessInfo = _freshnessInfo,
                Rates = _rates.Values.Select(r => new EffectiveRateDto
                {
                    InstrumentId = r.InstrumentId.ToString(),
                    RatePercent = r.RatePercent,
                    EffectiveFrom = r.EffectiveFrom,
                    EffectiveTo = r.EffectiveTo,
                    Compounding = r.Compounding.ToString(),
                    Source = r.Source,
                    QuarterTag = r.QuarterTag
                }).ToList()
            };

            string dir = Path.GetDirectoryName(_configFilePath)!;
            if (!Directory.Exists(dir)) Directory.CreateDirectory(dir);

            string json = JsonSerializer.Serialize(model, new JsonSerializerOptions { WriteIndented = true });
            File.WriteAllText(_configFilePath, json);
            _logger.LogInformation("Successfully persisted rate configuration to {Path}", _configFilePath);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to persist rate configuration to {Path}", _configFilePath);
        }
    }
}
