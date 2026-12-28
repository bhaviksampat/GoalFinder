using GoalFinder.Domain.Entities;
using GoalFinder.Domain.Enums;

namespace GoalFinder.Infrastructure.Data;

public static class TaxRulesCatalog
{
    public static readonly Dictionary<InstrumentId, TaxRule> Rules = new()
    {
        // Government & Small Savings
        [InstrumentId.PPF] = new TaxRule { InstrumentId = InstrumentId.PPF, TreatmentType = TaxTreatmentType.EEE, Notes = "Sec 10(11). Completely EEE." },
        [InstrumentId.EPF_VPF] = new TaxRule { InstrumentId = InstrumentId.EPF_VPF, TreatmentType = TaxTreatmentType.EEE, Notes = "EEE if 5+ years service." },
        [InstrumentId.SukanyaSamriddhi] = new TaxRule { InstrumentId = InstrumentId.SukanyaSamriddhi, TreatmentType = TaxTreatmentType.EEE, Notes = "Sec 10(11A) EEE." },
        [InstrumentId.NSC_5Yr] = new TaxRule { InstrumentId = InstrumentId.NSC_5Yr, TreatmentType = TaxTreatmentType.SlabRate, Notes = "Interest taxed at slab. 80C on reinvested interest (years 1-4) in Old Regime." },
        [InstrumentId.SCSS] = new TaxRule { InstrumentId = InstrumentId.SCSS, TreatmentType = TaxTreatmentType.SlabRate, HasTds = true, TdsThreshold = 50000m, Notes = "Taxed at slab. 10% TDS." },
        [InstrumentId.PostOfficeTD_5Yr] = new TaxRule { InstrumentId = InstrumentId.PostOfficeTD_5Yr, TreatmentType = TaxTreatmentType.SlabRate, Notes = "Taxed at slab rate." },
        [InstrumentId.PostOfficeMIS] = new TaxRule { InstrumentId = InstrumentId.PostOfficeMIS, TreatmentType = TaxTreatmentType.SlabRate, Notes = "Monthly interest taxed at slab rate." },
        [InstrumentId.KVP] = new TaxRule { InstrumentId = InstrumentId.KVP, TreatmentType = TaxTreatmentType.SlabRate, Notes = "Taxed at slab rate on accrual/maturity." },
        [InstrumentId.GSecs_RetailDirect] = new TaxRule { InstrumentId = InstrumentId.GSecs_RetailDirect, TreatmentType = TaxTreatmentType.SlabRate, Notes = "Coupon taxed at slab rate." },
        [InstrumentId.RBI_FloatingRateBond] = new TaxRule { InstrumentId = InstrumentId.RBI_FloatingRateBond, TreatmentType = TaxTreatmentType.SlabRate, HasTds = true, TdsThreshold = 10000m, Notes = "Interest taxed at slab rate; sovereign guaranteed." },
        [InstrumentId.NPS_Tier1_80CCD2] = new TaxRule { InstrumentId = InstrumentId.NPS_Tier1_80CCD2, TreatmentType = TaxTreatmentType.EEE, Notes = "Sec 80CCD(2) employer deduction up to 14% Basic in New Regime; 60% maturity lump sum tax-free." },

        // Bank Deposits
        [InstrumentId.SavingsAccount] = new TaxRule { InstrumentId = InstrumentId.SavingsAccount, TreatmentType = TaxTreatmentType.SlabRate, Notes = "Taxed at slab. Sec 80TTA allows ₹10,000 exemption in Old Regime." },
        [InstrumentId.BankFD] = new TaxRule { InstrumentId = InstrumentId.BankFD, TreatmentType = TaxTreatmentType.SlabRate, HasTds = true, TdsThreshold = 40000m, Notes = "Taxed at slab rate." },
        [InstrumentId.TaxSaverFD_5Yr] = new TaxRule { InstrumentId = InstrumentId.TaxSaverFD_5Yr, TreatmentType = TaxTreatmentType.SlabRate, HasTds = true, TdsThreshold = 40000m, Notes = "Qualifies for 80C in Old Regime." },
        [InstrumentId.RecurringDeposit] = new TaxRule { InstrumentId = InstrumentId.RecurringDeposit, TreatmentType = TaxTreatmentType.SlabRate, HasTds = true, TdsThreshold = 40000m, Notes = "Taxed at slab rate." },

        // Debt Mutual Funds
        [InstrumentId.LiquidFund] = new TaxRule { InstrumentId = InstrumentId.LiquidFund, TreatmentType = TaxTreatmentType.SlabRate, Notes = "Sec 50AA: All gains taxed at slab rate." },
        [InstrumentId.DebtMutualFund_Short] = new TaxRule { InstrumentId = InstrumentId.DebtMutualFund_Short, TreatmentType = TaxTreatmentType.SlabRate, Notes = "Gains taxed at slab rate." },
        [InstrumentId.CorporateBondFund] = new TaxRule { InstrumentId = InstrumentId.CorporateBondFund, TreatmentType = TaxTreatmentType.SlabRate, Notes = "Gains taxed at slab rate." },

        // Hybrid Mutual Funds (Equity Oriented)
        [InstrumentId.ArbitrageFund] = new TaxRule
        {
            InstrumentId = InstrumentId.ArbitrageFund,
            TreatmentType = TaxTreatmentType.EquityCapitalGains,
            LtcgRatePercent = 12.5m,
            StcgRatePercent = 20.0m,
            LtcgExemptionLimit = 125000m,
            Notes = "Equity taxation: simultaneous cash buying & futures selling maintains >= 65% equity exposure. LTCG 12.5% (>12 mo)."
        },
        [InstrumentId.BalancedAdvantageFund] = new TaxRule
        {
            InstrumentId = InstrumentId.BalancedAdvantageFund,

            TreatmentType = TaxTreatmentType.EquityCapitalGains,
            LtcgRatePercent = 12.5m,
            StcgRatePercent = 20.0m,
            LtcgExemptionLimit = 125000m,
            Notes = "Equity taxation via equity + arbitrage derivatives >= 65%. LTCG 12.5% (>12 mo)."
        },
        [InstrumentId.AggressiveHybridFund] = new TaxRule
        {
            InstrumentId = InstrumentId.AggressiveHybridFund,
            TreatmentType = TaxTreatmentType.EquityCapitalGains,
            LtcgRatePercent = 12.5m,
            StcgRatePercent = 20.0m,
            LtcgExemptionLimit = 125000m,
            Notes = "Equity taxation: minimum 65% equity allocation. LTCG 12.5% (>12 mo)."
        },
        [InstrumentId.MultiAssetAllocationFund] = new TaxRule
        {
            InstrumentId = InstrumentId.MultiAssetAllocationFund,
            TreatmentType = TaxTreatmentType.EquityCapitalGains,
            LtcgRatePercent = 12.5m,
            StcgRatePercent = 20.0m,
            LtcgExemptionLimit = 125000m,
            Notes = "Equity taxation if equity >= 65%."
        },

        // Equity Mutual Funds
        [InstrumentId.IndexFund_Nifty50] = new TaxRule
        {
            InstrumentId = InstrumentId.IndexFund_Nifty50,
            TreatmentType = TaxTreatmentType.EquityCapitalGains,
            LtcgRatePercent = 12.5m,
            StcgRatePercent = 20.0m,
            LtcgExemptionLimit = 125000m,
            Notes = "LTCG 12.5% above ₹1.25L exemption. STCG 20%."
        },
        [InstrumentId.IndexFund_Nifty500] = new TaxRule
        {
            InstrumentId = InstrumentId.IndexFund_Nifty500,
            TreatmentType = TaxTreatmentType.EquityCapitalGains,
            LtcgRatePercent = 12.5m,
            StcgRatePercent = 20.0m,
            LtcgExemptionLimit = 125000m,
            Notes = "LTCG 12.5% above ₹1.25L exemption. STCG 20%."
        },
        [InstrumentId.FlexiCapFund] = new TaxRule
        {
            InstrumentId = InstrumentId.FlexiCapFund,
            TreatmentType = TaxTreatmentType.EquityCapitalGains,
            LtcgRatePercent = 12.5m,
            StcgRatePercent = 20.0m,
            LtcgExemptionLimit = 125000m,
            Notes = "LTCG 12.5% above ₹1.25L exemption. STCG 20%."
        },
        [InstrumentId.LargeAndMidCapFund] = new TaxRule
        {
            InstrumentId = InstrumentId.LargeAndMidCapFund,
            TreatmentType = TaxTreatmentType.EquityCapitalGains,
            LtcgRatePercent = 12.5m,
            StcgRatePercent = 20.0m,
            LtcgExemptionLimit = 125000m,
            Notes = "LTCG 12.5% above ₹1.25L exemption. STCG 20%."
        },
        [InstrumentId.ELSS] = new TaxRule
        {
            InstrumentId = InstrumentId.ELSS,
            TreatmentType = TaxTreatmentType.EquityCapitalGains,
            LtcgRatePercent = 12.5m,
            StcgRatePercent = 20.0m,
            LtcgExemptionLimit = 125000m,
            Notes = "Sec 80C eligible in Old Regime. LTCG 12.5% above ₹1.25L exemption."
        },
        [InstrumentId.MidCapFund] = new TaxRule
        {
            InstrumentId = InstrumentId.MidCapFund,
            TreatmentType = TaxTreatmentType.EquityCapitalGains,
            LtcgRatePercent = 12.5m,
            StcgRatePercent = 20.0m,
            LtcgExemptionLimit = 125000m,
            Notes = "LTCG 12.5% above ₹1.25L exemption. STCG 20%."
        },
        [InstrumentId.SmallCapFund] = new TaxRule
        {
            InstrumentId = InstrumentId.SmallCapFund,
            TreatmentType = TaxTreatmentType.EquityCapitalGains,
            LtcgRatePercent = 12.5m,
            StcgRatePercent = 20.0m,
            LtcgExemptionLimit = 125000m,
            Notes = "LTCG 12.5% above ₹1.25L exemption. STCG 20%."
        },

        // Gold & Alternates
        [InstrumentId.GoldETF] = new TaxRule { InstrumentId = InstrumentId.GoldETF, TreatmentType = TaxTreatmentType.GoldCapitalGains, LtcgRatePercent = 12.5m, StcgRatePercent = 20.0m, Notes = "LTCG 12.5% for >12 months holding." },
        [InstrumentId.GoldMutualFund] = new TaxRule { InstrumentId = InstrumentId.GoldMutualFund, TreatmentType = TaxTreatmentType.GoldCapitalGains, LtcgRatePercent = 12.5m, StcgRatePercent = 20.0m, Notes = "LTCG 12.5% for >24 months holding." },
        [InstrumentId.REITs_InvITs] = new TaxRule { InstrumentId = InstrumentId.REITs_InvITs, TreatmentType = TaxTreatmentType.AlternateHybrid, Notes = "Yield taxed at slab, capital gains taxed like equity." },

        // Direct Equity / Stocks
        [InstrumentId.Stocks] = new TaxRule
        {
            InstrumentId = InstrumentId.Stocks,
            TreatmentType = TaxTreatmentType.EquityCapitalGains,
            LtcgRatePercent = 12.5m,
            StcgRatePercent = 20.0m,
            LtcgExemptionLimit = 125000m,
            Notes = "Sec 112A: LTCG 12.5% above ₹1.25L annual exemption. Sec 111A: STCG 20% for <=12 months."
        },

        // General Mutual Funds
        [InstrumentId.GeneralMutualFund] = new TaxRule
        {
            InstrumentId = InstrumentId.GeneralMutualFund,
            TreatmentType = TaxTreatmentType.EquityCapitalGains,
            LtcgRatePercent = 12.5m,
            StcgRatePercent = 20.0m,
            LtcgExemptionLimit = 125000m,
            Notes = "Standard mutual fund capital gains: 12.5% LTCG above ₹1.25L exemption."
        },

        // Physical Gold
        [InstrumentId.PhysicalGold] = new TaxRule
        {
            InstrumentId = InstrumentId.PhysicalGold,
            TreatmentType = TaxTreatmentType.GoldCapitalGains,
            LtcgRatePercent = 12.5m,
            StcgRatePercent = 20.0m,
            Notes = "Finance Act 2024: LTCG 12.5% for >24 months holding (without indexation). STCG at slab rate."
        }
    };
}
