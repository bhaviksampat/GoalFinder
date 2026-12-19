import React, { useState, useEffect } from 'react';
import type { GoalContext, ScenarioComparisonResponse, ScenarioResult } from '../types';
import { fetchHorizonScenarios } from '../services/api';
import { formatINR, formatLakhsCrores, monthsToYearsLabel } from '../utils/formatters';
import { Sparkles, Shield, TrendingUp, Scale, ArrowRight, Loader2, AlertCircle, HelpCircle } from 'lucide-react';


interface SmartHorizonPanelProps {
  context: GoalContext;
  onSelectScenario: (scenario: ScenarioResult) => void;
  onClose?: () => void;
}

export const SmartHorizonPanel: React.FC<SmartHorizonPanelProps> = ({
  context,
  onSelectScenario,
  onClose,
}) => {
  const [data, setData] = useState<ScenarioComparisonResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isCancelled = false;

    const loadScenarios = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const res = await fetchHorizonScenarios({
          goalType: context.goalType,
          targetAmount: context.targetAmount,
          adjustForInflation: context.adjustForInflation,
          inflationRatePercent: context.inflationRatePercent,
          taxRegime: context.taxRegime,
          userTaxSlabPercent: context.userTaxSlabPercent,
          currentSavings: context.currentSavings,
          hasDaughterUnder10: context.hasDaughterUnder10,
          childCurrentAge: context.childCurrentAge,
          isSeniorCitizen: context.isSeniorCitizen,
          isSalaried: context.isSalaried,
        });

        if (!isCancelled) {
          setData(res);
        }
      } catch (err: any) {
        if (!isCancelled) {
          setError(err.message || 'Failed to generate tenure scenarios');
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    if (context.targetAmount > 0) {
      loadScenarios();
    }

    return () => {
      isCancelled = true;
    };
  }, [
    context.goalType,
    context.targetAmount,
    context.adjustForInflation,
    context.inflationRatePercent,
    context.taxRegime,
    context.userTaxSlabPercent,
    context.currentSavings,
    context.hasDaughterUnder10,
    context.childCurrentAge,
    context.isSeniorCitizen,
    context.isSalaried,
  ]);

  if (isLoading) {
    return (
      <div className="bg-teal-50/70 dark:bg-slate-900/90 border border-teal-300 dark:border-teal-500/40 rounded-2xl p-6 text-center space-y-3 animate-fadeIn">
        <div className="flex items-center justify-center gap-2 text-teal-600 dark:text-teal-400 font-semibold text-sm">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>Analyzing goal horizons & computing 3 smart scenarios...</span>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          Simulating safe vs compounding portfolios to find your ideal investment tenure.
        </p>
      </div>
    );
  }

  if (error || !data || data.scenarios.length === 0) {
    return (
      <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 rounded-2xl p-4 text-xs text-rose-800 dark:text-rose-300 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error || 'Unable to compute tenure scenarios.'}</span>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="px-2.5 py-1 rounded bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs"
          >
            Back to slider
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="bg-teal-50/40 dark:bg-gradient-to-b dark:from-slate-900 dark:via-slate-850 dark:to-slate-900 border border-teal-300 dark:border-teal-500/40 rounded-2xl p-4 sm:p-5 shadow-md dark:shadow-2xl space-y-4 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-teal-200 dark:border-slate-700/80 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-teal-700 dark:text-teal-400 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              Smart Horizon Inference
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-teal-100 dark:bg-teal-500/10 text-teal-800 dark:text-teal-300 border border-teal-300 dark:border-teal-500/30 font-semibold">
              3 Scenarios
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
            Compare how tenure impacts your required monthly SIP, risk, and asset split:
          </p>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="text-[11px] text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 underline self-start sm:self-auto cursor-pointer"
          >
            I know my timeline (Use manual slider)
          </button>
        )}
      </div>

      {/* 3 Scenario Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {data.scenarios.map((sc) => {
          const isRecommended = sc.scenarioKey === 'recommended';
          const isConservative = sc.scenarioKey === 'conservative';

          return (
            <div
              key={sc.scenarioKey}
              className={`rounded-xl p-4 flex flex-col justify-between transition-all relative ${
                isRecommended
                  ? 'bg-emerald-50/90 dark:bg-slate-800/90 border-2 border-emerald-500 shadow-md shadow-emerald-500/10 dark:shadow-emerald-950/50'
                  : 'bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
              }`}
            >
              {/* Badge top */}
              <div className="flex items-center justify-between mb-2">
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                    isRecommended
                      ? 'bg-emerald-500 text-slate-950'
                      : isConservative
                      ? 'bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 border border-blue-300 dark:border-blue-800'
                      : 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800'
                  }`}
                >
                  {isRecommended ? '★ Recommended' : isConservative ? 'Shorter Tenure' : 'Lowest Monthly Outlay'}
                </span>

                <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                  {sc.riskMode === 'Safe' ? (
                    <Shield className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                  ) : sc.riskMode === 'Balanced' ? (
                    <Scale className="w-3 h-3 text-cyan-600 dark:text-cyan-400" />
                  ) : (
                    <TrendingUp className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                  )}
                  <span>{sc.riskMode}</span>
                </div>
              </div>

              {/* Title & Horizon */}
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white m-0">{sc.label}</h4>
                <div className="text-lg font-extrabold text-teal-700 dark:text-teal-300 mt-1">
                  {monthsToYearsLabel(sc.horizonMonths)}
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-normal ml-1">
                    ({sc.horizonMonths} months)
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 leading-snug line-clamp-2">
                  {sc.description}
                </p>
              </div>

              {/* SIP Highlight Box */}
              <div className="my-3 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] uppercase font-semibold text-slate-500 dark:text-slate-400 block">
                  Required Monthly SIP
                </span>
                <span className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                  {formatINR(sc.requiredMonthlySip)}
                  <span className="text-xs font-normal text-slate-500 dark:text-slate-400"> / mo</span>
                </span>

                {/* Equity vs Debt Bar */}
                <div className="mt-2 space-y-1">
                  <div className="flex justify-between text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                    <span>Equity: {sc.totalEquityPercent}%</span>
                    <span>Debt: {sc.totalDebtPercent}%</span>
                  </div>
                  <div className="w-full bg-slate-200 dark:bg-slate-800 rounded-full h-1.5 flex overflow-hidden">
                    <div
                      className="bg-teal-500 dark:bg-teal-400 h-full transition-all"
                      style={{ width: `${sc.totalEquityPercent}%` }}
                    />
                    <div
                      className="bg-emerald-600 h-full transition-all"
                      style={{ width: `${sc.totalDebtPercent}%` }}
                    />
                  </div>
                </div>

                <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-1.5 flex items-center justify-between">
                  <span>Blended Return:</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">{sc.blendedAnnualReturn}% p.a.</span>
                </div>
                {context.adjustForInflation && sc.effectiveFutureTargetAmount && (
                  <div className="text-[10px] text-amber-700 dark:text-amber-300 mt-1 flex items-center justify-between">
                    <span>Future Target:</span>
                    <span className="font-bold">{formatLakhsCrores(sc.effectiveFutureTargetAmount)}</span>
                  </div>
                )}
              </div>

              {/* Top Instruments Preview */}
              <div className="space-y-1 mb-3">
                <span className="text-[9px] uppercase tracking-wider text-slate-500 dark:text-slate-400 block font-semibold">
                  Core Instruments:
                </span>
                <div className="flex flex-wrap gap-1">
                  {sc.topInstruments.map((inst) => (
                    <span
                      key={inst}
                      className="text-[9px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 truncate max-w-full"
                    >
                      {inst}
                    </span>
                  ))}
                </div>
              </div>

              {/* CTA Button */}
              <button
                type="button"
                onClick={() => onSelectScenario(sc)}
                className={`w-full py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm ${
                  isRecommended
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-900/40'
                    : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-700/80 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-transparent'
                }`}
              >
                <span>Use This Plan</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>

      {/* Footer guidance note */}
      <div className="p-2.5 rounded-xl bg-white/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 flex items-start gap-2 text-[11px] text-slate-600 dark:text-slate-400">
        <HelpCircle className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
        <span>
          <strong>How it works:</strong> Shorter tenures require higher monthly contributions to hit your target safely.
          Longer tenures unlock equity mutual funds (Flexi-Cap, Mid/Small Cap) where compounding lowers the monthly cash outflow needed.
        </span>
      </div>
    </div>
  );
};
