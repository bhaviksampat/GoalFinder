namespace GoalFinder.Domain.Services;

public class SipCalculator
{
    /// <summary>
    /// Computes the required monthly SIP invested at the start of each month (annuity due).
    /// </summary>
    /// <param name="targetAmount">Total target future value needed</param>
    /// <param name="annualRatePercent">Annual expected return in percent, e.g. 9.0 for 9%</param>
    /// <param name="horizonMonths">Number of investment months</param>
    /// <param name="existingSavings">Optional lump-sum savings already earmarked</param>
    /// <returns>Tuple of (requiredMonthlySip, lumpSumFutureValue, netTargetAmount)</returns>
    public (decimal RequiredMonthlySip, decimal LumpSumFutureValue, decimal NetTargetAmount) CalculateRequiredSip(
        decimal targetAmount,
        decimal annualRatePercent,
        int horizonMonths,
        decimal existingSavings = 0m)
    {
        if (horizonMonths <= 0)
        {
            decimal net = Math.Max(0m, targetAmount - existingSavings);
            return (net, existingSavings, net);
        }

        double r = (double)(annualRatePercent / 100m) / 12.0;
        int n = horizonMonths;

        // Future value of existing lump sum: L * (1 + r)^n
        double lumpSumFV = 0;
        if (existingSavings > 0)
        {
            lumpSumFV = (double)existingSavings * Math.Pow(1.0 + r, n);
        }

        decimal lumpSumFvDecimal = (decimal)Math.Round(lumpSumFV, 2);
        decimal netTarget = Math.Max(0m, targetAmount - lumpSumFvDecimal);

        if (netTarget <= 0m)
        {
            return (0m, lumpSumFvDecimal, 0m);
        }

        if (r <= 0.000001)
        {
            decimal sipZero = Math.Round(netTarget / n, 2);
            return (sipZero, lumpSumFvDecimal, netTarget);
        }

        // Annuity due formula:
        // FV = P * [ ((1 + r)^n - 1) / r ] * (1 + r)
        // P = FV / ( [ ((1 + r)^n - 1) / r ] * (1 + r) )
        double factor = ((Math.Pow(1.0 + r, n) - 1.0) / r) * (1.0 + r);
        double monthlyP = (double)netTarget / factor;

        decimal sip = (decimal)Math.Round(monthlyP, 0);
        return (sip, lumpSumFvDecimal, netTarget);
    }

    /// <summary>
    /// Future value of a stream of monthly SIP payments at the beginning of each month.
    /// </summary>
    public decimal CalculateFutureValue(decimal monthlySip, decimal annualRatePercent, int horizonMonths)
    {
        if (horizonMonths <= 0 || monthlySip <= 0) return 0m;

        double r = (double)(annualRatePercent / 100m) / 12.0;
        int n = horizonMonths;

        if (r <= 0.000001)
        {
            return monthlySip * n;
        }

        double factor = ((Math.Pow(1.0 + r, n) - 1.0) / r) * (1.0 + r);
        double fv = (double)monthlySip * factor;
        return (decimal)Math.Round(fv, 2);
    }
}
