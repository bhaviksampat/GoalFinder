using System.Collections.Concurrent;
using System.Text.Json;
using System.Text.Json.Serialization;
using GoalFinder.Application.Interfaces;
using GoalFinder.Domain.Entities;
using GoalFinder.Domain.Enums;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace GoalFinder.Infrastructure.Repositories;

public class JsonInvestmentRepository : IInvestmentRepository
{
    private readonly string _configFilePath;
    private readonly ILogger<JsonInvestmentRepository> _logger;
    private readonly ConcurrentDictionary<Guid, UserInvestment> _investments = new();
    private readonly object _lock = new();

    public JsonInvestmentRepository(IHostEnvironment env, ILogger<JsonInvestmentRepository> logger)
    {
        _logger = logger;

        string basePath = env.ContentRootPath;
        string directPath = Path.Combine(basePath, "Configuration", "investments.json");
        string infraPath = Path.Combine(basePath, "..", "GoalFinder.Infrastructure", "Configuration", "investments.json");
        string localPath = Path.Combine(AppContext.BaseDirectory, "Configuration", "investments.json");

        if (File.Exists(directPath))
            _configFilePath = directPath;
        else if (File.Exists(infraPath))
            _configFilePath = Path.GetFullPath(infraPath);
        else if (File.Exists(localPath))
            _configFilePath = localPath;
        else
            _configFilePath = directPath;

        LoadInvestments();
    }

    private void LoadInvestments()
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

