using GoalFinder.Application.DTOs;
using GoalFinder.Application.Interfaces;
using GoalFinder.Application.Services;
using GoalFinder.Domain.Entities;
using GoalFinder.Domain.Enums;
using GoalFinder.Domain.Services;
using Xunit;

namespace GoalFinder.Tests;

public class InMemoryInvestmentRepository : IInvestmentRepository
{
    private readonly Dictionary<Guid, UserInvestment> _store = new();

    public Task<IReadOnlyList<UserInvestment>> GetAllAsync(CancellationToken ct = default)
    {
        return Task.FromResult<IReadOnlyList<UserInvestment>>(_store.Values.ToList());
    }

    public Task<UserInvestment?> GetByIdAsync(Guid id, CancellationToken ct = default)
    {
        _store.TryGetValue(id, out var item);
        return Task.FromResult(item);
    }

    public Task<UserInvestment> CreateAsync(UserInvestment investment, CancellationToken ct = default)
    {
        if (investment.Id == Guid.Empty)
        {
            investment.Id = Guid.NewGuid();
        }
        _store[investment.Id] = investment;
        return Task.FromResult(investment);
    }

    public Task<UserInvestment?> UpdateAsync(UserInvestment investment, CancellationToken ct = default)
    {
        if (!_store.ContainsKey(investment.Id)) return Task.FromResult<UserInvestment?>(null);
        _store[investment.Id] = investment;
        return Task.FromResult<UserInvestment?>(investment);
    }

    public Task<bool> DeleteAsync(Guid id, CancellationToken ct = default)
    {
        return Task.FromResult(_store.Remove(id));
    }
}

public class InvestmentServiceTests
{
    private readonly IInvestmentService _service;
    private readonly InMemoryInvestmentRepository _repo;

    public InvestmentServiceTests()
    {
        _repo = new InMemoryInvestmentRepository();
        var rateRepo = new TestRateRepository();
        var sipCalc = new SipCalculator();
        _service = new InvestmentService(_repo, rateRepo, sipCalc);
    }

    [Fact]
    public async Task CreateAsync_ValidDto_CreatesAndReturnsComputedFields()
    {
        var dto = new CreateInvestmentDto
        {
            UserName = "Bhavik",
            InstrumentType = InstrumentId.PPF,
            Platform = "SBI",
            InvestedAmount = 500000m,
            StartDate = DateTime.UtcNow.AddYears(-2),
            MaturityDate = DateTime.UtcNow.AddYears(13),
            GoalTag = GoalType.Retirement,
            Notes = "Long term tax free",
            Status = InvestmentStatus.Active
        };

        var result = await _service.CreateAsync(dto);

        Assert.NotEqual(Guid.Empty, result.Id);
        Assert.Equal("Bhavik", result.UserName);
        Assert.Equal(InstrumentId.PPF, result.InstrumentType);
        Assert.Equal("Public Provident Fund (PPF)", result.InstrumentName);
        Assert.Equal(500000m, result.InvestedAmount);
        Assert.True(result.EstimatedCurrentValue > 500000m, "Estimated current value should compound over 2 years");
        Assert.Equal("LongTerm", result.MaturityUrgency);
    }

