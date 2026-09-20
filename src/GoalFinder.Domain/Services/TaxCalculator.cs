using GoalFinder.Domain.Entities;
using GoalFinder.Domain.Enums;

namespace GoalFinder.Domain.Services;

public class TaxCalculator
{
    public decimal CalculatePostTaxReturn(
        Instrument instrument,
        EffectiveRate rate,
        TaxRule taxRule,
        TaxRegime regime,
        decimal userSlabPercent,
        int horizonMonths)
    {
        decimal preTaxRate = rate.RatePercent;

        // EEE instruments pass through 100% tax-free at all times
        if (taxRule.TreatmentType == TaxTreatmentType.EEE)
        {
            return preTaxRate;
        }

        // Slab-taxed instruments (FD, RD, Debt Funds, POMIS, SCSS, G-Secs)
        if (taxRule.TreatmentType == TaxTreatmentType.SlabRate)
        {
            decimal taxFactor = 1m - (userSlabPercent / 100m);
            if (taxFactor < 0.5m) taxFactor = 0.5m; // safeguard
            
            // Special nuance for NSC in Old Regime:
            // Interest for the first 4 years is reinvested and deemed eligible under Sec 80C,
            // mitigating tax drag if the investor is under 80C cap.
            if (instrument.Id == InstrumentId.NSC_5Yr && regime == TaxRegime.Old)
            {
                // Reinvested interest tax deduction softens tax hit by ~50%
                decimal effectiveTaxRate = (userSlabPercent / 100m) * 0.45m;
                return Math.Round(preTaxRate * (1m - effectiveTaxRate), 2);
            }

            return Math.Round(preTaxRate * taxFactor, 2);
        }

        // Equity instruments (Index funds, Flexi-cap, ELSS)
        if (taxRule.TreatmentType == TaxTreatmentType.EquityCapitalGains)
        {
            if (horizonMonths <= 12)
            {
                // STCG @ 20%
                return Math.Round(preTaxRate * (1m - (taxRule.StcgRatePercent / 100m)), 2);
            }
            else
            {
                // LTCG @ 12.5% above ₹1.25L exemption
                // Effective drag is reduced by the annual ₹1.25L exemption threshold
                decimal effectiveLtcgRate = taxRule.LtcgRatePercent * 0.85m; // ~10.6% effective tax
                return Math.Round(preTaxRate * (1m - (effectiveLtcgRate / 100m)), 2);
            }
        }

        // Gold ETF / FoF
        if (taxRule.TreatmentType == TaxTreatmentType.GoldCapitalGains)
        {
            if (horizonMonths <= 12)
            {
                // STCG at slab rate
                decimal taxFactor = 1m - (userSlabPercent / 100m);
                return Math.Round(preTaxRate * taxFactor, 2);
            }
            else
            {
                // LTCG @ 12.5% (post Budget 2024 rationalization)
                return Math.Round(preTaxRate * (1m - (taxRule.LtcgRatePercent / 100m)), 2);
            }
        }

        // Alternate / Hybrid (REITs/InvITs)
        if (taxRule.TreatmentType == TaxTreatmentType.AlternateHybrid)
        {
            // Distribution (~75% of return) taxed at slab, capital gain (~25%) taxed at LTCG 12.5%
            decimal yieldComponent = preTaxRate * 0.70m * (1m - (userSlabPercent / 100m));
            decimal capGainComponent = preTaxRate * 0.30m * (1m - 0.125m);
            return Math.Round(yieldComponent + capGainComponent, 2);
        }

        return preTaxRate;
    }

    public string GenerateTaxRationale(
        Instrument instrument,
        TaxRule taxRule,
        TaxRegime regime,
        decimal userSlabPercent,
        decimal nominalRate,
        decimal postTaxRate)
    {
        if (taxRule.TreatmentType == TaxTreatmentType.EEE)
        {
            string sec80cNote = regime == TaxRegime.Old && instrument.IsSection80CEligible
                ? " Plus, provides Sec 80C tax deduction under Old Regime up to ₹1.5L/yr."
                : (regime == TaxRegime.New ? " (Note: Sec 80C deduction is not available under New Regime, but interest/maturity remains 100% tax-free)." : "");
            return $"Completely Exempt–Exempt–Exempt (EEE). No tax on investment, accrual, or maturity.{sec80cNote}";
        }

        if (taxRule.TreatmentType == TaxTreatmentType.SlabRate)
        {
            string sec80c = (regime == TaxRegime.Old && instrument.IsSection80CEligible)
                ? "Sec 80C deduction applies on principal (Old Regime), but "
                : "";

            return $"{sec80c}Interest/gains are taxed at your slab rate ({userSlabPercent:0}%). " +
                   $"Pre-tax {nominalRate:0.##}% yields ~{postTaxRate:0.##}% post-tax.";
        }

        if (taxRule.TreatmentType == TaxTreatmentType.EquityCapitalGains)
        {
            string elssNote = instrument.Id == InstrumentId.ELSS && regime == TaxRegime.Old
                ? "Sec 80C eligible with shortest lock-in (3 yrs). "
                : "";

            return $"{elssNote}Long-term capital gains (holding >1 yr) taxed at 12.5% (above ₹1.25L/yr annual exemption). " +
                   $"Pre-tax {nominalRate:0.##}% yields ~{postTaxRate:0.##}% post-tax.";
        }

        if (taxRule.TreatmentType == TaxTreatmentType.GoldCapitalGains)
        {
            return $"Post-Budget rationalization: LTCG at 12.5% for holding >12 months. Pre-tax {nominalRate:0.##}% yields ~{postTaxRate:0.##}% post-tax.";
        }

        return $"Blended tax treatment: Pre-tax {nominalRate:0.##}% yields ~{postTaxRate:0.##}% post-tax at your {userSlabPercent:0}% slab.";
    }
}