                var items = JsonSerializer.Deserialize<List<UserInvestment>>(json, options);
                if (items != null && items.Count > 0)
                {
                    _investments.Clear();
                    foreach (var item in items)
                    {
                        _investments[item.Id] = item;
                    }
                    _logger.LogInformation("Loaded {Count} investments from {Path}", _investments.Count, _configFilePath);
                    return;
                }
            }

            // Fallback: Populate default demo investments
            PopulateDefaultSeed();
            PersistToFileLocked();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to load investments from {Path}, using fallback seed.", _configFilePath);
            PopulateDefaultSeed();
        }
    }

    private void PopulateDefaultSeed()
    {
        _investments.Clear();
        var seeds = new List<UserInvestment>
        {
            new(
                id: Guid.Parse("11111111-1111-1111-1111-111111111111"),
                userName: "Bhavik",
                instrumentType: InstrumentId.PPF,
                platform: "SBI Main Branch",
                investedAmount: 500000m,
                startDate: new DateTime(2021, 4, 1, 0, 0, 0, DateTimeKind.Utc),
                maturityDate: new DateTime(2036, 4, 1, 0, 0, 0, DateTimeKind.Utc),
                goalTag: GoalType.Retirement,
                notes: "Primary long-term sovereign wealth anchor. Locked 15 yrs. Do not break before 2036.",
                status: InvestmentStatus.Active,
                monthlySipAmount: 12500m
            ),
            new(
                id: Guid.Parse("22222222-2222-2222-2222-222222222222"),
                userName: "Bhavik",
                instrumentType: InstrumentId.FlexiCapFund,
                platform: "Zerodha Coin",
                investedAmount: 800000m,
                startDate: new DateTime(2022, 1, 10, 0, 0, 0, DateTimeKind.Utc),
                maturityDate: new DateTime(2035, 1, 10, 0, 0, 0, DateTimeKind.Utc),
                goalTag: GoalType.Retirement,
                notes: "Parag Parikh Flexi Cap Fund. Equity sleeve for compounding.",
                status: InvestmentStatus.Active,
                monthlySipAmount: 15000m
            ),
            new(
                id: Guid.Parse("33333333-3333-3333-3333-333333333333"),
                userName: "Bhavik",
                instrumentType: InstrumentId.BankFD,
                platform: "HDFC Bank NetBanking",
                investedAmount: 300000m,
                startDate: new DateTime(2024, 3, 1, 0, 0, 0, DateTimeKind.Utc),
                maturityDate: new DateTime(2027, 3, 1, 0, 0, 0, DateTimeKind.Utc),
                goalTag: GoalType.EmergencyFund,
                notes: "3-year cumulative deposit. Emergency liquidity reserve.",
                status: InvestmentStatus.Active,
                monthlySipAmount: null
            ),
            new(
                id: Guid.Parse("44444444-4444-4444-4444-444444444444"),
                userName: "Priya",
                instrumentType: InstrumentId.SukanyaSamriddhi,
                platform: "Post Office Wakad",
                investedAmount: 450000m,
                startDate: new DateTime(2020, 5, 15, 0, 0, 0, DateTimeKind.Utc),
                maturityDate: new DateTime(2041, 5, 15, 0, 0, 0, DateTimeKind.Utc),
                goalTag: GoalType.ChildEducationMarriage,
                notes: "Ananya higher education fund. 8.2% tax-free EEE return. Do not break!",
                status: InvestmentStatus.Active,
                monthlySipAmount: 10000m
            ),
            new(
                id: Guid.Parse("55555555-5555-5555-5555-555555555555"),
                userName: "Priya",
                instrumentType: InstrumentId.BalancedAdvantageFund,
                platform: "Groww",
                investedAmount: 350000m,
                startDate: new DateTime(2023, 6, 1, 0, 0, 0, DateTimeKind.Utc),
                maturityDate: new DateTime(2032, 6, 1, 0, 0, 0, DateTimeKind.Utc),
                goalTag: GoalType.ChildEducationMarriage,
                notes: "ICICI Prudential BAF. Dynamic asset allocation for college fund.",
                status: InvestmentStatus.Active,
                monthlySipAmount: 8000m
            ),
            new(
                id: Guid.Parse("66666666-6666-6666-6666-666666666666"),
                userName: "Rajesh",
                instrumentType: InstrumentId.SCSS,
                platform: "Post Office Shivajinagar",
                investedAmount: 1500000m,
                startDate: new DateTime(2023, 1, 10, 0, 0, 0, DateTimeKind.Utc),
                maturityDate: new DateTime(2028, 1, 10, 0, 0, 0, DateTimeKind.Utc),
                goalTag: GoalType.MediumGoal,
                notes: "Senior Citizen Savings Scheme. 8.2% quarterly pension income payout.",
                status: InvestmentStatus.Active,
                monthlySipAmount: null
            )
        };

        foreach (var s in seeds)
        {
            _investments[s.Id] = s;
        }
    }

    public Task<IReadOnlyList<UserInvestment>> GetAllAsync(CancellationToken ct = default)
    {
        return Task.FromResult<IReadOnlyList<UserInvestment>>(_investments.Values.ToList());
    }

    public Task<UserInvestment?> GetByIdAsync(Guid id, CancellationToken ct = default)
    {
        _investments.TryGetValue(id, out var item);
        return Task.FromResult(item);
    }

    public Task<UserInvestment> CreateAsync(UserInvestment investment, CancellationToken ct = default)
    {
        lock (_lock)
        {
            if (investment.Id == Guid.Empty)
            {
                investment.Id = Guid.NewGuid();
            }

            investment.CreatedAt = DateTime.UtcNow;
            investment.UpdatedAt = DateTime.UtcNow;

            _investments[investment.Id] = investment;
            PersistToFileLocked();
        }

        return Task.FromResult(investment);
    }

    public Task<UserInvestment?> UpdateAsync(UserInvestment investment, CancellationToken ct = default)
    {
        lock (_lock)
        {
            if (!_investments.ContainsKey(investment.Id))
            {
                return Task.FromResult<UserInvestment?>(null);
            }

            investment.UpdatedAt = DateTime.UtcNow;
            _investments[investment.Id] = investment;
            PersistToFileLocked();
        }

        return Task.FromResult<UserInvestment?>(investment);
    }

    public Task<bool> DeleteAsync(Guid id, CancellationToken ct = default)
    {
        bool removed = false;
        lock (_lock)
        {
            removed = _investments.TryRemove(id, out _);
            if (removed)
            {
                PersistToFileLocked();
            }
        }

        return Task.FromResult(removed);
    }

    private void PersistToFileLocked()
    {
        try
        {
            var list = _investments.Values.OrderByDescending(x => x.CreatedAt).ToList();
            string? dir = Path.GetDirectoryName(_configFilePath);
            if (!string.IsNullOrEmpty(dir) && !Directory.Exists(dir))
            {
                Directory.CreateDirectory(dir);
            }

            var options = new JsonSerializerOptions
            {
                WriteIndented = true,
                Converters = { new JsonStringEnumConverter() }
            };

            string json = JsonSerializer.Serialize(list, options);
            File.WriteAllText(_configFilePath, json);
            _logger.LogInformation("Successfully persisted {Count} investments to {Path}", list.Count, _configFilePath);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to persist investments to {Path}", _configFilePath);
        }
    }
}
