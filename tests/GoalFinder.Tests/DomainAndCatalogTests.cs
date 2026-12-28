using GoalFinder.Application.Common;
using GoalFinder.Domain.Entities;
using GoalFinder.Domain.Enums;
using GoalFinder.Domain.Services;
using GoalFinder.Infrastructure.Data;
using Xunit;

namespace GoalFinder.Tests;

public class DomainAndCatalogTests
{
    private readonly SipCalculator _sipCalc = new();
    private readonly TaxCalculator _taxCalc = new();

    [Fact]
    public void SipCalculator_ZeroOrNegativeHorizon_ReturnsNetTargetImmediately()
    {
        var (sip, lumpSumFv, netTarget) = _sipCalc.CalculateRequiredSip(500000m, 8m, 0, 100000m);
        Assert.Equal(400000m, sip);
        Assert.Equal(100000m, lumpSumFv);
        Assert.Equal(400000m, netTarget);

        var (sipNeg, _, netNeg) = _sipCalc.CalculateRequiredSip(500000m, 8m, -5, 600000m);
        Assert.Equal(0m, sipNeg);
        Assert.Equal(0m, netNeg);
    }

    [Fact]
    public void SipCalculator_ZeroRate_DividesLinearlyOverMonths()
    {
        var (sip, lumpSumFv, netTarget) = _sipCalc.CalculateRequiredSip(120000m, 0m, 12, 0m);
        Assert.Equal(10000m, sip);
        Assert.Equal(0m, lumpSumFv);
        Assert.Equal(120000m, netTarget);

        decimal fvZeroRate = _sipCalc.CalculateFutureValue(5000m, 0m, 12);
        Assert.Equal(60000m, fvZeroRate);
    }

    [Fact]
    public void SipCalculator_ExistingSavingsCoverTarget_ReturnsZeroSip()
    {
        var (sip, lumpSumFv, netTarget) = _sipCalc.CalculateRequiredSip(1000000m, 10m, 60, 900000m);
        Assert.Equal(0m, sip);
        Assert.True(lumpSumFv > 1000000m);
        Assert.Equal(0m, netTarget);
    }

    [Fact]
    public void SipCalculator_CalculateFutureValue_InvalidInputsReturnZero()
    {
        Assert.Equal(0m, _sipCalc.CalculateFutureValue(0m, 10m, 60));
        Assert.Equal(0m, _sipCalc.CalculateFutureValue(-1000m, 10m, 60));
        Assert.Equal(0m, _sipCalc.CalculateFutureValue(5000m, 10m, 0));
    }

    [Fact]
    public void TaxCalculator_NSC_OldRegimeSoftensTaxViaReinvested80C()
    {
        var nsc = InstrumentCatalog.Instruments.First(i => i.Id == InstrumentId.NSC_5Yr);
        var rate = new EffectiveRate { InstrumentId = InstrumentId.NSC_5Yr, RatePercent = 7.7m };
        var rule = TaxRulesCatalog.Rules[InstrumentId.NSC_5Yr];

        decimal postTaxOld = _taxCalc.CalculatePostTaxReturn(nsc, rate, rule, TaxRegime.Old, 30m, 60);
        decimal postTaxNew = _taxCalc.CalculatePostTaxReturn(nsc, rate, rule, TaxRegime.New, 30m, 60);

        Assert.True(postTaxOld > postTaxNew, "Old regime Sec 80C reinvestment credit should reduce tax drag on NSC.");
        Assert.Equal(Math.Round(7.7m * (1m - 0.30m * 0.45m), 2), postTaxOld);
        Assert.Equal(Math.Round(7.7m * 0.70m, 2), postTaxNew);
    }

    [Fact]
    public void TaxCalculator_EquityShortTerm_AppliesStcg20Percent()
    {
        var eq = InstrumentCatalog.Instruments.First(i => i.Id == InstrumentId.FlexiCapFund);
        var rate = new EffectiveRate { InstrumentId = InstrumentId.FlexiCapFund, RatePercent = 12.0m };
        var rule = TaxRulesCatalog.Rules[InstrumentId.FlexiCapFund];

        decimal stcgPostTax = _taxCalc.CalculatePostTaxReturn(eq, rate, rule, TaxRegime.New, 30m, 12);
        Assert.Equal(9.60m, stcgPostTax); // 12 * (1 - 0.20)
    }

    [Fact]
    public void TaxCalculator_Gold_AppliesSlabUnder12MoAndLtcgAbove12Mo()
    {
        var gold = InstrumentCatalog.Instruments.First(i => i.Id == InstrumentId.GoldETF);
        var rate = new EffectiveRate { InstrumentId = InstrumentId.GoldETF, RatePercent = 10.0m };
        var rule = TaxRulesCatalog.Rules[InstrumentId.GoldETF];

        decimal shortTerm = _taxCalc.CalculatePostTaxReturn(gold, rate, rule, TaxRegime.New, 30m, 12);
        decimal longTerm = _taxCalc.CalculatePostTaxReturn(gold, rate, rule, TaxRegime.New, 30m, 24);

        Assert.Equal(7.00m, shortTerm);   // 30% slab
        Assert.Equal(8.75m, longTerm);    // 12.5% LTCG
    }

