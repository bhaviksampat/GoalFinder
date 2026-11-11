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
}
