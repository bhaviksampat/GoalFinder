import React, { useState, useEffect } from 'react';
import type { InstrumentRecommendation, RecommendationResult } from '../types';
import { formatINR, formatLakhsCrores, monthsToYearsLabel } from '../utils/formatters';
import { AllocationChart } from './AllocationChart';
import { PdfExportGuide } from './PdfExportGuide';
import { generatePortfolioPdf } from '../utils/pdfGenerator';
import {
  TrendingUp,
  ShieldCheck,
  HelpCircle,
  CheckCircle2,
  PieChart,
  Sparkles,
  Download,
  RotateCcw,
  ChevronDown,
  Plus,
} from 'lucide-react';

interface ResultsViewProps {
  result: RecommendationResult;
  onSelectInstrument: (rec: InstrumentRecommendation) => void;
  visiblePoolIds?: string[];
  onToggleInstrument?: (instrumentId: string) => void;
  onResetSelection?: () => void;
  isCustomSelection?: boolean;
  compact?: boolean;
}

function calculateStepUpStartingSip(
  netTarget: number,
  annualRatePercent: number,
  horizonMonths: number,
  stepUpPercent = 10
): number {
  if (netTarget <= 0 || horizonMonths <= 12) return 0;
  const r = Math.max(0, annualRatePercent) / 100 / 12;
  const g = stepUpPercent / 100;

  const evalFv = (year1Sip: number) => {
    let total = 0;
    for (let m = 0; m < horizonMonths; m++) {
      const year = Math.floor(m / 12);
      const installment = year1Sip * Math.pow(1 + g, year);
      const remMonths = horizonMonths - m;
      total += installment * Math.pow(1 + r, remMonths);
    }
    return total;
  };

  let low = 0;
  let high = netTarget;
  for (let i = 0; i < 40; i++) {
    const mid = (low + high) / 2;
    if (evalFv(mid) >= netTarget) high = mid;
    else low = mid;
  }
  return Math.round(high / 100) * 100;
}

function calculateMonthsAtMonthlySip(
  netTarget: number,
  annualRatePercent: number,
  monthlySip: number
): number {
  if (netTarget <= 0 || monthlySip <= 0) return 0;
  const r = Math.max(0, annualRatePercent) / 100 / 12;
  if (r <= 0.00001) {
    return Math.ceil(netTarget / monthlySip);
  }
  // FV = P * [((1 + r)^n - 1) / r] * (1 + r)
  const inside = (netTarget * r) / (monthlySip * (1 + r)) + 1;
  return Math.max(1, Math.ceil(Math.log(inside) / Math.log(1 + r)));
}