    [Fact]
    public async Task GetDashboardAsync_AggregatesTotalsByGoalAndUser()
    {
        // Add investment for Bhavik (Retirement)
        await _service.CreateAsync(new CreateInvestmentDto
        {
            UserName = "Bhavik",
            InstrumentType = InstrumentId.PPF,
            Platform = "SBI",
            InvestedAmount = 600000m,
            StartDate = DateTime.UtcNow.AddYears(-1),
            MaturityDate = DateTime.UtcNow.AddYears(14),
            GoalTag = GoalType.Retirement,
            Status = InvestmentStatus.Active
        });

        // Add investment for Priya (Child Education, maturing in 6 months)
        await _service.CreateAsync(new CreateInvestmentDto
        {
            UserName = "Priya",
            InstrumentType = InstrumentId.BankFD,
            Platform = "HDFC",
            InvestedAmount = 400000m,
            StartDate = DateTime.UtcNow.AddMonths(-6),
            MaturityDate = DateTime.UtcNow.AddMonths(6),
            GoalTag = GoalType.ChildEducationMarriage,
            Status = InvestmentStatus.Active
        });

        var dashboard = await _service.GetDashboardAsync();

        Assert.Equal(1000000m, dashboard.TotalInvested);
        Assert.Equal(2, dashboard.TotalActiveInvestments);
        Assert.Equal(2, dashboard.UniqueUsersCount);
        Assert.Equal(1, dashboard.MaturingWithin1YearCount); // Priya's FD is in 6 months

        // Check goal breakdown
        Assert.Equal(2, dashboard.ByGoal.Count);
        var retirementGoal = dashboard.ByGoal.FirstOrDefault(g => g.GoalTag == GoalType.Retirement);
        Assert.NotNull(retirementGoal);
        Assert.Equal(600000m, retirementGoal.TotalInvested);
        Assert.Equal(60.0m, retirementGoal.Percentage);

        // Check user breakdown
        Assert.Equal(2, dashboard.ByUser.Count);
        var bhavikUser = dashboard.ByUser.FirstOrDefault(u => u.UserName == "Bhavik");
        Assert.NotNull(bhavikUser);
        Assert.Equal(600000m, bhavikUser.TotalInvested);
    }

    [Fact]
    public async Task UpdateAsync_ModifiesExistingRecord()
    {
        var created = await _service.CreateAsync(new CreateInvestmentDto
        {
            UserName = "Bhavik",
            InstrumentType = InstrumentId.BankFD,
            Platform = "ICICI",
            InvestedAmount = 200000m,
            StartDate = DateTime.UtcNow.AddYears(-1),
            MaturityDate = DateTime.UtcNow.AddYears(2),
            GoalTag = GoalType.EmergencyFund,
            Status = InvestmentStatus.Active
        });

        var updateDto = new UpdateInvestmentDto
        {
            UserName = "Bhavik",
            InstrumentType = InstrumentId.BankFD,
            Platform = "ICICI",
            InvestedAmount = 250000m, // Increased
            StartDate = created.StartDate,
            MaturityDate = created.MaturityDate,
            GoalTag = GoalType.EmergencyFund,
            Notes = "Added ₹50k to FD",
            Status = InvestmentStatus.Active
        };

        var updated = await _service.UpdateAsync(created.Id, updateDto);

        Assert.NotNull(updated);
        Assert.Equal(250000m, updated.InvestedAmount);
        Assert.Equal("Added ₹50k to FD", updated.Notes);
    }

    [Fact]
    public async Task DeleteAsync_RemovesItemFromRepository()
    {
        var created = await _service.CreateAsync(new CreateInvestmentDto
        {
            UserName = "Bhavik",
            InstrumentType = InstrumentId.BankFD,
            Platform = "ICICI",
            InvestedAmount = 100000m,
            StartDate = DateTime.UtcNow,
            GoalTag = GoalType.ShortPurchase,
            Status = InvestmentStatus.Active
        });

        bool deleted = await _service.DeleteAsync(created.Id);
        Assert.True(deleted);

        var retrieved = await _service.GetByIdAsync(created.Id);
        Assert.Null(retrieved);
    }

    [Fact]
    public async Task GetAllAsync_FilterByUserAndGoal_FiltersAccurately()
    {
        await _service.CreateAsync(new CreateInvestmentDto
        {
            UserName = "Bhavik",
            InstrumentType = InstrumentId.PPF,
            Platform = "SBI",
            InvestedAmount = 100000m,
            StartDate = DateTime.UtcNow,
            GoalTag = GoalType.Retirement,
            Status = InvestmentStatus.Active
        });

        await _service.CreateAsync(new CreateInvestmentDto
        {
            UserName = "Priya",
            InstrumentType = InstrumentId.SukanyaSamriddhi,
            Platform = "Post Office",
            InvestedAmount = 200000m,
            StartDate = DateTime.UtcNow,
            GoalTag = GoalType.ChildEducationMarriage,
            Status = InvestmentStatus.Active
        });

        var bhavikOnly = await _service.GetAllAsync(userName: "Bhavik");
        Assert.Single(bhavikOnly);
        Assert.Equal("Bhavik", bhavikOnly[0].UserName);

        var childEdOnly = await _service.GetAllAsync(goalTag: GoalType.ChildEducationMarriage);
        Assert.Single(childEdOnly);
        Assert.Equal("Priya", childEdOnly[0].UserName);
    }