    [Fact]
    public void TaxCalculator_AlternateHybrid_REITs_Computes70Slab30LtcgBlend()
    {
        var reit = InstrumentCatalog.Instruments.First(i => i.Id == InstrumentId.REITs_InvITs);
        var rate = new EffectiveRate { InstrumentId = InstrumentId.REITs_InvITs, RatePercent = 8.0m };
        var rule = TaxRulesCatalog.Rules[InstrumentId.REITs_InvITs];

        decimal postTax = _taxCalc.CalculatePostTaxReturn(reit, rate, rule, TaxRegime.New, 30m, 60);
        // 8 * 0.70 * 0.70 + 8 * 0.30 * 0.875 = 3.92 + 2.10 = 6.02
        Assert.Equal(6.02m, postTax);
    }

    [Fact]
    public void TaxCalculator_GenerateTaxRationale_CoversAllTreatmentsAndRegimes()
    {
        var ppf = InstrumentCatalog.Instruments.First(i => i.Id == InstrumentId.PPF);
        string eeeOld = _taxCalc.GenerateTaxRationale(ppf, TaxRulesCatalog.Rules[InstrumentId.PPF], TaxRegime.Old, 30m, 7.1m, 7.1m);
        string eeeNew = _taxCalc.GenerateTaxRationale(ppf, TaxRulesCatalog.Rules[InstrumentId.PPF], TaxRegime.New, 30m, 7.1m, 7.1m);
        Assert.Contains("Sec 80C", eeeOld);
        Assert.Contains("New Regime", eeeNew);

        var elss = InstrumentCatalog.Instruments.First(i => i.Id == InstrumentId.ELSS);
        string elssOld = _taxCalc.GenerateTaxRationale(elss, TaxRulesCatalog.Rules[InstrumentId.ELSS], TaxRegime.Old, 20m, 12.8m, 11.4m);
        Assert.Contains("Sec 80C eligible", elssOld);

        var gold = InstrumentCatalog.Instruments.First(i => i.Id == InstrumentId.GoldETF);
        string goldNote = _taxCalc.GenerateTaxRationale(gold, TaxRulesCatalog.Rules[InstrumentId.GoldETF], TaxRegime.New, 20m, 9m, 7.88m);
        Assert.Contains("12.5%", goldNote);

        var reit = InstrumentCatalog.Instruments.First(i => i.Id == InstrumentId.REITs_InvITs);
        string reitNote = _taxCalc.GenerateTaxRationale(reit, TaxRulesCatalog.Rules[InstrumentId.REITs_InvITs], TaxRegime.New, 20m, 8m, 6.58m);
        Assert.Contains("Blended tax treatment", reitNote);
    }

    [Fact]
    public void TaxCalculator_Nps80Ccd2AndRbiFrsb_ComputeExpectedPostTaxReturns()
    {
        var frsb = InstrumentCatalog.Instruments.First(i => i.Id == InstrumentId.RBI_FloatingRateBond);
        var frsbRate = new EffectiveRate { InstrumentId = InstrumentId.RBI_FloatingRateBond, RatePercent = 8.05m };
        decimal frsbPostTax = _taxCalc.CalculatePostTaxReturn(frsb, frsbRate, TaxRulesCatalog.Rules[InstrumentId.RBI_FloatingRateBond], TaxRegime.New, 20m, 84);
        Assert.Equal(6.44m, frsbPostTax);

        var nps = InstrumentCatalog.Instruments.First(i => i.Id == InstrumentId.NPS_Tier1_80CCD2);
        var npsRate = new EffectiveRate { InstrumentId = InstrumentId.NPS_Tier1_80CCD2, RatePercent = 10.0m };
        decimal npsPostTax = _taxCalc.CalculatePostTaxReturn(nps, npsRate, TaxRulesCatalog.Rules[InstrumentId.NPS_Tier1_80CCD2], TaxRegime.New, 30m, 120);
        Assert.Equal(10.0m, npsPostTax);
    }

    [Fact]
    public void CatalogIntegrity_EveryInstrumentHasUniqueIdAndTaxRule_AndPresetsAreConsistent()
    {
        var instruments = InstrumentCatalog.Instruments;
        Assert.NotEmpty(instruments);
        Assert.Equal(instruments.Count, instruments.Select(i => i.Id).Distinct().Count());

        foreach (var inst in instruments)
        {
            Assert.False(string.IsNullOrWhiteSpace(inst.Name));
            Assert.True(TaxRulesCatalog.Rules.ContainsKey(inst.Id), $"Missing tax rule for {inst.Id}");
        }

        var presets = GoalPresetsCatalog.All;
        Assert.Equal(Enum.GetValues<GoalType>().Length, presets.Count);
        foreach (var preset in presets)
        {
            Assert.InRange(preset.DefaultHorizonMonths, preset.MinHorizonMonths, preset.MaxHorizonMonths);
            Assert.False(string.IsNullOrWhiteSpace(preset.Title));
        }
    }
}
