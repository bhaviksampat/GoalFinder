import React from 'react';
import type { InstrumentRecommendation } from '../types';
import { formatINR } from '../utils/formatters';

interface AllocationChartProps {
  recommendations: InstrumentRecommendation[];
  totalSip?: number;
  totalLumpSum?: number;
  isLumpSumMode?: boolean;
}

const COLORS = [
  '#10B981', // emerald
  '#06B6D4', // cyan
  '#6366F1', // indigo
  '#F59E0B', // amber
  '#EC4899', // pink
];

export const AllocationChart: React.FC<AllocationChartProps> = ({
  recommendations,
  totalSip = 0,
  totalLumpSum = 0,
  isLumpSumMode = false,
}) => {
  const displayTotal = isLumpSumMode ? totalLumpSum : totalSip;
  if (recommendations.length === 0 || displayTotal <= 0) return null;

  // SVG Donut calculation
  const size = 200;
  const strokeWidth = 26;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let accumulatedOffset = 0;

  return (
    <div className="bg-white dark:bg-slate-900/80 p-5 rounded-2xl border border-slate-200 dark:border-slate-700/80 flex flex-col items-center gap-4 shadow-xs dark:shadow-none">
      <div className="w-full flex items-center justify-between">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
          {isLumpSumMode ? 'Lump Sum Portfolio Allocation Split' : 'Monthly SIP Portfolio Split'}
        </h3>
        <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
          {recommendations.length} Selected Instruments
        </span>
      </div>

      <div className="relative flex items-center justify-center">
        <svg width={size} height={size} className="transform -rotate-90">
          {/* Background circle */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-slate-100 dark:text-slate-800"
          />
          {/* Slices */}
          {recommendations.map((rec, index) => {
            const strokeDasharray = `${(rec.allocationPercent / 100) * circumference} ${circumference}`;
            const strokeDashoffset = -accumulatedOffset;
            accumulatedOffset += (rec.allocationPercent / 100) * circumference;
            const color = COLORS[index % COLORS.length];

            return (
              <circle
                key={rec.instrument.id}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="transparent"
                stroke={color}
                strokeWidth={strokeWidth}
                strokeDasharray={strokeDasharray}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-500 hover:opacity-90"
              />
            );
          })}
        </svg>

        {/* Donut Center text */}
        <div className="absolute text-center flex flex-col items-center">
          <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400">
            {isLumpSumMode ? 'Direct Lump Sum' : 'Total Monthly SIP'}
          </span>
          <span className="text-lg font-extrabold text-slate-900 dark:text-white tracking-tight">
            {formatINR(displayTotal)}
          </span>
          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">100% Allocated</span>
        </div>
      </div>

      {/* Progress Bar representation */}
      <div className="w-full h-3 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden flex shadow-inner">
        {recommendations.map((rec, index) => {
          const itemAmount = isLumpSumMode ? (rec.lumpSumAmount || 0) : rec.monthlySipAmount;
          return (
            <div
              key={rec.instrument.id}
              title={`${rec.instrument.name}: ${rec.allocationPercent}% (${formatINR(itemAmount)})`}
              className="h-full transition-all duration-500 hover:opacity-85 cursor-pointer"
              style={{
                width: `${rec.allocationPercent}%`,
                backgroundColor: COLORS[index % COLORS.length],
              }}
            />
          );
        })}
      </div>

      {/* Legends */}
      <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
        {recommendations.map((rec, index) => {
          const itemAmount = isLumpSumMode ? (rec.lumpSumAmount || 0) : rec.monthlySipAmount;
          return (
            <div key={rec.instrument.id} className="flex items-center justify-between text-slate-700 dark:text-slate-300">
              <div className="flex items-center gap-2 truncate pr-2">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: COLORS[index % COLORS.length] }}
                />
                <span className="truncate text-[11px] font-medium">{rec.instrument.name}</span>
              </div>
              <div className="text-right shrink-0">
                <span className="font-bold text-slate-900 dark:text-white text-xs">{formatINR(itemAmount)}</span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 ml-1">({rec.allocationPercent}%)</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
