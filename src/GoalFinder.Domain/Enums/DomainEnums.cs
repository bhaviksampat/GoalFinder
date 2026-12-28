namespace GoalFinder.Domain.Enums;

public enum GoalType
{
    EmergencyFund,
    ShortPurchase,
    MediumGoal,
    ChildEducationMarriage,
    HousePurchase,
    Retirement,
    GeneralWealth
}

public enum RiskTier
{
    Tier0_Guaranteed = 0,
    Tier1_Low = 1,
    Tier2_Moderate = 2,
    Tier3_High = 3
}

public enum RiskMode
{
    Safe,               // 100% Capital Guaranteed & Debt
    Balanced,           // 30%–50% Equity / Hybrids (for 3+ yrs)
    Growth,             // 50%–80% Equity Mutual Funds (Multi-cap, Mid, Small, Index)
    SafePlusGrowth      // Legacy alias for Growth
}

public enum TaxRegime
{
    New,
    Old
}

public enum InstrumentCategory
{
    GovernmentSavings,
    BankDeposits,
    DebtMutualFunds,
    EquityGrowth,
    EquityMidSmallCap,
    HybridFunds,
    Gold,
    Alternates,
    Stocks,
    MutualFunds,
    PhysicalGold
}

public enum InstrumentId
{
    // Physical Gold
    PhysicalGold,

    // General Mutual Funds
    GeneralMutualFund,

    // Direct Equity / Stocks
    Stocks,

    // Government & Small Savings
    PPF,
    EPF_VPF,
    SukanyaSamriddhi,
    NSC_5Yr,
    SCSS,
    PostOfficeTD_5Yr,
    PostOfficeMIS,
    KVP,
    GSecs_RetailDirect,
    RBI_FloatingRateBond,
    NPS_Tier1_80CCD2,

    // Bank Deposits
    SavingsAccount,
    BankFD,
    TaxSaverFD_5Yr,
    RecurringDeposit,

    // Debt Mutual Funds
    DebtMutualFund_Short,
    LiquidFund,
    CorporateBondFund,

    // Equity Mutual Funds - Index & Large Cap
    IndexFund_Nifty50,
    IndexFund_Nifty500,

    // Equity Mutual Funds - Active & Multi-Cap
    FlexiCapFund,
    LargeAndMidCapFund,
    ELSS,

    // Equity Mutual Funds - High Alpha Mid & Small Cap
    MidCapFund,
    SmallCapFund,

    // Hybrid Mutual Funds (Equity Oriented)
    ArbitrageFund,
    BalancedAdvantageFund,
    AggressiveHybridFund,
    MultiAssetAllocationFund,


    // Gold & Alternates
    GoldETF,
    GoldMutualFund,
    REITs_InvITs
}

public enum InvestmentStatus
{
    Active,
    Matured,
    Broken,
    Paused
}

