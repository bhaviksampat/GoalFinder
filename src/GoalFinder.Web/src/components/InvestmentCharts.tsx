import React, { useState } from 'react';
import type { InvestmentDashboard } from '../types';
import { formatINR, formatLakhsCrores } from '../utils/formatters';
import { Calendar, CheckCircle2, PieChart, ShieldAlert } from 'lucide-react';


interface InvestmentChartsProps {
  dashboard: InvestmentDashboard;
  onFilterGoal?: (goalTag: string) => void;
  onFilterUser?: (user: string) => void;
}

const GOAL_COLORS = [
  '#10b981', // emerald
  '#06b6d4', // cyan
  '#6366f1', // indigo
  '#f59e0b', // amber
  '#ec4899', // pink
  '#8b5cf6', // purple
  '#3b82f6', // blue
];

const CATEGORY_COLORS: Record<string, string> = {
  Stocks: '#6366f1',
  MutualFunds: '#06b6d4',
  GovernmentSavings: '#10b981',
  BankDeposits: '#0ea5e9',
  DebtMutualFunds: '#14b8a6',
  EquityGrowth: '#3b82f6',
  EquityMidSmallCap: '#f59e0b',
  HybridFunds: '#8b5cf6',
  Gold: '#eab308',
  PhysicalGold: '#f59e0b',
  Alternates: '#ec4899',
};

