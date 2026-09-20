using GoalFinder.Domain.Services;
using Xunit;

namespace GoalFinder.Tests;

public class SipCalculatorTests
{
    private readonly SipCalculator _sut = new();

    [Fact]
    public void CalculateRequiredSip_WorkedExample_MatchesExpectedSipRange()
    {
        // Worked example from doc:
        // Target: 25,00,000, Horizon: 12 years (144 months), Expected return ~9%
        decimal target = 2500000m;
        decimal rate = 9.0m;
        int months = 144;

        var (sip, lumpSumFv, netTarget) = _sut.CalculateRequiredSip(target, rate, months, 0m);

        // Expected SIP in doc: ≈ ₹9,600/month
        // Monthly r = 0.09 / 12 = 0.0075
        // Factor = [((1.0075)^144 - 1) / 0.0075] * 1.0075 = [(2.932 - 1) / 0.0075] * 1.0075 = 259.45
        // P = 2500000 / 259.45 ≈ 9635
        Assert.InRange(sip, 9500m, 9700m);
        Assert.Equal(0m, lumpSumFv);
        Assert.Equal(target, netTarget);
    }

    [Fact]
    public void CalculateRequiredSip_WithEarmarkedLumpSum_ReducesSipSubstantially()
    {
        decimal target = 2500000m;
        decimal rate = 9.0m;
        int months = 144;
        decimal existingSavings = 500000m; // 5 Lakhs lump sum

        var (sip, lumpSumFv, netTarget) = _sut.CalculateRequiredSip(target, rate, months, existingSavings);

        // 5 Lakhs at 9% for 12 years: 500,000 * (1.0075)^144 ≈ 500,000 * 2.9324 = ~14.66 Lakhs
        Assert.True(lumpSumFv > 1400000m && lumpSumFv < 1500000m);
        Assert.True(netTarget < 1100000m);
        // Required SIP should drop roughly in half compared to no lump sum
        Assert.True(sip < 4500m);
    }

    [Fact]
    public void CalculateFutureValue_ReturnsExpectedValue()
    {
        decimal sip = 10000m;
        decimal rate = 12.0m;
        int months = 120; // 10 years

        decimal fv = _sut.CalculateFutureValue(sip, rate, months);

        // 10k/mo at 12% for 10 years yields ~23.2 Lakhs
        Assert.InRange(fv, 2250000m, 2400000m);
    }
}
