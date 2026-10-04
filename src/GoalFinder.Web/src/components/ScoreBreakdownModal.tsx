import React from 'react';
import type { InstrumentRecommendation } from '../types';
import { formatINR } from '../utils/formatters';
import { X, Shield, Droplets, TrendingUp, Award, Info, Lock } from 'lucide-react';

interface ScoreBreakdownModalProps {
  rec: InstrumentRecommendation | null;
  onClose: () => void;
}

export const ScoreBreakdownModal: React.FC<ScoreBreakdownModalProps> = ({ rec, onClose }) => {
  if (!rec) return null;

  const { instrument, scoreBreakdown, nominalRate, postTaxRate, monthlySipAmount, allocationPercent, fitHighlight } = rec;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 dark:bg-black/75 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-2xl p-5 sm:p-6 space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-700 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-800">
                Rank #{rec.rank}
              </span>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white m-0">{instrument.name}</h2>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{instrument.description}</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Highlight Banner */}
        {fitHighlight && (
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 flex items-start gap-2.5">
            <Award className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div className="text-xs text-emerald-800 dark:text-emerald-200">{fitHighlight}</div>
          </div>
        )}

        {/* SIP Split Summary */}
        <div className="grid grid-cols-3 gap-2.5 bg-slate-50 dark:bg-slate-900/80 p-3 rounded-xl border border-slate-200 dark:border-slate-700/60 text-center">
          <div>
            <div className="text-[10px] uppercase text-slate-500 dark:text-slate-400 font-semibold">Monthly SIP</div>
            <div className="text-sm font-bold text-emerald-600 dark:text-emerald-400">{formatINR(monthlySipAmount)}</div>
          </div>
          <div>
            <div className="text-[10px] uppercase text-slate-500 dark:text-slate-400 font-semibold">Allocation</div>
            <div className="text-sm font-bold text-teal-600 dark:text-teal-300">{allocationPercent}%</div>
          </div>
          <div>
            <div className="text-[10px] uppercase text-slate-500 dark:text-slate-400 font-semibold">Final Score</div>
            <div className="text-sm font-bold text-amber-600 dark:text-amber-400">{scoreBreakdown.finalScore.toFixed(1)} / 100</div>
          </div>
        </div>

        {/* 4 Score Components */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
            Transparent Score Breakdown
          </h3>

          {/* Safety Score */}
          <div className="bg-slate-50 dark:bg-slate-900/60 p-3 rounded-xl border border-slate-200 dark:border-slate-700/50 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                <Shield className="w-3.5 h-3.5 text-blue-500 dark:text-blue-400" />
                Capital Safety Score (Weight: {(scoreBreakdown.weightSafety * 100).toFixed(0)}%)
              </span>
              <span className="font-bold text-blue-600 dark:text-blue-400">
                {scoreBreakdown.safetyScore} / 100
              </span>
            </div>
            <div className="w-full bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
              <div
                className="bg-blue-500 h-full rounded-full transition-all"
                style={{ width: `${scoreBreakdown.safetyScore}%` }}
              />
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Risk Tier: <strong>{instrument.riskTier.replace('Tier', 'Tier ')}</strong>.
              {scoreBreakdown.safetyScore === 100 ? ' 100% sovereign / capital guaranteed with zero principal risk.' : ''}
            </div>
          </div>

          {/* Liquidity Score */}
          <div className="bg-slate-50 dark:bg-slate-900/60 p-3 rounded-xl border border-slate-200 dark:border-slate-700/50 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                <Droplets className="w-3.5 h-3.5 text-cyan-500 dark:text-cyan-400" />
                Liquidity & Horizon Match (Weight: {(scoreBreakdown.weightLiquidity * 100).toFixed(0)}%)
              </span>
              <span className="font-bold text-cyan-600 dark:text-cyan-400">
                {scoreBreakdown.liquidityScore} / 100
              </span>
            </div>
            <div className="w-full bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
              <div
                className="bg-cyan-500 h-full rounded-full transition-all"
                style={{ width: `${scoreBreakdown.liquidityScore}%` }}
              />
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Lock-in: <strong>{instrument.lockInMonths === 0 ? 'Nil (Instant access)' : `${instrument.lockInMonths} months`}</strong>.
              {' '}{instrument.liquidityNotes}
            </div>
          </div>

          {/* Post-Tax Return Score */}
          <div className="bg-slate-50 dark:bg-slate-900/60 p-3 rounded-xl border border-slate-200 dark:border-slate-700/50 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
                Post-Tax Return Score (Weight: {(scoreBreakdown.weightReturn * 100).toFixed(0)}%)
              </span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400">
                {scoreBreakdown.returnScore.toFixed(1)} / 100
              </span>
            </div>
            <div className="w-full bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
              <div
                className="bg-emerald-500 h-full rounded-full transition-all"
                style={{ width: `${scoreBreakdown.returnScore}%` }}
              />
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
              <span>Nominal Pre-Tax: <strong className="text-slate-700 dark:text-slate-300">{nominalRate.toFixed(2)}%</strong></span>
              <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Effective Post-Tax: {postTaxRate.toFixed(2)}%</span>
            </div>
          </div>

          {/* Goal Fit Bonus */}
          <div className="bg-slate-50 dark:bg-slate-900/60 p-3 rounded-xl border border-slate-200 dark:border-slate-700/50 space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                <Award className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
                Goal-Specific Alignment Bonus (Weight: {(scoreBreakdown.weightGoalFit * 100).toFixed(0)}%)
              </span>
              <span className="font-bold text-amber-600 dark:text-amber-400">
                +{scoreBreakdown.goalFitBonus} pts
              </span>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {scoreBreakdown.goalFitBonus > 0
                ? 'Awarded specific alignment bonus for direct match with this financial milestone.'
                : 'Neutral fit (standard diversified investment instrument).'}
            </div>
          </div>
        </div>

        {/* Tax Education Rationale */}
        <div className="bg-amber-50/60 dark:bg-slate-900 p-4 rounded-xl border border-amber-200 dark:border-slate-700/80 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-300">
            <Info className="w-4 h-4" />
            <span>Tax Education & Treatment Rationale</span>
          </div>
          <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed m-0">
            {scoreBreakdown.taxRationale}
          </p>
          {instrument.isSection80CEligible && (
            <p className="text-[11px] text-slate-500 dark:text-slate-400 m-0">
              * Sec 80C applies only if filing under the Old Tax Regime (capped at ₹1.5L/year across all eligible investments).
            </p>
          )}
        </div>

        {/* Statutory Cap Info */}
        {instrument.maxMonthlyInvestment && (
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700/60 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            <Lock className="w-4 h-4 text-slate-400 shrink-0" />
            <span>
              Real-world legal limit: Maximum monthly contribution capped at{' '}
              <strong className="text-slate-900 dark:text-white">{formatINR(instrument.maxMonthlyInvestment)}/month</strong> (₹{(instrument.maxMonthlyInvestment * 12 / 100000).toFixed(1)}L/yr).
            </span>
          </div>
        )}

        {/* Close Button */}
        <button
          onClick={onClose}
          className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-white border border-slate-300 dark:border-transparent text-xs font-bold transition-colors cursor-pointer"
        >
          Close Breakdown
        </button>
      </div>
    </div>
  );
};
