using GoalFinder.Domain.Enums;
using GoalFinder.Domain.Models;

namespace GoalFinder.Application.Common;

public static class GoalPresetsCatalog
{
    public static readonly List<GoalPreset> All = new()
    {
        new GoalPreset
        {
            Type = GoalType.EmergencyFund,
            Title = "Emergency Fund",
            Description = "3 to 6 months of expenses parked for unforeseen life events or job transition.",
            DefaultHorizonMonths = 12,
            MinHorizonMonths = 3,
            MaxHorizonMonths = 12,
            LiquidityNeed = "Immediate",
            Notes = "Cap equity & lock-in exposure at zero. Prioritizes instant capital redemption over return.",
            AllowsGrowth = false
        },
        new GoalPreset
        {
            Type = GoalType.ShortPurchase,
            Title = "Short Purchase (Gadget, Trip, Bike)",
            Description = "Planned lifestyle purchase within 1 to 3 years.",
            DefaultHorizonMonths = 24,
            MinHorizonMonths = 12,
            MaxHorizonMonths = 36,
            LiquidityNeed = "Medium",
            Notes = "Capital safety matters much more than return. Focus on bank RDs/FDs and short-duration debt.",
            AllowsGrowth = false
        },
        new GoalPreset
        {
            Type = GoalType.MediumGoal,
            Title = "Medium Goal (Car, Wedding, Down Payment)",
            Description = "Medium-term milestones over the next 3 to 7 years.",
            DefaultHorizonMonths = 48,
            MinHorizonMonths = 36,
            MaxHorizonMonths = 84,
            LiquidityNeed = "Medium–Low",
            Notes = "Debt-first allocation, maintaining low drawdown risk while optimizing tax efficiency.",
            AllowsGrowth = false
        },
        new GoalPreset
        {
            Type = GoalType.ChildEducationMarriage,
            Title = "Child's Education / Marriage",
            Description = "Higher education, college corpus, or wedding milestone 7 to 20 years away.",
            DefaultHorizonMonths = 144, // 12 years
            MinHorizonMonths = 84,
            MaxHorizonMonths = 240,
            LiquidityNeed = "Low",
            Notes = "Sukanya Samriddhi Yojana (SSY) unlocks if goal is for a daughter (<10 yrs). Blends sovereign safety with growth.",
            AllowsGrowth = true
        },
        new GoalPreset
        {
            Type = GoalType.HousePurchase,
            Title = "House Purchase (Full Corpus)",
            Description = "Long-term capital building to buy or construct a home without debt overload.",
            DefaultHorizonMonths = 120, // 10 years
            MinHorizonMonths = 60,
            MaxHorizonMonths = 180,
            LiquidityNeed = "Low",
            Notes = "Balanced allocation across government small-savings, debt funds, and disciplined index growth.",
            AllowsGrowth = true
        },
        new GoalPreset
        {
            Type = GoalType.Retirement,
            Title = "Retirement Corpus",
            Description = "Building financial independence over a multi-decade horizon.",
            DefaultHorizonMonths = 240, // 20 years
            MinHorizonMonths = 180,
            MaxHorizonMonths = 420,
            LiquidityNeed = "Very Low",
            Notes = "Longest horizon — the primary bucket where disciplined equity index compounding dominates.",
            AllowsGrowth = true
        },
        new GoalPreset
        {
            Type = GoalType.GeneralWealth,
            Title = "General Wealth Creation",
            Description = "Unassigned long-term corpus building with custom duration.",
            DefaultHorizonMonths = 60,
            MinHorizonMonths = 12,
            MaxHorizonMonths = 360,
            LiquidityNeed = "Flexible",
            Notes = "Customizable duration and risk mode tailored to your personal timeline.",
            AllowsGrowth = true
        }
    };
}
