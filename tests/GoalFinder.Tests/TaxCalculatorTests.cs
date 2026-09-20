using GoalFinder.Domain.Entities;
using GoalFinder.Domain.Enums;
using GoalFinder.Domain.Services;
using GoalFinder.Infrastructure.Data;
using Xunit;

namespace GoalFinder.Tests;

public class TaxCalculatorTests
{
    private readonly TaxCalculator _sut = new();

    [Fact]
    public void CalculatePostTaxReturn_PPF_IsAlwaysEEE()
    {
        var ppf = InstrumentCatalog.Instruments.First(i => i.Id == InstrumentId.PPF);
        var rate = new EffectiveRate { InstrumentId = InstrumentId.PPF, RatePercent = 7.1m };
        var taxRule = TaxRulesCatalog.Rules[InstrumentId.PPF];

        // Old regime, 30% slab
        var postTaxOld = _sut.CalculatePostTaxReturn(ppf, rate, taxRule, TaxRegime.Old, 30m, 180);
        // New regime, 30% slab
        var postTaxNew = _sut.CalculatePostTaxReturn(ppf, rate, taxRule, TaxRegime.New, 30m, 180);

        Assert.Equal(7.1m, postTaxOld);
        Assert.Equal(7.1m, postTaxNew);
    }

    [Fact]
    public void CalculatePostTaxReturn_BankFD_SubjectToSlabTax()
    {
        var fd = InstrumentCatalog.Instruments.First(i => i.Id == InstrumentId.BankFD);
        var rate = new EffectiveRate { InstrumentId = InstrumentId.BankFD, RatePercent = 7.0m };
        var taxRule = TaxRulesCatalog.Rules[InstrumentId.BankFD];

        // 30% slab: 7.0% * (1 - 0.30) = 4.90%
        var postTax30 = _sut.CalculatePostTaxReturn(fd, rate, taxRule, TaxRegime.New, 30m, 36);
        Assert.Equal(4.90m, postTax30);

        // 15% slab: 7.0% * (1 - 0.15) = 5.95%
        var postTax15 = _sut.CalculatePostTaxReturn(fd, rate, taxRule, TaxRegime.New, 15m, 36);
        Assert.Equal(5.95m, postTax15);
    }

    [Fact]
    public void CalculatePostTaxReturn_DebtMF_TaxedAtSlabWithoutIndexation()
    {
        var dmf = InstrumentCatalog.Instruments.First(i => i.Id == InstrumentId.DebtMutualFund_Short);
        var rate = new EffectiveRate { InstrumentId = InstrumentId.DebtMutualFund_Short, RatePercent = 7.2m };
        var taxRule = TaxRulesCatalog.Rules[InstrumentId.DebtMutualFund_Short];

        // At 30% slab: 7.2 * (1 - 0.30) = 5.04%
        var postTax = _sut.CalculatePostTaxReturn(dmf, rate, taxRule, TaxRegime.New, 30m, 36);
        Assert.Equal(5.04m, postTax);
    }

    [Fact]
    public void CalculatePostTaxReturn_EquityIndex_SubjectToLtcg12Point5()
    {
        var eq = InstrumentCatalog.Instruments.First(i => i.Id == InstrumentId.IndexFund_Nifty500);
        var rate = new EffectiveRate { InstrumentId = InstrumentId.IndexFund_Nifty500, RatePercent = 12.0m };
        var taxRule = TaxRulesCatalog.Rules[InstrumentId.IndexFund_Nifty500];

        // Long horizon (> 12 months)
        var postTax = _sut.CalculatePostTaxReturn(eq, rate, taxRule, TaxRegime.New, 30m, 120);

        // Effective LTCG is 12.5% minus exemption effect (~10.6%), resulting in ~10.73% post-tax return
        Assert.InRange(postTax, 10.5m, 11.0m);
    }
}