export const InvestmentCharts: React.FC<InvestmentChartsProps> = ({ dashboard, onFilterGoal, onFilterUser }) => {
  const [hoveredGoalIndex, setHoveredGoalIndex] = useState<number | null>(null);

  // SVG Donut calculation
  const totalInvested = dashboard.totalInvested || 1;
  const radius = 64;
  const strokeWidth = 24;
  const circumference = 2 * Math.PI * radius;

  let cumulativePercent = 0;
  const goalSlices = dashboard.byGoal.map((g, idx) => {
    const fraction = g.totalInvested / totalInvested;
    const strokeDasharray = `${fraction * circumference} ${circumference}`;
    const strokeDashoffset = -cumulativePercent * circumference;
    cumulativePercent += fraction;
    return {
      ...g,
      color: GOAL_COLORS[idx % GOAL_COLORS.length],
      strokeDasharray,
      strokeDashoffset,
    };
  });

  return (
    <div className="space-y-6">
      {/* 2-Column Visual Charts: Goal Allocation Donut + Category Distribution Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Chart 1: Donut Allocation by Goal */}
        <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <PieChart className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Allocation by Purpose / Goal
              </h3>
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
              {dashboard.byGoal.length} active goals
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6">
            {/* SVG Donut */}
            <div className="relative w-44 h-44 shrink-0 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 160 160">
                {goalSlices.map((slice, idx) => (
                  <circle
                    key={slice.goalTag}
                    cx="80"
                    cy="80"
                    r={radius}
                    fill="transparent"
                    stroke={slice.color}
                    strokeWidth={hoveredGoalIndex === idx ? strokeWidth + 4 : strokeWidth}
                    strokeDasharray={slice.strokeDasharray}
                    strokeDashoffset={slice.strokeDashoffset}
                    className="transition-all duration-300 cursor-pointer"
                    onMouseEnter={() => setHoveredGoalIndex(idx)}
                    onMouseLeave={() => setHoveredGoalIndex(null)}
                    onClick={() => onFilterGoal?.(slice.goalTag)}
                  />
                ))}
              </svg>

              {/* Donut Center Display */}
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-2">
                <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider">
                  {hoveredGoalIndex !== null ? goalSlices[hoveredGoalIndex].goalName : 'Total Corpus'}
                </span>
                <span className="text-sm font-extrabold text-slate-900 dark:text-white truncate max-w-[120px]">
                  {hoveredGoalIndex !== null
                    ? formatLakhsCrores(goalSlices[hoveredGoalIndex].totalInvested)
                    : formatLakhsCrores(dashboard.totalInvested)}
                </span>
                {hoveredGoalIndex !== null && (
                  <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                    {goalSlices[hoveredGoalIndex].percentage}%
                  </span>
                )}
              </div>
            </div>

            {/* Goal Legend */}
            <div className="flex-1 w-full space-y-2">
              {goalSlices.map((slice, idx) => (
                <div
                  key={slice.goalTag}
                  onMouseEnter={() => setHoveredGoalIndex(idx)}
                  onMouseLeave={() => setHoveredGoalIndex(null)}
                  onClick={() => onFilterGoal?.(slice.goalTag)}
                  className={`flex items-center justify-between text-xs p-1.5 rounded-lg cursor-pointer transition-all ${
                    hoveredGoalIndex === idx
                      ? 'bg-slate-100 dark:bg-slate-800 scale-[1.02]'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-850'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: slice.color }}
                    />
                    <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                      {slice.goalName}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-bold text-slate-900 dark:text-white">
                      {formatLakhsCrores(slice.totalInvested)}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 w-10 text-right">
                      {slice.percentage}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Chart 2: Asset / Instrument Category Distribution */}
        <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-cyan-500" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Instrument Category Distribution
                </h3>
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                {dashboard.byCategory.length} categories
              </span>
            </div>

            <div className="space-y-3">
              {dashboard.byCategory.map((cat) => {
                const barColor = CATEGORY_COLORS[cat.category] || '#6366f1';
                return (
                  <div key={cat.category} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        {cat.categoryName}
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white">
                        {formatLakhsCrores(cat.totalInvested)}{' '}
                        <span className="text-[11px] font-normal text-slate-400">
                          ({cat.percentage}%)
                        </span>
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden flex">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${cat.percentage}%`,
                          backgroundColor: barColor,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Quick family member split */}
          {dashboard.byUser.length > 1 && (
            <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800">
              <span className="text-[11px] uppercase font-bold text-slate-400 dark:text-slate-500 block mb-2">
                Family Members Share
              </span>
              <div className="flex flex-wrap gap-2">
                {dashboard.byUser.map((u) => (
                  <button
                    key={u.userName}
                    onClick={() => onFilterUser?.(u.userName)}
                    className="px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs flex items-center gap-1.5 hover:border-emerald-500 transition-colors cursor-pointer"
                  >
                    <span className="font-bold text-slate-900 dark:text-white">{u.userName}:</span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                      {formatLakhsCrores(u.totalInvested)}
                    </span>
                    <span className="text-[10px] text-slate-400">({u.investmentCount})</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Decision-Support Section: Maturity Timeline & "When Should It Be Broken?" */}
      <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Maturity & Redemption Horizon
            </h3>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-800 font-semibold">
              Decision Support
            </span>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-rose-500" /> Maturing &lt; 1 yr
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-amber-500" /> 1–3 yrs
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500" /> 3+ yrs
            </span>
          </div>
        </div>

        {dashboard.maturityTimeline.length === 0 ? (
          <div className="text-center py-6 text-xs text-slate-500 dark:text-slate-400">
            No active investments with a maturity date recorded. Add a maturity date to see timeline projections.
          </div>
        ) : (
          <div className="space-y-3">
            {dashboard.maturityTimeline.map((item) => {
              const isUrgent = item.urgency === 'UrgentUnder1Year';
              const isMedium = item.urgency === 'MediumTerm';
              const isMatured = item.urgency === 'Matured';

              const badgeColor = isMatured
                ? 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border-slate-300'
                : isUrgent
                ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border-rose-300 dark:border-rose-800'
                : isMedium
                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border-amber-300 dark:border-amber-800'
                : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800';

              const urgencyLabel = isMatured
                ? 'Already Matured'
                : isUrgent
                ? `Maturing Soon (${item.daysRemaining} days left)`
                : isMedium
                ? `Maturing in ${(item.daysRemaining! / 365).toFixed(1)} yrs`
                : `Locked / Long-term (${(item.daysRemaining! / 365).toFixed(1)} yrs)`;

              return (
                <div
                  key={item.id}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:border-slate-300 dark:hover:border-slate-700 transition-all"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-extrabold text-xs text-slate-900 dark:text-white">
                        {item.userName}
                      </span>
                      <span className="text-slate-400 dark:text-slate-600">•</span>
                      <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        {item.instrumentName}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        ({item.platform})
                      </span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${badgeColor}`}
                      >
                        {urgencyLabel}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600 dark:text-slate-400">
                      <span>
                        Purpose: <strong className="text-slate-800 dark:text-slate-200">{item.goalName}</strong>
                      </span>
                      {item.maturityDate && (
                        <span>
                          Target Date:{' '}
                          <strong className="text-slate-800 dark:text-slate-200">
                            {new Date(item.maturityDate).toLocaleDateString('en-IN', {
                              month: 'short',
                              year: 'numeric',
                            })}
                          </strong>
                        </span>
                      )}
                      {item.notes && (
                        <span className="italic text-slate-500 truncate max-w-sm">
                          "{item.notes}"
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between md:justify-end gap-3 shrink-0">
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 uppercase tracking-wider block">
                        Invested Amount
                      </span>
                      <span className="text-sm font-black text-slate-900 dark:text-white">
                        {formatINR(item.investedAmount)}
                      </span>
                    </div>

                    {isUrgent ? (
                      <div className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400" title="Review redemption plan">
                        <ShieldAlert className="w-4 h-4" />
                      </div>
                    ) : (
                      <div className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="w-4 h-4" />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