export const ResultsView: React.FC<ResultsViewProps> = ({
  result,
  onSelectInstrument,
  visiblePoolIds = [],
  onToggleInstrument,
  onResetSelection,
  isCustomSelection = false,
  compact = false,
}) => {
  const [showMoreRanked, setShowMoreRanked] = useState<boolean>(false);
  const {
    targetAmount,
    horizonMonths,
    currentSavingsLumpSum,
    lumpSumFutureValue,
    requiredMonthlySip,
    blendedAnnualReturn,
    blendedPostTaxReturn,
    totalEquityPercent,
    totalDebtPercent,
    recommendations,
    ratesQuarterTag,
  } = result;

  const [affordableSip, setAffordableSip] = useState<number>(requiredMonthlySip);

  useEffect(() => {
    setAffordableSip(requiredMonthlySip);
  }, [requiredMonthlySip, targetAmount, horizonMonths]);

  const stepUpStartingSip =
    !result.isSurplusFirstMode && requiredMonthlySip >= 2000 && horizonMonths >= 24
      ? calculateStepUpStartingSip(result.netTargetAmount, blendedPostTaxReturn, horizonMonths, 10)
      : 0;
  const showStepUpHint = stepUpStartingSip > 0 && stepUpStartingSip < requiredMonthlySip * 0.92;

  const sliderMinSip = Math.max(1000, Math.round((requiredMonthlySip * 0.25) / 500) * 500);
  const sliderMaxSip = Math.max(sliderMinSip + 1000, Math.round((requiredMonthlySip * 1.25) / 500) * 500);
  const clampedAffordableSip = Math.min(Math.max(affordableSip || sliderMinSip, sliderMinSip), sliderMaxSip);
  const revisedMonths =
    clampedAffordableSip > 0 && result.netTargetAmount > 0
      ? calculateMonthsAtMonthlySip(result.netTargetAmount, blendedPostTaxReturn, clampedAffordableSip)
      : horizonMonths;

  const hasBankDeposits = recommendations.some(
    (r) => r.instrument.category === 'BankDeposits'
  );

  const isLumpSumOnly = result.investmentType === 'LumpSum' || result.goal?.investmentType === 'LumpSum';
  const isBoth = result.investmentType === 'Both' || result.goal?.investmentType === 'Both';
  const directLumpSum = result.directLumpSumInvested ?? result.goal?.lumpSumAmount ?? 0;
  const projectedCorpus = result.projectedMaturityCorpus ?? result.lumpSumFutureValue ?? targetAmount;

  const getCategoryLabel = (category: string) => {
    switch (category) {
      case 'Stocks':
        return 'Direct Equity / Stocks';
      case 'MutualFunds':
        return 'Mutual Funds (General)';
      case 'PhysicalGold':
        return 'Physical Gold';
      case 'EquityGrowth':
        return 'Equity MF (Large / Multi Cap)';
      case 'EquityMidSmallCap':
        return 'Equity MF (Mid / Small Cap Alpha)';
      case 'HybridFunds':
        return 'Hybrid MF (Balanced Advantage)';
      case 'DebtMutualFunds':
        return 'Debt Mutual Fund';
      case 'GovernmentSavings':
        return 'Sovereign Small Savings';
      case 'BankDeposits':
        return 'Bank Term Deposit';
      default:
        return category;
    }
  };

  const getCategoryBadgeColor = (category: string) => {
    switch (category) {
      case 'Stocks':
        return 'bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800';
      case 'MutualFunds':
        return 'bg-cyan-100 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800';
      case 'PhysicalGold':
        return 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700';
      case 'EquityGrowth':
        return 'bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 border-blue-200 dark:border-blue-800';
      case 'EquityMidSmallCap':
        return 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800';
      case 'HybridFunds':
        return 'bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-300 border-teal-200 dark:border-teal-800';
      case 'DebtMutualFunds':
        return 'bg-cyan-100 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800';
      case 'GovernmentSavings':
        return 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800';
      case 'BankDeposits':
        return 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700';
      default:
        return 'bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300 border-purple-200 dark:border-purple-800';
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Calm 1-Line Verdict Banner (Goal Mode) */}
      {!result.isSurplusFirstMode && (
        <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70 rounded-2xl px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm text-emerald-950 dark:text-emerald-100">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
          <span>
            <strong>Safe &amp; On Track:</strong>{' '}
            {horizonMonths < 36
              ? 'Timeline is under 3 years — kept 100% in principal-safe options so market drops cannot hurt your goal.'
              : `Your mix matches your ${monthsToYearsLabel(horizonMonths)} timeline cleanly without unnecessary risk.`}
          </span>
        </div>
      )}

      {/* Advisory Banner for No-Goal Surplus Mode */}
      {result.isSurplusFirstMode && result.advisoryNote && (
        <div className="bg-teal-50 dark:bg-teal-950/50 border border-teal-300 dark:border-teal-700 rounded-2xl p-4 sm:p-5 flex items-start gap-3 text-sm sm:text-base text-slate-900 dark:text-teal-100">
          <ShieldCheck className="w-5 h-5 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
          <div>
            <strong className="block text-teal-900 dark:text-teal-200">Advisor Guidance for Spare Money</strong>
            <span className="text-slate-700 dark:text-teal-100/90">{result.advisoryNote}</span>
          </div>
        </div>
      )}

      {/* Inferred Scenario Banner */}
      {result.goal.inferredScenario && (
        <div className="bg-teal-950/50 border border-teal-500/40 rounded-xl px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-xs text-teal-200">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-teal-400 shrink-0" />
            <span>
              <strong>Smart Horizon Applied:</strong> Using the{' '}
              <span className="capitalize font-semibold text-white">{result.goal.inferredScenario} plan</span> (
              {monthsToYearsLabel(horizonMonths)}) automatically inferred for your goal.
            </span>
          </div>
          <span className="text-[10px] text-teal-300/80 font-medium self-end sm:self-auto">
            Adjust timeline anytime in form
          </span>
        </div>
      )}

      {/* 1. High-Level Metrics Summary */}
      <div className={`grid grid-cols-1 sm:grid-cols-2 ${compact ? '' : 'lg:grid-cols-4'} gap-3`}>
        {isLumpSumOnly ? (
          <>
            {/* Direct Lump Sum Invested */}
            <div className="bg-gradient-to-br from-teal-900 to-slate-900 border border-teal-500/50 p-4 rounded-2xl shadow-lg relative overflow-hidden">
              <div className="absolute top-0 right-0 w-24 h-24 bg-teal-500/10 rounded-full blur-xl pointer-events-none" />
              <div className="text-[11px] uppercase tracking-wider text-teal-300 font-bold">
                Direct Lump Sum Invested
              </div>
              <div className="text-2xl sm:text-3xl font-black text-white mt-1 tracking-tight">
                {formatINR(directLumpSum)}
              </div>
              <div className="text-[11px] text-teal-400/90 mt-1 flex items-center gap-1 font-medium">
                <CheckCircle2 className="w-3 h-3" /> One-time upfront deployment
              </div>
            </div>

            {/* Projected Maturity Corpus */}
            <div className="bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 p-4 rounded-2xl shadow-xs dark:shadow-none">
              <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-bold">
                Projected Maturity Value
              </div>
              <div className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
                {formatLakhsCrores(projectedCorpus)}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                In {monthsToYearsLabel(horizonMonths)} ({horizonMonths} mo compounding)
              </div>
            </div>

            {/* Monthly SIP = 0 */}
            <div className="bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 p-4 rounded-2xl shadow-xs dark:shadow-none">
              <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-bold">
                Monthly SIP Commitment
              </div>
              <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-1">
                ₹0 <span className="text-xs font-normal text-slate-400">/mo</span>
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                Zero ongoing monthly cash outflow
              </div>
            </div>
          </>
        ) : isBoth ? (
          <>
            {/* Required SIP */}
            <div className="bg-gradient-to-br from-emerald-900 to-slate-900 border border-emerald-500/50 p-4 rounded-2xl shadow-lg relative overflow-hidden">
              <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/10 rounded-full blur-xl pointer-events-none" />
              <div className="text-[11px] uppercase tracking-wider text-emerald-300 font-bold">
                Required Monthly SIP
              </div>
              <div className="text-2xl sm:text-3xl font-black text-white mt-1 tracking-tight">
                {formatINR(requiredMonthlySip)}
                <span className="text-xs font-normal text-slate-300 ml-1">/mo</span>
              </div>
              <div className="text-[11px] text-emerald-400/90 mt-1 flex items-center gap-1 font-medium">
                <CheckCircle2 className="w-3 h-3" /> Bridges remaining goal corpus
              </div>
            </div>

            {/* Upfront Lump Sum */}
            <div className="bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 p-4 rounded-2xl shadow-xs dark:shadow-none">
              <div className="text-[11px] uppercase tracking-wider text-indigo-600 dark:text-indigo-400 font-bold">
                Upfront Lump Sum
              </div>
              <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-1">
                {formatINR(directLumpSum)}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                Grows to ~{formatLakhsCrores(lumpSumFutureValue)}
              </div>
            </div>

            {/* Target Corpus or Projected Wealth */}
            <div className="bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 p-4 rounded-2xl shadow-xs dark:shadow-none">
              <div className="text-xs uppercase tracking-wider text-slate-600 dark:text-slate-300 font-bold flex items-center justify-between gap-1">
                <span>
                  {result.isSurplusFirstMode
                    ? 'Projected Wealth'
                    : result.isInflationAdjusted
                    ? 'Future Target Corpus'
                    : 'Target Corpus'}
                </span>
                {result.isInflationAdjusted && (
                  <span className="text-xs px-1.5 py-0.2 rounded bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700 font-bold">
                    +{result.inflationRatePercent}% Inf
                  </span>
                )}
              </div>
              <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-1">
                {formatLakhsCrores(targetAmount)}
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                {result.isInflationAdjusted && result.todaysValueTargetAmount
                  ? `Today's ${formatLakhsCrores(result.todaysValueTargetAmount)} in ${monthsToYearsLabel(horizonMonths)}`
                  : `In ${monthsToYearsLabel(horizonMonths)}`}
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Required SIP */}
            <div className="bg-gradient-to-br from-emerald-900 to-slate-900 border border-emerald-500/50 p-4 rounded-2xl shadow-lg relative overflow-hidden">
              <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/10 rounded-full blur-xl pointer-events-none" />
              <div className="text-xs uppercase tracking-wider text-emerald-300 font-bold">
                {result.isSurplusFirstMode ? 'Monthly Surplus Invested' : 'Required Monthly SIP'}
              </div>
              <div className="text-2xl sm:text-3xl font-black text-white mt-1 tracking-tight">
                {formatINR(requiredMonthlySip)}
                <span className="text-xs font-normal text-slate-300 ml-1">/mo</span>
              </div>
              <div className="text-xs text-emerald-300 mt-1 flex items-center gap-1 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {result.isSurplusFirstMode ? 'Allocated across flexible options' : 'Fully funds target corpus'}
              </div>
            </div>

            {/* Target Corpus or Projected Wealth */}
            <div className="bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 p-4 rounded-2xl shadow-xs dark:shadow-none">
              <div className="text-xs uppercase tracking-wider text-slate-600 dark:text-slate-300 font-bold flex items-center justify-between gap-1">
                <span>
                  {result.isSurplusFirstMode
                    ? 'Projected Wealth'
                    : result.isInflationAdjusted
                    ? 'Future Target Corpus'
                    : 'Target Corpus'}
                </span>
                {result.isInflationAdjusted && (
                  <span className="text-xs px-1.5 py-0.2 rounded bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700 font-bold">
                    +{result.inflationRatePercent}% Inf
                  </span>
                )}
              </div>
              <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-1">
                {formatLakhsCrores(targetAmount)}
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                {result.isInflationAdjusted && result.todaysValueTargetAmount
                  ? `Today's ${formatLakhsCrores(result.todaysValueTargetAmount)} in ${monthsToYearsLabel(horizonMonths)}`
                  : `In ${monthsToYearsLabel(horizonMonths)}`}
              </div>
            </div>

            {/* Lump Sum Offset if applicable */}
            {currentSavingsLumpSum > 0 ? (
              <div className="bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 p-4 rounded-2xl shadow-xs dark:shadow-none">
                <div className="text-[11px] uppercase tracking-wider text-teal-600 dark:text-teal-400 font-bold">
                  Lump-Sum Growth Offset
                </div>
                <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-1">
                  {formatLakhsCrores(lumpSumFutureValue)}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  Grown from {formatLakhsCrores(currentSavingsLumpSum)} savings
                </div>
              </div>
            ) : (
              <div className="bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 p-4 rounded-2xl shadow-xs dark:shadow-none">
                <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-bold">
                  Investment Horizon
                </div>
                <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-1">
                  {(horizonMonths / 12).toFixed(1)} Years
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  {horizonMonths} monthly contributions
                </div>
              </div>
            )}
          </>
        )}

            {/* Blended Return */}
        <div className="bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 p-4 rounded-2xl shadow-xs dark:shadow-none">
          <div className="text-xs uppercase tracking-wider text-slate-600 dark:text-slate-300 font-bold flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            Est. Yearly Return
          </div>
          <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-1">
            ~{blendedAnnualReturn.toFixed(1)}% <span className="text-sm text-slate-600 dark:text-slate-300 font-normal">p.a.</span>
          </div>
          <div className="text-xs sm:text-sm text-emerald-700 dark:text-emerald-400 mt-1 font-semibold">
            After tax: ~{blendedPostTaxReturn.toFixed(1)}% per year
          </div>
        </div>
      </div>

      {/* Asset Allocation Split Banner */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700/80 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-100 dark:bg-teal-500/20 text-teal-800 dark:text-teal-300 flex items-center justify-center shrink-0">
            <PieChart className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex flex-wrap items-center gap-2">
              <span>Your Money Split:</span>
              <span className="text-teal-700 dark:text-teal-300 font-extrabold">{totalEquityPercent}% Growth Funds</span>
              <span className="text-slate-400">|</span>
              <span className="text-emerald-700 dark:text-emerald-400 font-extrabold">{totalDebtPercent}% Safe Govt &amp; Savings</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 m-0 mt-0.5">
              {totalEquityPercent > 0
                ? 'Combines steady long-term growth mutual funds with capital-safe anchors.'
                : '100% focused on keeping your principal safe with guaranteed returns.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="h-2.5 w-32 sm:w-44 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden flex border border-slate-300 dark:border-slate-700">
            <div
              className="bg-teal-400 h-full transition-all duration-500"
              style={{ width: `${totalEquityPercent}%` }}
              title={`Equity: ${totalEquityPercent}%`}
            />
            <div
              className="bg-emerald-500 h-full transition-all duration-500"
              style={{ width: `${totalDebtPercent}%` }}
              title={`Safe Debt: ${totalDebtPercent}%`}
            />
          </div>
        </div>
      </div>

      {/* 10% Step-Up Starter Tip + Interactive Monthly Affordability Slider */}
      {!isLumpSumOnly && !result.isSurplusFirstMode && requiredMonthlySip >= 2000 && result.netTargetAmount > 0 && (
        <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs">
          {showStepUpHint && (
            <div className="p-3 rounded-xl bg-slate-900 dark:bg-slate-800 text-slate-100 text-xs sm:text-sm flex items-start gap-2">
              <Sparkles className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>
                <strong>Prefer starting smaller?</strong> Start at{' '}
                <strong className="text-emerald-300">{formatINR(stepUpStartingSip)}/mo</strong> this year and raise your monthly saving by 10% each April as your income grows.
              </span>
            </div>
          )}

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="affordability-sip-slider" className="text-sm font-bold text-slate-900 dark:text-white">
                How much can you comfortably save monthly?
              </label>
              <span className="text-base sm:text-lg font-extrabold text-teal-700 dark:text-teal-300">
                {formatINR(clampedAffordableSip)} /mo
              </span>
            </div>
            <input
              id="affordability-sip-slider"
              type="range"
              min={sliderMinSip}
              max={sliderMaxSip}
              step={500}
              value={clampedAffordableSip}
              onChange={(e) => setAffordableSip(parseInt(e.target.value, 10))}
              className="w-full accent-teal-600 h-2.5 bg-slate-200 dark:bg-slate-700 rounded-lg cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400 font-medium">
              <span>{formatINR(sliderMinSip)}</span>
              <span>Plan: {formatINR(requiredMonthlySip)}/mo</span>
              <span>{formatINR(sliderMaxSip)}</span>
            </div>
            {Math.abs(clampedAffordableSip - requiredMonthlySip) >= 500 && (
              <div className="p-3 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 text-xs sm:text-sm text-teal-950 dark:text-teal-100">
                At <strong>{formatINR(clampedAffordableSip)}/month</strong>, you still reach your{' '}
                <strong>{formatLakhsCrores(targetAmount)}</strong> goal in{' '}
                <strong>{monthsToYearsLabel(revisedMonths)}</strong> (instead of{' '}
                {monthsToYearsLabel(horizonMonths)}) — without taking extra risk!
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. Allocation Visual Chart */}
      <AllocationChart
        recommendations={recommendations}
        totalSip={requiredMonthlySip}
        totalLumpSum={directLumpSum}
        isLumpSumMode={isLumpSumOnly}
      />

      {/* Surplus-First Horizon Growth Milestones */}
      {result.isSurplusFirstMode && result.surplusProjections && result.surplusProjections.length > 0 && (
        <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700/80 rounded-2xl p-5 space-y-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white m-0">
              How Your Spare Money Can Grow Over Time
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 m-0 mt-0.5">
              Projected value if you keep investing along this flexible split (pre-tax &amp; estimated after-tax).
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {result.surplusProjections.map((pt) => (
              <div
                key={pt.months}
                className={`p-3.5 rounded-xl border ${
                  pt.months === horizonMonths
                    ? 'bg-emerald-50/70 dark:bg-emerald-950/40 border-emerald-500'
                    : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700'
                }`}
              >
                <div className="text-xs font-bold uppercase text-slate-600 dark:text-slate-300">
                  {pt.years === 1 ? '1 Year' : `${pt.years} Years`}
                </div>
                <div className="text-lg font-extrabold text-emerald-700 dark:text-emerald-400 mt-1">
                  {formatLakhsCrores(pt.projectedCorpus)}
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  Put in: {formatLakhsCrores(pt.totalContributed)}
                </div>
                <div className="text-xs text-teal-700 dark:text-teal-300 font-semibold mt-0.5">
                  After tax: ~{formatLakhsCrores(pt.projectedCorpusPostTax)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. Export to PDF Guide & Download Banner */}
      {!compact && <PdfExportGuide result={result} />}

      {/* 4. Ranked Instrument Cards (Interactive Selection + Recalculation) */}
      {(() => {
        const pool = result.rankedPool && result.rankedPool.length > 0 ? result.rankedPool : recommendations;
        const selectedIds = new Set(recommendations.map((r) => r.instrument.id));
        const visibleSet = new Set(
          visiblePoolIds.length > 0 ? visiblePoolIds : recommendations.map((r) => r.instrument.id)
        );
        recommendations.forEach((r) => visibleSet.add(r.instrument.id));

        const primaryCards = pool.filter((item) => visibleSet.has(item.instrument.id));
        const extraCandidates = pool.filter((item) => !visibleSet.has(item.instrument.id));

        return (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex flex-wrap items-center gap-2 m-0">
                  <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  <span>
                    Where to Invest ({recommendations.length} Selected)
                  </span>
                  {isCustomSelection && (
                    <span className="text-xs px-2.5 py-0.5 rounded-full bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-200 border border-teal-300 dark:border-teal-700 font-bold">
                      Custom Split
                    </span>
                  )}
                </h3>
                {onToggleInstrument && (
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 m-0 mt-1">
                    Tick or untick any option below to automatically adjust your monthly split.
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2">
                {isCustomSelection && onResetSelection && (
                  <button
                    type="button"
                    onClick={onResetSelection}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/60 dark:hover:bg-amber-900/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700 text-xs font-semibold transition-colors cursor-pointer"
                    title="Restore engine's default diversified selection"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Auto Picks</span>
                  </button>
                )}
                <button
                  onClick={() => generatePortfolioPdf(result)}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-300 dark:border-slate-700 text-xs font-medium transition-colors cursor-pointer"
                  title="Download clean PDF report"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Export PDF</span>
                </button>
                <span className="text-xs text-slate-500 dark:text-slate-400 hidden sm:inline">
                  {ratesQuarterTag}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3.5">
              {primaryCards.map((rec) => {
                const isChecked = selectedIds.has(rec.instrument.id);
                const isOnlySelected = isChecked && recommendations.length <= 1;
                const isRank1 = isChecked && rec.rank === 1;
                const isEq =
                  rec.instrument.category === 'Stocks' ||
                  rec.instrument.category === 'MutualFunds' ||
                  rec.instrument.category === 'EquityGrowth' ||
                  rec.instrument.category === 'EquityMidSmallCap' ||
                  rec.instrument.category === 'HybridFunds';

                return (
                  <div
                    key={rec.instrument.id}
                    className={`p-4 sm:p-5 rounded-2xl border transition-all ${
                      !isChecked
                        ? 'bg-slate-50/70 dark:bg-slate-900/40 border-dashed border-slate-300 dark:border-slate-700 opacity-65'
                        : isRank1
                        ? 'bg-emerald-50/70 dark:bg-slate-800/90 border-emerald-500/60 shadow-md shadow-emerald-500/10 dark:shadow-emerald-950/40'
                        : 'bg-white dark:bg-slate-800/60 border-slate-200 dark:border-slate-700/70 hover:border-slate-300 dark:hover:border-slate-600 shadow-xs'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      {/* Left Side: Selection Checkbox, Rank, Name, Badges */}
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          {onToggleInstrument && (
                            <input
                              type="checkbox"
                              aria-label={`Select ${rec.instrument.name}`}
                              checked={isChecked}
                              disabled={isOnlySelected}
                              onChange={() => onToggleInstrument(rec.instrument.id)}
                              title={
                                isOnlySelected
                                  ? 'At least 1 instrument must remain selected'
                                  : isChecked
                                  ? 'Uncheck to exclude from allocation'
                                  : 'Check to include in allocation'
                              }
                              className="w-5 h-5 rounded accent-emerald-600 cursor-pointer disabled:cursor-not-allowed shrink-0"
                            />
                          )}
                          <span
                            className={`text-xs font-black px-2.5 py-0.5 rounded-lg flex items-center gap-1 ${
                              !isChecked
                                ? 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                                : isRank1
                                ? 'bg-emerald-500 text-slate-950'
                                : 'bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200'
                            }`}
                          >
                            #{rec.rank}
                          </span>
                          <h4 className="text-base font-bold text-slate-900 dark:text-white m-0">
                            {rec.instrument.name}
                          </h4>

                          {/* Category Badge */}
                          <span
                            className={`text-xs font-semibold px-2.5 py-0.5 rounded-lg border ${getCategoryBadgeColor(
                              rec.instrument.category
                            )}`}
                          >
                            {getCategoryLabel(rec.instrument.category)}
                          </span>

                          {/* Risk Tier Badge */}
                          <span
                            className={`text-xs font-bold px-2.5 py-0.5 rounded-lg border ${
                              rec.instrument.riskTier === 'Tier0_Guaranteed'
                                ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-200 border-emerald-300 dark:border-emerald-700'
                                : rec.instrument.riskTier === 'Tier1_Low'
                                ? 'bg-blue-100 dark:bg-blue-950 text-blue-900 dark:text-blue-200 border-blue-300 dark:border-blue-700'
                                : rec.instrument.riskTier === 'Tier2_Moderate'
                                ? 'bg-teal-100 dark:bg-teal-950 text-teal-900 dark:text-teal-200 border-teal-300 dark:border-teal-700'
                                : 'bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-700'
                            }`}
                          >
                            {rec.instrument.riskTier === 'Tier0_Guaranteed'
                              ? 'Guaranteed Safe'
                              : rec.instrument.riskTier === 'Tier1_Low'
                              ? 'Low Risk Debt'
                              : rec.instrument.riskTier === 'Tier2_Moderate'
                              ? 'Balanced Growth'
                              : 'High Growth Equity'}
                          </span>

                          {/* 80C Badge */}
                          {rec.instrument.isSection80CEligible && (
                            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-lg bg-purple-100 dark:bg-purple-950 text-purple-900 dark:text-purple-200 border border-purple-300 dark:border-purple-700">
                              Tax Saver (80C)
                            </span>
                          )}

                          {/* Equity Tag */}
                          {isEq && (
                            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-lg bg-blue-100 dark:bg-blue-950 text-blue-900 dark:text-blue-200 border border-blue-300 dark:border-blue-700 flex items-center gap-1">
                              <Sparkles className="w-3.5 h-3.5" /> Growth Fund
                            </span>
                          )}

                          {/* Lock-In Guardrail Pill */}
                          {rec.instrument.lockInMonths > horizonMonths && (
                            <span className="text-xs font-bold px-2.5 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700">
                              {(rec.instrument.lockInMonths / 12).toFixed(0)}Y lock-in (&gt; goal)
                            </span>
                          )}
                        </div>

                        <p className="text-sm text-slate-700 dark:text-slate-300 m-0 pt-0.5">
                          {rec.fitHighlight || rec.instrument.description}
                        </p>
                      </div>

                      {/* Right Side: Amount, % and CTA */}
                      <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-200 dark:border-slate-700/50 shrink-0">
                        <div className="text-left sm:text-right">
                          {!isChecked ? (
                            <>
                              <div className="text-sm font-bold text-slate-400 dark:text-slate-500">
                                Excluded · ₹0
                              </div>
                              <div className="text-[11px] text-slate-400 font-medium">
                                0% allocation
                              </div>
                            </>
                          ) : isLumpSumOnly ? (
                            <>
                              <div className="text-base sm:text-xl font-extrabold text-teal-700 dark:text-teal-300">
                                {formatINR(rec.lumpSumAmount || 0)}
                                <span className="text-xs font-normal text-slate-500 dark:text-slate-400 ml-1">Lump Sum</span>
                              </div>
                              <div className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                                {rec.allocationPercent}% allocation
                              </div>
                              {rec.lumpSumFutureValue && rec.lumpSumFutureValue > 0 && (
                                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                                  Grows to ~{formatLakhsCrores(rec.lumpSumFutureValue)}
                                </div>
                              )}
                            </>
                          ) : isBoth ? (
                            <>
                              {rec.monthlySipAmount > 0 && (
                                <div className="text-sm sm:text-lg font-extrabold text-slate-900 dark:text-white">
                                  {formatINR(rec.monthlySipAmount)}
                                  <span className="text-xs font-normal text-slate-500 dark:text-slate-400 ml-1">/mo</span>
                                </div>
                              )}
                              {rec.lumpSumAmount && rec.lumpSumAmount > 0 && (
                                <div className="text-xs sm:text-sm font-bold text-indigo-700 dark:text-indigo-300">
                                  + {formatINR(rec.lumpSumAmount)}{' '}
                                  <span className="text-[10px] font-normal text-slate-500 dark:text-slate-400">upfront</span>
                                </div>
                              )}
                              <div className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                                {rec.allocationPercent}% allocation
                              </div>
                            </>
                          ) : (
                            <>
                              <div className="text-base sm:text-xl font-extrabold text-slate-900 dark:text-white">
                                {formatINR(rec.monthlySipAmount)}
                                <span className="text-xs font-normal text-slate-500 dark:text-slate-400 ml-1">/mo</span>
                              </div>
                              <div className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                                {rec.allocationPercent}% allocation
                              </div>
                            </>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => onSelectInstrument(rec)}
                          className="mt-2 min-h-10 text-xs sm:text-sm font-semibold px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-700/80 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-600 transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                          <HelpCircle className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                          <span>Why this ranked here</span>
                        </button>
                      </div>
                    </div>

                    {/* Sub-details row */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 mt-3 border-t border-slate-200 dark:border-slate-700/50 text-xs sm:text-sm text-slate-700 dark:text-slate-200">
                      <div>
                        <span className="text-slate-600 dark:text-slate-400 block">Expected Return:</span>
                        <strong className="text-slate-900 dark:text-white">{rec.nominalRate.toFixed(2)}% per yr</strong>
                      </div>
                      <div>
                        <span className="text-slate-600 dark:text-slate-400 block">After-Tax Return:</span>
                        <strong className="text-emerald-700 dark:text-emerald-400">{rec.postTaxRate.toFixed(2)}% per yr</strong>
                      </div>
                      <div>
                        <span className="text-slate-600 dark:text-slate-400 block">Lock-In Period:</span>
                        <span className="text-slate-900 dark:text-white font-medium">
                          {rec.instrument.lockInMonths === 0
                            ? 'Withdraw anytime'
                            : `${rec.instrument.lockInMonths} months`}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-600 dark:text-slate-400 block">Safety &amp; Fit Score:</span>
                        <strong className="text-amber-700 dark:text-amber-400">
                          {rec.scoreBreakdown.finalScore.toFixed(1)} / 100
                        </strong>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Extra Eligible Ranked Instruments Pool */}
            {onToggleInstrument && extraCandidates.length > 0 && (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowMoreRanked((prev) => !prev)}
                  className="w-full px-4 py-3 flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Plus className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Include More Eligible Ranked Instruments ({extraCandidates.length} available)</span>
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 transition-transform ${
                      showMoreRanked ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {showMoreRanked && (
                  <div className="border-t border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800/70">
                    {extraCandidates.map((cand) => (
                      <label
                        key={cand.instrument.id}
                        className="min-h-14 px-4 py-3 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer text-sm"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <input
                            type="checkbox"
                            checked={false}
                            onChange={() => onToggleInstrument(cand.instrument.id)}
                            className="w-5 h-5 rounded accent-emerald-600 cursor-pointer shrink-0"
                          />
                          <span className="text-xs font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 shrink-0">
                            #{cand.rank}
                          </span>
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-900 dark:text-white truncate">
                              {cand.instrument.name}
                            </div>
                            <div className="text-xs text-slate-600 dark:text-slate-300">
                              {getCategoryLabel(cand.instrument.category)} · Score {cand.scoreBreakdown.finalScore.toFixed(1)}/100
                            </div>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-bold text-emerald-700 dark:text-emerald-400">
                            {cand.nominalRate.toFixed(2)}% p.a.
                          </div>
                          <div className="text-xs text-slate-600 dark:text-slate-300">
                            After-tax {cand.postTaxRate.toFixed(2)}%
                          </div>
                        </div>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })()}

      {/* Calm De-Risking & Bank FD Safety Habit Note */}
      {((totalEquityPercent > 0 && horizonMonths >= 36) || hasBankDeposits) && (
        <div className="p-3.5 sm:p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 text-xs sm:text-sm text-amber-950 dark:text-amber-100 flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
          <span>
            <strong>Smart Safety Habit:</strong>{' '}
            {totalEquityPercent > 0 && horizonMonths >= 36
              ? '2 years before your target date, shift stock fund gains into a safe Liquid Fund so a sudden market drop cannot delay your goal. '
              : ''}
            {hasBankDeposits
              ? 'Keep Bank FDs/RDs within ₹5 Lakhs per bank for full DICGC deposit insurance cover.'
              : ''}
          </span>
        </div>
      )}
    </div>
  );
};