    [Fact]
    public async Task CreateAsync_WithStocksInstrument_MapsToStocksCategory()
    {
        var dto = new CreateInvestmentDto
        {
            UserName = "Bhavik",
            InstrumentType = InstrumentId.Stocks,
            Platform = "Zerodha Kite",
            InvestedAmount = 500000m,
            StartDate = DateTime.UtcNow,
            GoalTag = GoalType.GeneralWealth,
            Status = InvestmentStatus.Active,
            Notes = "Direct Bluechip and Growth Equities"
        };

        var created = await _service.CreateAsync(dto);

        Assert.NotNull(created);
        Assert.Equal(InstrumentId.Stocks, created.InstrumentType);
        Assert.Equal(InstrumentCategory.Stocks, created.Category);
        Assert.Equal("Stocks", created.CategoryName);
    }

    [Fact]
    public async Task CreateAsync_WithMutualFundsInstrument_MapsToMutualFundsCategory()
    {
        var dto = new CreateInvestmentDto
        {
            UserName = "Ananya",
            InstrumentType = InstrumentId.GeneralMutualFund,
            Platform = "Groww",
            InvestedAmount = 300000m,
            StartDate = DateTime.UtcNow,
            GoalTag = GoalType.GeneralWealth,
            Status = InvestmentStatus.Active,
            Notes = "Existing diversified MF portfolio with 7-8% XIRR"
        };

        var created = await _service.CreateAsync(dto);

        Assert.NotNull(created);
        Assert.Equal(InstrumentId.GeneralMutualFund, created.InstrumentType);
        Assert.Equal(InstrumentCategory.MutualFunds, created.Category);
        Assert.Equal("Mutual Funds", created.CategoryName);
        Assert.Equal(7.5m, created.EstimatedRatePercent);
    }

    [Fact]
    public async Task CreateAsync_WithPhysicalGold_ComputesApproximateValueFromGramsAndRate()
    {
        var dto = new CreateInvestmentDto
        {
            UserName = "Priya",
            InstrumentType = InstrumentId.PhysicalGold,
            Platform = "HDFC Bank Locker",
            InvestedAmount = 250000m,
            QuantityInGrams = 50m,
            CurrentPricePerGram = 7800m,
            StartDate = DateTime.UtcNow.AddYears(-3),
            GoalTag = GoalType.ChildEducationMarriage,
            Status = InvestmentStatus.Active,
            Notes = "24K gold coins & jewellery"
        };

        var created = await _service.CreateAsync(dto);

        Assert.NotNull(created);
        Assert.Equal(InstrumentId.PhysicalGold, created.InstrumentType);
        Assert.Equal(InstrumentCategory.PhysicalGold, created.Category);
        Assert.Equal("Physical Gold", created.CategoryName);
        Assert.Equal(50m, created.QuantityInGrams);
        Assert.Equal(7800m, created.CurrentPricePerGram);
        Assert.Equal(390000m, created.EstimatedCurrentValue);
        Assert.Equal(140000m, created.EstimatedGainLoss);
    }

