using GoalFinder.Domain.Entities;
using GoalFinder.Domain.Enums;

namespace GoalFinder.Infrastructure.Data;

public static class InstrumentCatalog
{
    public static readonly List<Instrument> Instruments = new()
    {
        // ----------------------- 1. Government & Sovereign Small Savings -----------------------
        new Instrument(
            id: InstrumentId.PPF,
            name: "Public Provident Fund (PPF)",
            category: InstrumentCategory.GovernmentSavings,
            riskTier: RiskTier.Tier0_Guaranteed,
            lockInMonths: 180, // 15 years
            isSection80CEligible: true,
            maxMonthlyInvestment: 12500m, // ₹1.5L / 12
            minMonthlyInvestment: 500m,
            description: "Sovereign guaranteed long-term wealth builder with complete tax immunity.",
            taxNotes: "Exempt–Exempt–Exempt (EEE). Tax deduction under Sec 80C in Old Regime up to ₹1.5L/yr.",
            liquidityNotes: "15-year tenure. Partial withdrawals permitted from year 7 onwards (up to 50% of balance).",
            partialWithdrawalMonths: 84
        ),
        new Instrument(
            id: InstrumentId.EPF_VPF,
            name: "EPF / VPF (Voluntary Provident Fund)",
            category: InstrumentCategory.GovernmentSavings,
            riskTier: RiskTier.Tier0_Guaranteed,
            lockInMonths: 180,
            isSection80CEligible: true,
            maxMonthlyInvestment: null,
            minMonthlyInvestment: 500m,
            description: "Statutory & voluntary retirement vehicle for salaried employees with industry-leading safe return.",
            taxNotes: "EEE status if 5+ years continuous service. Interest on own contribution exceeding ₹2.5L/yr is taxable at slab.",
            liquidityNotes: "Locked till retirement or job change. Partial advances allowed for specific life events (house, medical, wedding).",
            requiresSalaried: true
        ),
        new Instrument(
            id: InstrumentId.SukanyaSamriddhi,
            name: "Sukanya Samriddhi Yojana (SSY)",
            category: InstrumentCategory.GovernmentSavings,
            riskTier: RiskTier.Tier0_Guaranteed,
            lockInMonths: 252, // 21 years
            isSection80CEligible: true,
            maxMonthlyInvestment: 12500m, // ₹1.5L / 12
            minMonthlyInvestment: 500m,
            description: "Government flagship savings scheme for a girl child offering the highest sovereign interest rate.",
            taxNotes: "100% EEE. Eligible for Sec 80C deduction in Old Regime.",
            liquidityNotes: "Matures when girl turns 21 or upon marriage after age 18. Up to 50% partial withdrawal allowed for higher education after age 18.",
            partialWithdrawalMonths: 144,
            requiresDaughterUnder10: true
        ),
        new Instrument(
            id: InstrumentId.NSC_5Yr,
            name: "National Savings Certificate (5-Yr NSC)",
            category: InstrumentCategory.GovernmentSavings,
            riskTier: RiskTier.Tier1_Low,
            lockInMonths: 60,
            isSection80CEligible: true,
            maxMonthlyInvestment: null,
            minMonthlyInvestment: 1000m,
            description: "Fixed 5-year post office certificate backed by Government of India with annual compounding.",
            taxNotes: "Interest is taxable at slab rate as it accrues. Under Old Regime, interest reinvested in years 1–4 qualifies for Sec 80C deduction.",
            liquidityNotes: "Strict 5-year lock-in. No premature withdrawal except on court decree or death."
        ),
        new Instrument(
            id: InstrumentId.SCSS,
            name: "Senior Citizens Savings Scheme (SCSS)",
            category: InstrumentCategory.GovernmentSavings,
            riskTier: RiskTier.Tier0_Guaranteed,
            lockInMonths: 60,
            isSection80CEligible: true,
            maxMonthlyInvestment: 25000m, // ₹30L max / 60
            minMonthlyInvestment: 1000m,
            description: "Premier government retirement income instrument for individuals aged 60+ with quarterly payout.",
            taxNotes: "Quarterly interest payout is taxable at slab rate. Sec 80C deduction on deposit in Old Regime.",
            liquidityNotes: "5-year lock-in, extendable by 3 years. Premature closure permitted after 1 yr with 1–1.5% penalty.",
            requiresSeniorCitizen: true
        ),
        new Instrument(
            id: InstrumentId.PostOfficeTD_5Yr,
            name: "Post Office 5-Year Time Deposit",
            category: InstrumentCategory.GovernmentSavings,
            riskTier: RiskTier.Tier0_Guaranteed,
            lockInMonths: 60,
            isSection80CEligible: true,
            maxMonthlyInvestment: null,
            minMonthlyInvestment: 1000m,
            description: "Government-backed 5-year fixed deposit offering sovereign safety.",
            taxNotes: "Interest payable annually and taxed at slab rate. Deposit qualifies for Sec 80C under Old Regime.",
            liquidityNotes: "5-year tenure. Premature exit allowed after 6 months at PO Savings rate."
        ),
        new Instrument(
            id: InstrumentId.PostOfficeMIS,
            name: "Post Office Monthly Income Scheme (POMIS)",
            category: InstrumentCategory.GovernmentSavings,
            riskTier: RiskTier.Tier1_Low,
            lockInMonths: 60,
            isSection80CEligible: false,
            maxMonthlyInvestment: 15000m,
            minMonthlyInvestment: 1000m,
            description: "Reliable government monthly income scheme with principal safety (cap ₹9L single / ₹15L joint).",
            taxNotes: "Monthly interest credited is taxable at slab rate. No Sec 80C deduction.",
            liquidityNotes: "5-year maturity. Can be closed after 1 year with 1–2% deduction."
        ),
        new Instrument(
            id: InstrumentId.KVP,
            name: "Kisan Vikas Patra (KVP)",
            category: InstrumentCategory.GovernmentSavings,
            riskTier: RiskTier.Tier0_Guaranteed,
            lockInMonths: 115,
            isSection80CEligible: false,
            maxMonthlyInvestment: null,
            minMonthlyInvestment: 1000m,
            description: "Government doubling certificate (doubles in ~115 months).",
            taxNotes: "Interest taxed at slab rate on maturity or accrual. No 80C benefit.",
            liquidityNotes: "Lock-in of 2.5 years (30 months), full maturity ~115 months."
        ),
        new Instrument(
            id: InstrumentId.GSecs_RetailDirect,
            name: "Government Securities (RBI Retail Direct)",
            category: InstrumentCategory.GovernmentSavings,
            riskTier: RiskTier.Tier0_Guaranteed,
            lockInMonths: 60,
            isSection80CEligible: false,
            maxMonthlyInvestment: null,
            minMonthlyInvestment: 1000m,
            description: "Direct investment in sovereign bonds through RBI Retail Direct portal with zero default risk.",
            taxNotes: "Semi-annual coupons taxed at slab rate. No TDS deducted by RBI.",
            liquidityNotes: "Can be sold on NDS-OM secondary market platform via RBI Retail Direct."
        ),
        new Instrument(
            id: InstrumentId.RBI_FloatingRateBond,
            name: "RBI Floating Rate Savings Bond (7-Yr FRSB)",
            category: InstrumentCategory.GovernmentSavings,
            riskTier: RiskTier.Tier0_Guaranteed,
            lockInMonths: 84,
            isSection80CEligible: false,
            maxMonthlyInvestment: null,
            minMonthlyInvestment: 1000m,
            description: "Sovereign RBI bond paying NSC rate + 0.35% spread with zero maximum investment cap.",
            taxNotes: "Semi-annual interest payout is taxed at slab rate.",
            liquidityNotes: "7-year tenure; early exit allowed after 4–6 years for senior citizens aged 60+.",
            partialWithdrawalMonths: 60
        ),
        new Instrument(
            id: InstrumentId.NPS_Tier1_80CCD2,
            name: "Corporate NPS Tier-I (Sec 80CCD(2))",
            category: InstrumentCategory.HybridFunds,
            riskTier: RiskTier.Tier2_Moderate,
            lockInMonths: 120,
            isSection80CEligible: false,
            maxMonthlyInvestment: null,
            minMonthlyInvestment: 1000m,
            description: "Employer-contributed retirement pension tier balancing equity and sovereign/corporate debt.",
            taxNotes: "Employer contribution up to 14% of Basic is tax-exempt even in the New Tax Regime (10% in Old Regime); 60% maturity lump sum tax-free.",
            liquidityNotes: "Lock-in till age 60 with partial withdrawal up to 25% of own contribution after 3 years for specified goals.",
            partialWithdrawalMonths: 36,
            requiresSalaried: true
        ),

        // ----------------------- 2. Bank Deposits -----------------------
        new Instrument(
            id: InstrumentId.SavingsAccount,
            name: "High-Yield Bank Savings Account",
            category: InstrumentCategory.BankDeposits,
            riskTier: RiskTier.Tier0_Guaranteed,
            lockInMonths: 0,
            isSection80CEligible: false,
            maxMonthlyInvestment: null,
            minMonthlyInvestment: 500m,
            description: "Instant access liquid capital for emergency buffers and immediate cash flows.",
            taxNotes: "Taxed at slab rate. Sec 80TTA exempts up to ₹10,000/yr (Old Regime non-senior); Sec 80TTB ₹50,000 for seniors.",
            liquidityNotes: "Instant ATM / UPI / IMPS liquidity (0 days lock-in)."
        ),
        new Instrument(
            id: InstrumentId.BankFD,
            name: "Bank Fixed Deposit (1–5 Yrs)",
            category: InstrumentCategory.BankDeposits,
            riskTier: RiskTier.Tier0_Guaranteed,
            lockInMonths: 12,
            isSection80CEligible: false,
            maxMonthlyInvestment: null,
            minMonthlyInvestment: 1000m,
            description: "Predictable term deposit with DICGC insurance cover up to ₹5 Lakhs per bank.",
            taxNotes: "Interest taxed at slab rate. 10% TDS deducted if interest exceeds ₹40,000 (₹50,000 for seniors).",
            liquidityNotes: "Premature withdrawal allowed with 0.5%–1.0% interest rate penalty."
        ),
        new Instrument(
            id: InstrumentId.TaxSaverFD_5Yr,
            name: "5-Year Tax-Saver Bank FD",
            category: InstrumentCategory.BankDeposits,
            riskTier: RiskTier.Tier0_Guaranteed,
            lockInMonths: 60,
            isSection80CEligible: true,
            maxMonthlyInvestment: 12500m,
            minMonthlyInvestment: 1000m,
            description: "Bank deposit specifically designed for Sec 80C deduction with a mandatory 5-year lock-in.",
            taxNotes: "Sec 80C deduction in Old Regime up to ₹1.5L. Interest taxed at slab rate.",
            liquidityNotes: "Strict 5-year lock-in. No premature withdrawal or loan against FD permitted."
        ),
        new Instrument(
            id: InstrumentId.RecurringDeposit,
            name: "Bank Recurring Deposit (Laddered)",
            category: InstrumentCategory.BankDeposits,
            riskTier: RiskTier.Tier0_Guaranteed,
            lockInMonths: 12,
            isSection80CEligible: false,
            maxMonthlyInvestment: null,
            minMonthlyInvestment: 500m,
            description: "Disciplined monthly deposit habit accumulating into a fixed deposit maturity.",
            taxNotes: "Interest taxed at slab rate. TDS applies if total interest exceeds ₹40,000/yr.",
            liquidityNotes: "Tenure matches goal. Premature withdrawal subject to modest penalty."
        ),

        // ----------------------- 3. Debt Mutual Funds -----------------------
        new Instrument(
            id: InstrumentId.LiquidFund,
            name: "Liquid Mutual Fund",
            category: InstrumentCategory.DebtMutualFunds,
            riskTier: RiskTier.Tier1_Low,
            lockInMonths: 0,
            isSection80CEligible: false,
            maxMonthlyInvestment: null,
            minMonthlyInvestment: 500m,
            description: "Ultra-safe money-market debt fund investing in instruments with up to 91-day maturity. Perfect emergency cash parking.",
            taxNotes: "Gains taxed at your slab rate. Zero exit load after 7 days.",
            liquidityNotes: "Instant redemption up to ₹50,000 or 90% within minutes via IMPS; standard T+1 for full balance."
        ),
        new Instrument(
            id: InstrumentId.DebtMutualFund_Short,
            name: "Short-Duration Debt Mutual Fund",
            category: InstrumentCategory.DebtMutualFunds,
            riskTier: RiskTier.Tier1_Low,
            lockInMonths: 0,
            isSection80CEligible: false,
            maxMonthlyInvestment: null,
            minMonthlyInvestment: 500m,
            description: "High-quality corporate bond / PSU debt fund offering superior liquidity and professional diversification.",
            taxNotes: "Post-April 2023: All gains taxed at slab rate regardless of holding period (no indexation).",
            liquidityNotes: "T+1 redemption liquidity. No lock-in period, minimal exit loads (usually nil after 7–30 days)."
        ),
        new Instrument(
            id: InstrumentId.CorporateBondFund,
            name: "Corporate Bond Fund (AAA Rated)",
            category: InstrumentCategory.DebtMutualFunds,
            riskTier: RiskTier.Tier1_Low,
            lockInMonths: 0,
            isSection80CEligible: false,
            maxMonthlyInvestment: null,
            minMonthlyInvestment: 500m,
            description: "Invests minimum 80% in highest-rated AAA corporate bonds for predictable yields and low credit risk.",
            taxNotes: "Gains taxed at your slab rate. High credit safety.",
            liquidityNotes: "T+1 redemption. Open-ended mutual fund."
        ),

        // ----------------------- 4. Hybrid Mutual Funds (Balanced Risk & Tax Optimization) -----------------------
        new Instrument(
            id: InstrumentId.ArbitrageFund,
            name: "Arbitrage Mutual Fund",
            category: InstrumentCategory.HybridFunds,
            riskTier: RiskTier.Tier1_Low,
            lockInMonths: 0,
            isSection80CEligible: false,
            maxMonthlyInvestment: null,
            minMonthlyInvestment: 500m,
            description: "Low-risk hybrid fund exploiting cash-futures price differentials with equity tax advantage. Ideal alternative to bank FDs and liquid funds for high-tax slabs.",
            taxNotes: "Equity tax treatment: LTCG 12.5% (>12 months) above ₹1.25L exemption, STCG 20%. Significantly beats bank deposits post-tax for 20%–30% slabs.",
            liquidityNotes: "Open-ended (T+2 redemption). Typically has 15–30 day exit load (0.25%–0.50%), no statutory lock-in."
        ),
        new Instrument(
            id: InstrumentId.BalancedAdvantageFund,
            name: "Balanced Advantage Fund (Dynamic Asset Allocation)",

            category: InstrumentCategory.HybridFunds,
            riskTier: RiskTier.Tier2_Moderate,
            lockInMonths: 0,
            isSection80CEligible: false,
            maxMonthlyInvestment: null,
            minMonthlyInvestment: 500m,
            description: "Dynamically manages equity exposure (30%–80%) based on market valuations. Offers equity upside with built-in downside defense and equity taxation.",
            taxNotes: "Equity tax treatment: LTCG 12.5% above ₹1.25L/yr exemption, STCG 20%. Arbitrage derivatives maintain equity status.",
            liquidityNotes: "Open-ended (T+2 redemption). Ideal for 3–5+ year goals desiring lower drawdowns than pure equity."
        ),
        new Instrument(
            id: InstrumentId.AggressiveHybridFund,
            name: "Aggressive Hybrid Fund (Equity Hybrid)",
            category: InstrumentCategory.HybridFunds,
            riskTier: RiskTier.Tier2_Moderate,
            lockInMonths: 0,
            isSection80CEligible: false,
            maxMonthlyInvestment: null,
            minMonthlyInvestment: 500m,
            description: "Automated asset allocation with 65%–80% in equity and 20%–35% in debt. Quarterly rebalancing enforces 'buy low, sell high' automatically.",
            taxNotes: "Equity tax treatment: LTCG 12.5% (>12 months), STCG 20%.",
            liquidityNotes: "Open-ended, 1% exit load if redeemed within 1 year."
        ),
        new Instrument(
            id: InstrumentId.MultiAssetAllocationFund,
            name: "Multi-Asset Allocation Fund",
            category: InstrumentCategory.HybridFunds,
            riskTier: RiskTier.Tier2_Moderate,
            lockInMonths: 0,
            isSection80CEligible: false,
            maxMonthlyInvestment: null,
            minMonthlyInvestment: 500m,
            description: "Invests across three asset classes: minimum 10% each in Equity, Debt, and Gold. Superior risk-adjusted returns during market corrections.",
            taxNotes: "Equity taxation if equity >= 65%; else hybrid/debt taxation.",
            liquidityNotes: "Open-ended (T+2 redemption)."
        ),

        // ----------------------- 5. Equity Mutual Funds - Index & Large Cap -----------------------
        new Instrument(
            id: InstrumentId.IndexFund_Nifty50,
            name: "Large-Cap Index Fund (Nifty 50 / Sensex)",
            category: InstrumentCategory.EquityGrowth,
            riskTier: RiskTier.Tier3_High,
            lockInMonths: 0,
            isSection80CEligible: false,
            maxMonthlyInvestment: null,
            minMonthlyInvestment: 500m,
            description: "Low-cost passive fund replicating India's top 50 blue-chip companies. Lowest expense ratio and zero manager risk.",
            taxNotes: "LTCG 12.5% above ₹1.25L/yr exemption (>12 months). STCG 20% (<=12 months).",
            liquidityNotes: "Open-ended (T+2 redemption). Recommended for 5+ year horizons."
        ),
        new Instrument(
            id: InstrumentId.IndexFund_Nifty500,
            name: "Broad Market Index Fund (Nifty 500)",
            category: InstrumentCategory.EquityGrowth,
            riskTier: RiskTier.Tier3_High,
            lockInMonths: 0,
            isSection80CEligible: false,
            maxMonthlyInvestment: null,
            minMonthlyInvestment: 500m,
            description: "Captures 95% of India's total market capitalization across large, mid, and small cap companies.",
            taxNotes: "LTCG 12.5% above ₹1.25L/yr exemption. STCG 20%.",
            liquidityNotes: "Open-ended (T+2 settlement), no lock-in. Foundational wealth builder."
        ),

        // ----------------------- 6. Equity Mutual Funds - Active & Multi-Cap -----------------------
        new Instrument(
            id: InstrumentId.FlexiCapFund,
            name: "Flexi-Cap Equity Fund",
            category: InstrumentCategory.EquityGrowth,
            riskTier: RiskTier.Tier3_High,
            lockInMonths: 0,
            isSection80CEligible: false,
            maxMonthlyInvestment: null,
            minMonthlyInvestment: 500m,
            description: "Dynamic active fund with full freedom to shift between large, mid, and small caps based on market opportunities.",
            taxNotes: "Equity tax treatment: LTCG 12.5% above ₹1.25L exemption, STCG 20%.",
            liquidityNotes: "Open-ended, 1% exit load if redeemed within 1 year."
        ),
        new Instrument(
            id: InstrumentId.LargeAndMidCapFund,
            name: "Large & Mid-Cap Fund",
            category: InstrumentCategory.EquityGrowth,
            riskTier: RiskTier.Tier3_High,
            lockInMonths: 0,
            isSection80CEligible: false,
            maxMonthlyInvestment: null,
            minMonthlyInvestment: 500m,
            description: "Mandatory minimum 35% in large caps for stability plus minimum 35% in mid caps for aggressive growth.",
            taxNotes: "LTCG 12.5% (>12 months), STCG 20%.",
            liquidityNotes: "Open-ended. Recommended for 5–7+ year goals."
        ),
        new Instrument(
            id: InstrumentId.ELSS,
            name: "ELSS (Tax-Saving Equity Mutual Fund)",
            category: InstrumentCategory.EquityGrowth,
            riskTier: RiskTier.Tier3_High,
            lockInMonths: 36, // 3 years
            isSection80CEligible: true,
            maxMonthlyInvestment: 12500m,
            minMonthlyInvestment: 500m,
            description: "Equity mutual fund with the shortest Sec 80C lock-in (3 years) and high long-run compounding potential.",
            taxNotes: "Sec 80C deduction in Old Regime up to ₹1.5L. Gains taxed at LTCG 12.5% above ₹1.25L/yr exemption.",
            liquidityNotes: "Mandatory 3-year lock-in per SIP installment. Cannot redeem before 36 months."
        ),

        // ----------------------- 7. High-Alpha Equity - Mid & Small Cap -----------------------
        new Instrument(
            id: InstrumentId.MidCapFund,
            name: "Mid-Cap Equity Mutual Fund",
            category: InstrumentCategory.EquityMidSmallCap,
            riskTier: RiskTier.Tier3_High,
            lockInMonths: 0,
            isSection80CEligible: false,
            maxMonthlyInvestment: null,
            minMonthlyInvestment: 500m,
            description: "Invests in mid-sized emerging industry leaders (companies ranked 101–250). High growth alpha with higher cyclical volatility.",
            taxNotes: "LTCG 12.5% above ₹1.25L exemption, STCG 20%.",
            liquidityNotes: "Open-ended. Only recommended for horizons >= 7 years to endure market cycles."
        ),
        new Instrument(
            id: InstrumentId.SmallCapFund,
            name: "Small-Cap Equity Mutual Fund",
            category: InstrumentCategory.EquityMidSmallCap,
            riskTier: RiskTier.Tier3_High,
            lockInMonths: 0,
            isSection80CEligible: false,
            maxMonthlyInvestment: null,
            minMonthlyInvestment: 500m,
            description: "Invests in small, high-potential emerging businesses (companies ranked 251+). Maximum wealth compounding with significant interim drawdowns.",
            taxNotes: "LTCG 12.5% above ₹1.25L exemption, STCG 20%.",
            liquidityNotes: "Open-ended. Strongly recommended only for multi-decade horizons (>= 8–10 years)."
        ),

        // ----------------------- 8. Gold & Alternates -----------------------
        new Instrument(
            id: InstrumentId.GoldETF,
            name: "Gold ETF",
            category: InstrumentCategory.Gold,
            riskTier: RiskTier.Tier2_Moderate,
            lockInMonths: 0,
            isSection80CEligible: false,
            maxMonthlyInvestment: null,
            minMonthlyInvestment: 500m,
            description: "Paper gold tracking domestic 99.5% pure physical gold prices; excellent geopolitical & inflation hedge.",
            taxNotes: "Budget 2024 rationalized: LTCG 12.5% for holding >12 months (no indexation). STCG at slab for <=12 months.",
            liquidityNotes: "Listed on stock exchange with continuous trading liquidity during market hours."
        ),
        new Instrument(
            id: InstrumentId.GoldMutualFund,
            name: "Gold Mutual Fund (FoF)",
            category: InstrumentCategory.Gold,
            riskTier: RiskTier.Tier2_Moderate,
            lockInMonths: 0,
            isSection80CEligible: false,
            maxMonthlyInvestment: null,
            minMonthlyInvestment: 500m,
            description: "Convenient mutual fund route to accumulate gold without requiring a demat account.",
            taxNotes: "LTCG 12.5% for holding >24 months. STCG at slab rate.",
            liquidityNotes: "Open-ended mutual fund (T+2 redemption)."
        ),
        new Instrument(
            id: InstrumentId.REITs_InvITs,
            name: "REITs / InvITs (Real Estate & Infrastructure)",
            category: InstrumentCategory.Alternates,
            riskTier: RiskTier.Tier2_Moderate,
            lockInMonths: 0,
            isSection80CEligible: false,
            maxMonthlyInvestment: null,
            minMonthlyInvestment: 1000m,
            description: "Income-generating commercial real estate and infrastructure trusts with quarterly cash distribution.",
            taxNotes: "Distribution dividend/interest component taxed at slab rate (10% TDS). Capital gains on unit sale taxed like equity.",
            liquidityNotes: "Traded on stock exchange. Moderate liquidity depending on unit volume."
        ),

        // ----------------------- 9. Direct Equity / Stocks -----------------------
        new Instrument(
            id: InstrumentId.Stocks,
            name: "Stocks (Direct Equity)",
            category: InstrumentCategory.Stocks,
            riskTier: RiskTier.Tier3_High,
            lockInMonths: 0,
            isSection80CEligible: false,
            maxMonthlyInvestment: null,
            minMonthlyInvestment: 500m,
            description: "Direct ownership of shares in listed companies (NSE/BSE) for aggressive equity wealth creation.",
            taxNotes: "Sec 112A: LTCG 12.5% for holding > 12 months (₹1.25L annual exemption limit across equity). Sec 111A: STCG 20% for <= 12 months.",
            liquidityNotes: "High intraday and delivery liquidity on exchange (T+1 rolling settlement directly to demat account)."
        ),

        // ----------------------- 10. General Mutual Funds (Existing Investments) -----------------------
        new Instrument(
            id: InstrumentId.GeneralMutualFund,
            name: "Mutual Funds (General / 7–8% XIRR)",
            category: InstrumentCategory.MutualFunds,
            riskTier: RiskTier.Tier2_Moderate,
            lockInMonths: 0,
            isSection80CEligible: false,
            maxMonthlyInvestment: null,
            minMonthlyInvestment: 500m,
            description: "General diversified mutual fund portfolio for tracking existing investments with typical 7–8% historical XIRR.",
            taxNotes: "Capital gains taxed based on fund asset allocation (typically 12.5% LTCG above ₹1.25L annual exemption).",
            liquidityNotes: "Open-ended mutual funds with standard T+2 business day redemption."
        ),

        // ----------------------- 11. Physical Gold (Jewellery, Coins & Bars) -----------------------
        new Instrument(
            id: InstrumentId.PhysicalGold,
            name: "Physical Gold (Jewellery, Coins & Bars)",
            category: InstrumentCategory.PhysicalGold,
            riskTier: RiskTier.Tier1_Low,
            lockInMonths: 0,
            isSection80CEligible: false,
            maxMonthlyInvestment: null,
            minMonthlyInvestment: 0m,
            description: "Physical 24K bullion bars, 22K hallmarked jewellery, and coins held in bank lockers or home safes.",
            taxNotes: "Finance Act 2024: LTCG 12.5% for holding >24 months (without indexation). STCG at slab rate.",
            liquidityNotes: "Immediate encashment via jewellers or bullion dealers; making charges may apply on jewellery."
        )
    };
}
