using GoalFinder.Domain.Enums;

namespace GoalFinder.Domain.Entities;

public class UserInvestment
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string UserName { get; set; } = string.Empty;
    public InstrumentId InstrumentType { get; set; }
    public string Platform { get; set; } = string.Empty; // e.g. "SBI Bank", "Zerodha", "Groww", "Post Office"
    public decimal InvestedAmount { get; set; }
    public decimal? MonthlySipAmount { get; set; }
    public decimal? QuantityInGrams { get; set; }
    public decimal? CurrentPricePerGram { get; set; }
    public DateTime StartDate { get; set; }
    public DateTime? MaturityDate { get; set; }
    public GoalType GoalTag { get; set; } = GoalType.GeneralWealth;
    public string Notes { get; set; } = string.Empty; // e.g. "Locked till 2035 for kid education - do not break!"
    public InvestmentStatus Status { get; set; } = InvestmentStatus.Active;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public UserInvestment() { }

    public UserInvestment(
        Guid id,
        string userName,
        InstrumentId instrumentType,
        string platform,
        decimal investedAmount,
        DateTime startDate,
        DateTime? maturityDate = null,
        GoalType goalTag = GoalType.GeneralWealth,
        string notes = "",
        InvestmentStatus status = InvestmentStatus.Active,
        decimal? monthlySipAmount = null,
        decimal? quantityInGrams = null,
        decimal? currentPricePerGram = null)
    {
        Id = id == Guid.Empty ? Guid.NewGuid() : id;
        UserName = userName;
        InstrumentType = instrumentType;
        Platform = platform;
        InvestedAmount = investedAmount;
        StartDate = startDate;
        MaturityDate = maturityDate;
        GoalTag = goalTag;
        Notes = notes;
        Status = status;
        MonthlySipAmount = monthlySipAmount;
        QuantityInGrams = quantityInGrams;
        CurrentPricePerGram = currentPricePerGram;
        CreatedAt = DateTime.UtcNow;
        UpdatedAt = DateTime.UtcNow;
    }
}