    [Fact]
    public async Task AnalyzeBreakOrderAsync_RanksMaturedAndLiquidAboveLockedAndNoteProtected()
    {
        // 1. Locked ELSS (started 1 year ago, 3-yr statutory lock-in)
        await _service.CreateAsync(new CreateInvestmentDto
        {
            UserName = "Bhavik",
            InstrumentType = InstrumentId.ELSS,
            Platform = "Groww",
            InvestedAmount = 150000m,
            StartDate = DateTime.UtcNow.AddYears(-1),
            GoalTag = GoalType.GeneralWealth,
            Status = InvestmentStatus.Active,
            Notes = "Tax saver equity"
        });

        // 2. Open-ended Arbitrage Fund marked "Do not break before 2030"
        await _service.CreateAsync(new CreateInvestmentDto
        {
            UserName = "Priya",
            InstrumentType = InstrumentId.ArbitrageFund,
            Platform = "Zerodha Coin",
            InvestedAmount = 200000m,
            StartDate = DateTime.UtcNow.AddMonths(-6),
            GoalTag = GoalType.ChildEducationMarriage,
            Status = InvestmentStatus.Active,
            Notes = "Do not break before 2030!"
        });

        // 3. Matured Bank FD (ideal break #1)
        await _service.CreateAsync(new CreateInvestmentDto
        {
            UserName = "Bhavik",
            InstrumentType = InstrumentId.BankFD,
            Platform = "HDFC Bank",
            InvestedAmount = 120000m,
            StartDate = DateTime.UtcNow.AddYears(-2),
            MaturityDate = DateTime.UtcNow.AddDays(-15),
            GoalTag = GoalType.ShortPurchase,
            Status = InvestmentStatus.Matured,
            Notes = "Matured short term FD"
        });

        // 4. Open-ended Liquid Fund for Emergency Fund (ideal break #2)
        await _service.CreateAsync(new CreateInvestmentDto
        {
            UserName = "Priya",
            InstrumentType = InstrumentId.LiquidFund,
            Platform = "Kuvera",
            InvestedAmount = 150000m,
            StartDate = DateTime.UtcNow.AddMonths(-3),
            GoalTag = GoalType.EmergencyFund,
            Status = InvestmentStatus.Active,
            Notes = "Emergency cash buffer"
        });

        var plan = await _service.AnalyzeBreakOrderAsync(new BreakAdvisorRequestDto
        {
            AmountNeeded = 200000m
        });

        Assert.Equal(4, plan.RankedHoldings.Count);
        Assert.Equal(0m, plan.ShortfallAmount);

        // Top 2 must be Matured FD & Liquid Fund
        var first = plan.RankedHoldings[0];
        var second = plan.RankedHoldings[1];
        Assert.True(first.Investment.InstrumentType is InstrumentId.BankFD or InstrumentId.LiquidFund);
        Assert.True(second.Investment.InstrumentType is InstrumentId.BankFD or InstrumentId.LiquidFund);
        Assert.True(first.SuggestedWithdrawalAmount > 0m);
        Assert.True(second.SuggestedWithdrawalAmount > 0m);
        Assert.Equal(200000m, plan.RankedHoldings.Sum(x => x.SuggestedWithdrawalAmount));

        // Note-protected and Statutorily Locked must have 0 suggested withdrawal and sit at bottom
        var protectedItem = plan.RankedHoldings.First(x => x.Investment.InstrumentType == InstrumentId.ArbitrageFund);
        Assert.True(protectedItem.ProtectedByUserNote);
        Assert.Equal("LockedOrProtected", protectedItem.Tier);
        Assert.Equal(0m, protectedItem.SuggestedWithdrawalAmount);

        var lockedItem = plan.RankedHoldings.First(x => x.Investment.InstrumentType == InstrumentId.ELSS);
        Assert.True(lockedItem.IsStatutorilyLocked);
        Assert.Equal("LockedOrProtected", lockedItem.Tier);
        Assert.Equal(0m, lockedItem.SuggestedWithdrawalAmount);
    }

    [Fact]
    public async Task AnalyzeBreakOrderAsync_ReportsShortfall_WhenSafeHoldingsInsufficient()
    {
        await _service.CreateAsync(new CreateInvestmentDto
        {
            UserName = "Bhavik",
            InstrumentType = InstrumentId.LiquidFund,
            Platform = "Groww",
            InvestedAmount = 100000m,
            StartDate = DateTime.UtcNow,
            GoalTag = GoalType.EmergencyFund,
            Status = InvestmentStatus.Active
        });

        await _service.CreateAsync(new CreateInvestmentDto
        {
            UserName = "Bhavik",
            InstrumentType = InstrumentId.TaxSaverFD_5Yr,
            Platform = "SBI",
            InvestedAmount = 150000m,
            StartDate = DateTime.UtcNow.AddYears(-1),
            MaturityDate = DateTime.UtcNow.AddYears(4),
            GoalTag = GoalType.GeneralWealth,
            Status = InvestmentStatus.Active
        });

        var plan = await _service.AnalyzeBreakOrderAsync(new BreakAdvisorRequestDto
        {
            AmountNeeded = 180000m
        });

        Assert.Equal(100000m, plan.TotalSafelyAvailable);
        Assert.Equal(80000m, plan.ShortfallAmount);
    }
}
