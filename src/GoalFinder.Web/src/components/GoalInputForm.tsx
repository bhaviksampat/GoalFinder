import React, { useState } from 'react';
import type { GoalContext, GoalPreset, GoalType, RiskMode, ScenarioResult } from '../types';
import { formatLakhsCrores, monthsToYearsLabel } from '../utils/formatters';
import { Target, Clock, Sparkles, Shield, Scale, TrendingUp, Layers, Wand2, Coins, Repeat, ArrowRightLeft } from 'lucide-react';
import { SmartHorizonPanel } from './SmartHorizonPanel';


interface GoalInputFormProps {
  presets: GoalPreset[];
  context: GoalContext;
  onChange: (updated: GoalContext) => void;
  onSubmit: () => void;
  isLoading: boolean;
}

export const GoalInputForm: React.FC<GoalInputFormProps> = ({
  presets,
  context,
  onChange,
  onSubmit,
  isLoading,
}) => {
  const [horizonMode, setHorizonMode] = useState<'duration' | 'date' | 'smart'>(() => {
    if (context.targetDate) return 'date';
    if (context.inferredScenario) return 'smart';
    return 'duration';
  });
  const [showAdvanced, setShowAdvanced] = useState<boolean>(false);
  const [customEquityMode, setCustomEquityMode] = useState<boolean>(context.desiredEquityPercent !== undefined);

  const currentPreset = presets.find((p) => p.type === context.goalType) || presets[0];
  const isEmergency = context.goalType === 'EmergencyFund';
  const isBalancedAllowed = context.horizonMonths >= 36 && !isEmergency; // 3+ years
  const isGrowthAllowed = context.horizonMonths >= 60 && !isEmergency;   // 5+ years

  const calculateDateFromMonths = (monthsCount: number): string => {
    const d = new Date();
    const totalMonths = d.getMonth() + 1 + monthsCount;
    const targetYear = d.getFullYear() + Math.floor((totalMonths - 1) / 12);
    const targetMonth = ((totalMonths - 1) % 12) + 1;
    return `${targetYear}-${String(targetMonth).padStart(2, '0')}-01`;
  };

  const handleSelectScenario = (sc: ScenarioResult) => {
    onChange({
      ...context,
      horizonMonths: sc.horizonMonths,
      riskMode: sc.riskMode,
      inferredScenario: sc.scenarioKey,
      desiredEquityPercent: undefined,
      targetDate: undefined,
    });
    setHorizonMode('duration');
  };

  const handleSwitchToDuration = () => {
    setHorizonMode('duration');
    onChange({
      ...context,
      targetDate: undefined,
    });
  };

  const handleSwitchToDate = () => {
    setHorizonMode('date');
    if (!context.targetDate) {
      const defaultDate = calculateDateFromMonths(context.horizonMonths);
      handleDateChange(defaultDate.slice(0, 7));
    }
  };

  const handleGoalChange = (newType: GoalType) => {
    const selected = presets.find((p) => p.type === newType);
    const defaultMonths = selected?.defaultHorizonMonths ?? 60;
    const isEmerg = newType === 'EmergencyFund';

    let nextMode: RiskMode = context.riskMode;
    if (isEmerg) {
      nextMode = 'Safe';
    } else if (nextMode === 'Growth' && defaultMonths < 60) {
      nextMode = defaultMonths >= 36 ? 'Balanced' : 'Safe';
    } else if (nextMode === 'Balanced' && defaultMonths < 36) {
      nextMode = 'Safe';
    }

    const nextTargetDate = horizonMode === 'date' ? calculateDateFromMonths(defaultMonths) : undefined;

    onChange({
      ...context,
      goalType: newType,
      horizonMonths: defaultMonths,
      riskMode: nextMode,
      hasDaughterUnder10: newType === 'ChildEducationMarriage' ? context.hasDaughterUnder10 : false,
      desiredEquityPercent: isEmerg ? 0 : context.desiredEquityPercent,
      inferredScenario: undefined,
      targetDate: nextTargetDate,
    });
  };

  const handleAmountAdd = (addLakhs: number) => {
    const current = context.targetAmount || 0;
    onChange({
      ...context,
      targetAmount: current + addLakhs * 100000,
    });
  };

  const handleLumpSumAdd = (addLakhs: number) => {
    const current = context.lumpSumAmount || 0;
    const next = current + addLakhs * 100000;
    onChange({
      ...context,
      lumpSumAmount: next,
      targetAmount: (context.investmentType || 'Sip') === 'LumpSum' ? Math.max(context.targetAmount, next) : context.targetAmount,
    });
  };

  const handleDateChange = (dateStr: string) => {
    if (!dateStr || !dateStr.trim()) {
      onChange({
        ...context,
        targetDate: undefined,
      });
      return;
    }

    const parts = dateStr.trim().split('-');
    if (parts.length < 2) return;
    const targetYear = parseInt(parts[0], 10);
    const targetMonth = parseInt(parts[1], 10);
    if (isNaN(targetYear) || isNaN(targetMonth) || targetMonth < 1 || targetMonth > 12) return;

    const now = new Date();
    const nowYear = now.getFullYear();
    const nowMonth = now.getMonth() + 1; // 1-12

    const months = (targetYear - nowYear) * 12 + (targetMonth - nowMonth);
    const validMonths = Math.max(1, months);

    let nextMode = context.riskMode;
    if (validMonths < 36) nextMode = 'Safe';
    else if (validMonths < 60 && nextMode === 'Growth') nextMode = 'Balanced';

    const normalizedDate = `${targetYear}-${String(targetMonth).padStart(2, '0')}-01`;

    onChange({
      ...context,
      targetDate: normalizedDate,
      horizonMonths: validMonths,
      riskMode: nextMode,
      inferredScenario: undefined,
    });
  };

  const handleRiskModeChange = (mode: RiskMode) => {
    let defaultEquity: number | undefined = undefined;
    if (mode === 'Safe') defaultEquity = 0;
    else if (mode === 'Balanced') defaultEquity = 40;
    else if (mode === 'Growth') defaultEquity = 65;

    onChange({
      ...context,
      riskMode: mode,
      desiredEquityPercent: customEquityMode ? context.desiredEquityPercent : defaultEquity,
    });
  };

  const handleCustomEquityChange = (val: number) => {
    onChange({
      ...context,
      desiredEquityPercent: val,
      riskMode: val === 0 ? 'Safe' : (val <= 45 ? 'Balanced' : 'Growth'),
    });
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (horizonMode === 'date' && !context.targetDate) {
          return;
        }
        onSubmit();
      }}
      className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-sm space-y-5"
    >
      {/* 1. Goal Selection */}
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-2">
          1. Select Financial Goal
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {presets.map((preset) => {
            const isSelected = context.goalType === preset.type;
            return (
              <button
                key={preset.type}
                type="button"
                onClick={() => handleGoalChange(preset.type)}
                className={`text-left p-3 rounded-xl border transition-all text-sm flex flex-col justify-between cursor-pointer ${
                  isSelected
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-900 dark:text-white shadow-md shadow-emerald-500/10 dark:shadow-emerald-950/50'
                    : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-700/60 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                }`}
              >
                <div className="font-semibold text-xs leading-snug">{preset.title}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 flex items-center justify-between">
                  <span>{monthsToYearsLabel(preset.defaultHorizonMonths)}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300">
                    {preset.liquidityNeed}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
        {currentPreset && (
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 flex items-start gap-1.5">
            <span className="text-emerald-600 dark:text-emerald-400 font-medium">Goal Guidance:</span>
            {currentPreset.notes}
          </p>
        )}
      </div>

      {/* 2. Investment Method & Corpus */}
      <div className="space-y-3">
        {/* Investment Mode Toggle */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
              <Coins className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              2. Investment Method
            </label>
            <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
              {(context.investmentType || 'Sip') === 'Sip'
                ? 'Monthly Recurring'
                : (context.investmentType || 'Sip') === 'LumpSum'
                ? 'Direct One-Time'
                : 'Hybrid (Upfront + Monthly)'}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 bg-slate-100 dark:bg-slate-900/90 p-1 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...context,
                  investmentType: 'Sip',
                })
              }
              className={`py-2 px-2 rounded-lg font-semibold flex flex-col sm:flex-row items-center justify-center gap-1.5 transition-all cursor-pointer text-center ${
                (!context.investmentType || context.investmentType === 'Sip')
                  ? 'bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-300 shadow-xs border border-emerald-500/40'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Repeat className="w-3.5 h-3.5 shrink-0" />
              <span>Monthly SIP</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const ls = context.lumpSumAmount && context.lumpSumAmount > 0 ? context.lumpSumAmount : 500000;
                onChange({
                  ...context,
                  investmentType: 'LumpSum',
                  lumpSumAmount: ls,
                  targetAmount: Math.max(context.targetAmount, ls),
                });
              }}
              className={`py-2 px-2 rounded-lg font-semibold flex flex-col sm:flex-row items-center justify-center gap-1.5 transition-all cursor-pointer text-center ${
                context.investmentType === 'LumpSum'
                  ? 'bg-white dark:bg-slate-800 text-teal-700 dark:text-teal-300 shadow-xs border border-teal-500/40'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Coins className="w-3.5 h-3.5 shrink-0" />
              <span>Direct Lump Sum</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const ls = context.lumpSumAmount && context.lumpSumAmount > 0 ? context.lumpSumAmount : 200000;
                onChange({
                  ...context,
                  investmentType: 'Both',
                  lumpSumAmount: ls,
                });
              }}
              className={`py-2 px-2 rounded-lg font-semibold flex flex-col sm:flex-row items-center justify-center gap-1.5 transition-all cursor-pointer text-center ${
                context.investmentType === 'Both'
                  ? 'bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 shadow-xs border border-indigo-500/40'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <ArrowRightLeft className="w-3.5 h-3.5 shrink-0" />
              <span>Both (Lump Sum + SIP)</span>
            </button>
          </div>
        </div>

        {/* Dynamic Inputs based on investment method */}
        {/* Case A: LumpSum Mode */}
        {context.investmentType === 'LumpSum' && (
          <div className="bg-teal-50/60 dark:bg-teal-950/20 border border-teal-200 dark:border-teal-800/60 p-3.5 rounded-xl space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-teal-900 dark:text-teal-200 flex items-center gap-1.5">
                <Coins className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                Lump Sum Amount to Invest Directly
              </label>
              <span className="text-sm font-black text-teal-700 dark:text-teal-300">
                {formatLakhsCrores(context.lumpSumAmount || 0)}
              </span>
            </div>

            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-semibold text-base">
                ₹
              </span>
              <input
                type="number"
                min={10000}
                step={10000}
                value={context.lumpSumAmount || ''}
                onChange={(e) => {
                  const val = Math.max(0, parseFloat(e.target.value) || 0);
                  onChange({
                    ...context,
                    lumpSumAmount: val,
                    targetAmount: Math.max(context.targetAmount, val),
                  });
                }}
                className="w-full pl-8 pr-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-teal-300 dark:border-teal-700 text-slate-900 dark:text-white font-semibold text-base focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500 transition-colors"
                placeholder="e.g. 10,00,000"
                required
              />
            </div>

            {/* Quick Lump Sum Chips */}
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <span className="text-[11px] text-teal-800 dark:text-teal-300 mr-1 font-medium">Quick add:</span>
              {[
                { label: '+₹1 Lakh', val: 1 },
                { label: '+₹5 Lakhs', val: 5 },
                { label: '+₹10 Lakhs', val: 10 },
                { label: '+₹25 Lakhs', val: 25 },
                { label: '+₹50 Lakhs', val: 50 },
              ].map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => handleLumpSumAdd(chip.val)}
                  className="text-[11px] px-2.5 py-1 rounded-lg bg-white hover:bg-teal-100 dark:bg-teal-900/60 dark:hover:bg-teal-800 border border-teal-200 dark:border-teal-700 text-teal-900 dark:text-teal-200 transition-colors cursor-pointer"
                >
                  {chip.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...context,
                    lumpSumAmount: 1000000,
                    targetAmount: 1000000,
                  })
                }
                className="text-[11px] px-2.5 py-1 rounded-lg bg-white hover:bg-teal-100 dark:bg-teal-900/40 dark:hover:bg-teal-800 border border-teal-200 dark:border-teal-700 text-teal-700 dark:text-teal-300 transition-colors ml-auto cursor-pointer"
              >
                Reset ₹10L
              </button>
            </div>
            <p className="text-[11px] text-teal-700 dark:text-teal-300/80 m-0">
              💡 Entire lump sum is allocated directly across top-ranked instruments and compounded over your time horizon with zero monthly SIP commitment.
            </p>
          </div>
        )}

        {/* Case B: Both Mode */}
        {context.investmentType === 'Both' && (
          <div className="space-y-3 bg-indigo-50/60 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-800/60 p-3.5 rounded-xl">
            {/* Lump Sum Part */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-indigo-900 dark:text-indigo-200 flex items-center gap-1.5">
                  <Coins className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                  1. Upfront Lump Sum Investment
                </label>
                <span className="text-sm font-bold text-indigo-700 dark:text-indigo-300">
                  {formatLakhsCrores(context.lumpSumAmount || 0)}
                </span>
              </div>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-semibold text-base">
                  ₹
                </span>
                <input
                  type="number"
                  min={10000}
                  step={10000}
                  value={context.lumpSumAmount || ''}
                  onChange={(e) =>
                    onChange({
                      ...context,
                      lumpSumAmount: Math.max(0, parseFloat(e.target.value) || 0),
                    })
                  }
                  className="w-full pl-8 pr-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-indigo-300 dark:border-indigo-700 text-slate-900 dark:text-white font-semibold text-base focus:border-indigo-500 focus:outline-none"
                  placeholder="e.g. 5,00,000"
                />
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { label: '+₹1L', val: 1 },
                  { label: '+₹2L', val: 2 },
                  { label: '+₹5L', val: 5 },
                  { label: '+₹10L', val: 10 },
                ].map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => handleLumpSumAdd(chip.val)}
                    className="text-[10px] px-2 py-0.5 rounded bg-white dark:bg-indigo-900/60 border border-indigo-200 dark:border-indigo-700 text-indigo-900 dark:text-indigo-200 hover:bg-indigo-100 cursor-pointer"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Target Corpus Part */}
            <div className="space-y-1.5 pt-2 border-t border-indigo-200/60 dark:border-indigo-800/50">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-indigo-900 dark:text-indigo-200 flex items-center gap-1.5">
                  <Target className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                  2. Total Target Maturity Corpus
                </label>
                <span className="text-sm font-bold text-indigo-700 dark:text-indigo-300">
                  {formatLakhsCrores(context.targetAmount)}
                </span>
              </div>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-semibold text-base">
                  ₹
                </span>
                <input
                  type="number"
                  min={10000}
                  step={10000}
                  value={context.targetAmount || ''}
                  onChange={(e) =>
                    onChange({
                      ...context,
                      targetAmount: Math.max(0, parseFloat(e.target.value) || 0),
                    })
                  }
                  className="w-full pl-8 pr-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-indigo-300 dark:border-indigo-700 text-slate-900 dark:text-white font-semibold text-base focus:border-indigo-500 focus:outline-none"
                  placeholder="e.g. 25,00,000"
                  required
                />
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { label: '+₹5 Lakhs', val: 5 },
                  { label: '+₹10 Lakhs', val: 10 },
                  { label: '+₹25 Lakhs', val: 25 },
                ].map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => handleAmountAdd(chip.val)}
                    className="text-[10px] px-2 py-0.5 rounded bg-white dark:bg-indigo-900/60 border border-indigo-200 dark:border-indigo-700 text-indigo-900 dark:text-indigo-200 hover:bg-indigo-100 cursor-pointer"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-indigo-700 dark:text-indigo-300/80 m-0 pt-1">
                ✨ Your upfront lump sum will be invested and compound over time; required monthly SIP will be computed to bridge any remaining gap.
              </p>
            </div>
          </div>
        )}

        {/* Case C: Sip Only (Standard) */}
        {(!context.investmentType || context.investmentType === 'Sip') && (
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                Target Corpus Amount
              </label>
              <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                {formatLakhsCrores(context.targetAmount)}
              </span>
            </div>

            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-semibold text-base">
                ₹
              </span>
              <input
                type="number"
                min={10000}
                step={10000}
                value={context.targetAmount || ''}
                onChange={(e) =>
                  onChange({
                    ...context,
                    targetAmount: Math.max(0, parseFloat(e.target.value) || 0),
                  })
                }
                className="w-full pl-8 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/90 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-semibold text-base focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 transition-colors"
                placeholder="e.g. 25,00,000"
                required
              />
            </div>

            {/* Quick Amount Chips */}
            <div className="flex flex-wrap items-center gap-1.5 mt-2">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 mr-1">Quick add:</span>
              {[
                { label: '+₹5 Lakhs', val: 5 },
                { label: '+₹10 Lakhs', val: 10 },
                { label: '+₹25 Lakhs', val: 25 },
                { label: '+₹50 Lakhs', val: 50 },
                { label: '+₹1 Crore', val: 100 },
              ].map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => handleAmountAdd(chip.val)}
                  className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
                >
                  {chip.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => onChange({ ...context, targetAmount: 2500000 })}
                className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 transition-colors ml-auto cursor-pointer"
              >
                Reset ₹25L
              </button>
            </div>
          </div>
        )}

        {/* Inflation-Adjusted Target Mode ("Today's Value vs Future Cost") */}
        <div className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/50 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-amber-950 dark:text-amber-200">
              <input
                type="checkbox"
                checked={!!context.adjustForInflation}
                onChange={(e) =>
                  onChange({
                    ...context,
                    adjustForInflation: e.target.checked,
                    inflationRatePercent: context.inflationRatePercent ?? 6,
                  })
                }
                className="w-4 h-4 rounded accent-amber-600 cursor-pointer"
              />
              <span>Target is in Today&apos;s Value (Adjust for Inflation)</span>
            </label>
            <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700">
              {context.adjustForInflation
                ? `${context.inflationRatePercent ?? 6}% p.a.`
                : 'Nominal Fixed'}
            </span>
          </div>

          {context.adjustForInflation && (
            <div className="space-y-2 pt-1 border-t border-amber-200/70 dark:border-amber-800/40">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    { label: 'General CPI (6%)', rate: 6 },
                    { label: 'Lifestyle (7%)', rate: 7 },
                    { label: 'Education (9%)', rate: 9 },
                    { label: 'Medical (10%)', rate: 10 },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() =>
                        onChange({
                          ...context,
                          inflationRatePercent: preset.rate,
                        })
                      }
                      className={`text-[10px] px-2 py-0.5 rounded-md font-semibold border transition-colors cursor-pointer ${
                        (context.inflationRatePercent ?? 6) === preset.rate
                          ? 'bg-amber-600 text-white border-amber-500'
                          : 'bg-white dark:bg-slate-800 text-amber-900 dark:text-amber-200 border-amber-200 dark:border-amber-700 hover:border-amber-400'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1 text-xs">
                  <span className="text-[11px] text-amber-800 dark:text-amber-300 font-medium">Custom:</span>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    step={0.5}
                    value={context.inflationRatePercent ?? 6}
                    onChange={(e) =>
                      onChange({
                        ...context,
                        inflationRatePercent: Math.max(0, Math.min(20, parseFloat(e.target.value) || 0)),
                      })
                    }
                    className="w-16 px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-100 font-bold text-xs text-right"
                  />
                  <span className="text-[11px] text-amber-800 dark:text-amber-300">%</span>
                </div>
              </div>

              {context.targetAmount > 0 && context.horizonMonths > 0 && (
                <div className="text-[11px] text-amber-900 dark:text-amber-200 bg-white/80 dark:bg-slate-900/60 px-3 py-1.5 rounded-lg border border-amber-200/80 dark:border-amber-800/50 flex flex-wrap items-center justify-between gap-1">
                  <span>
                    <strong>{formatLakhsCrores(context.targetAmount)}</strong> today ={' '}
                    <strong className="text-amber-700 dark:text-amber-300">
                      {formatLakhsCrores(
                        Math.round(
                          context.targetAmount *
                            Math.pow(1 + (context.inflationRatePercent ?? 6) / 100, context.horizonMonths / 12)
                        )
                      )}
                    </strong>{' '}
                    future target
                  </span>
                  <span className="text-[10px] text-amber-700 dark:text-amber-400">
                    Over {monthsToYearsLabel(context.horizonMonths)} @ {context.inflationRatePercent ?? 6}% p.a.
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 3. Horizon Selection */}
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 mb-2">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
            3. Time Horizon
          </label>
          <div className="flex items-center bg-slate-100 dark:bg-slate-900 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs">
            <button
              type="button"
              onClick={handleSwitchToDuration}
              className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                horizonMode === 'duration'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Duration
            </button>
            <button
              type="button"
              onClick={handleSwitchToDate}
              className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                horizonMode === 'date'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Target Date
            </button>
            <button
              type="button"
              onClick={() => setHorizonMode('smart')}
              className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer flex items-center gap-1 ${
                horizonMode === 'smart'
                  ? 'bg-teal-100 dark:bg-teal-900/80 text-teal-800 dark:text-teal-200 border border-teal-400 dark:border-teal-600 font-semibold'
                  : 'text-teal-600 dark:text-teal-400 hover:text-teal-700 dark:hover:text-teal-300'
              }`}
            >
              <Wand2 className="w-3 h-3" />
              <span>Help me decide</span>
            </button>
          </div>
        </div>

        {horizonMode === 'smart' ? (
          <SmartHorizonPanel
            context={context}
            onSelectScenario={handleSelectScenario}
            onClose={() => setHorizonMode('duration')}
          />
        ) : horizonMode === 'duration' ? (
          <div className="space-y-2 bg-slate-50 dark:bg-slate-900/60 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700/60">
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <span className="text-slate-800 dark:text-slate-300 font-medium">
                  {monthsToYearsLabel(context.horizonMonths)}
                </span>
                {context.inferredScenario && (
                  <span className="text-[10px] px-2 py-0.5 rounded bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-300 border border-teal-300 dark:border-teal-800 font-semibold">
                    Inferred: {context.inferredScenario} plan
                  </span>
                )}
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {context.horizonMonths} total months
              </span>
            </div>
            <input
              type="range"
              min={3}
              max={360}
              step={3}
              value={context.horizonMonths}
              onChange={(e) => {
                const m = parseInt(e.target.value, 10);
                let nextMode = context.riskMode;
                if (m < 36) nextMode = 'Safe';
                else if (m < 60 && nextMode === 'Growth') nextMode = 'Balanced';

                onChange({
                  ...context,
                  horizonMonths: m,
                  riskMode: nextMode,
                  inferredScenario: undefined,
                  targetDate: undefined,
                });
              }}
              className="w-full accent-emerald-500 h-2 bg-slate-300 dark:bg-slate-700 rounded-lg cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500 dark:text-slate-400">
              <span>3 mos (Emergency)</span>
              <span>3 yrs (Balanced Unlocks)</span>
              <span>5 yrs (Growth Unlocks)</span>
              <span>15 yrs (PPF Max)</span>
              <span>30 yrs (Retirement)</span>
            </div>
          </div>
        ) : (
          <div className="bg-slate-50 dark:bg-slate-900/60 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700/60 space-y-2">
            <label className="text-xs text-slate-700 dark:text-slate-300 block font-medium">
              Choose target milestone date (e.g., child turns 18, wedding date, maturity target):
            </label>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <input
                type="month"
                min={`${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`}
                value={context.targetDate ? context.targetDate.slice(0, 7) : ''}
                onChange={(e) => handleDateChange(e.target.value)}
                className="px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-sm focus:border-emerald-500 focus:outline-none"
              />
              <span className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                = {monthsToYearsLabel(context.horizonMonths)} ({context.horizonMonths} monthly contributions)
              </span>
            </div>
            {!context.targetDate && (
              <p className="text-[11px] text-amber-600 dark:text-amber-400 m-0">
                Please select a future target month and year.
              </p>
            )}
          </div>
        )}
      </div>


      {/* 4. Risk & Mutual Fund Equity Mode */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            4. Risk & Equity Allocation Profile
          </label>
          <button
            type="button"
            onClick={() => {
              const toggled = !customEquityMode;
              setCustomEquityMode(toggled);
              if (!toggled) {
                onChange({ ...context, desiredEquityPercent: undefined });
              } else {
                const current = context.riskMode === 'Safe' ? 0 : (context.riskMode === 'Balanced' ? 40 : 65);
                onChange({ ...context, desiredEquityPercent: current });
              }
            }}
            className="text-[11px] text-teal-600 dark:text-teal-400 hover:text-teal-700 dark:hover:text-teal-300 underline font-medium cursor-pointer"
          >
            {customEquityMode ? 'Use Preset Mode' : 'Customize Equity %'}
          </button>
        </div>

        {/* 3 Preset Modes */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {/* Safe Mode */}
          <button
            type="button"
            onClick={() => handleRiskModeChange('Safe')}
            className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
              context.riskMode === 'Safe'
                ? 'bg-emerald-50 dark:bg-emerald-950/70 border-emerald-500 text-slate-900 dark:text-white shadow-md shadow-emerald-500/10 dark:shadow-emerald-950/50'
                : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-700/80 text-slate-800 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
            }`}
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs flex items-center gap-1">
                  <Shield className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  Safe (0% Equity)
                </span>
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/80 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 font-semibold">
                  Capital Safety
                </span>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 leading-snug">
                100% sovereign small-savings (PPF, SSY, SCSS), bank FDs & short debt. Zero equity drawdowns.
              </p>
            </div>
          </button>

          {/* Balanced Mode */}
          <button
            type="button"
            disabled={!isBalancedAllowed}
            onClick={() => {
              if (isBalancedAllowed) handleRiskModeChange('Balanced');
            }}
            className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
              context.riskMode === 'Balanced'
                ? 'bg-emerald-50 dark:bg-emerald-950/70 border-emerald-500 text-slate-900 dark:text-white shadow-md shadow-emerald-500/10 dark:shadow-emerald-950/50 cursor-pointer'
                : isBalancedAllowed
                ? 'bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-700/80 text-slate-800 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600 cursor-pointer'
                : 'bg-slate-100 dark:bg-slate-900/30 border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed opacity-60'
            }`}
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs flex items-center gap-1">
                  <Scale className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                  Balanced (30–50%)
                </span>
                <span
                  className={`text-[9px] px-1.5 py-0.5 rounded border font-semibold ${
                    isBalancedAllowed
                      ? 'bg-cyan-100 dark:bg-cyan-950/80 text-cyan-800 dark:text-cyan-300 border-cyan-300 dark:border-cyan-800'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-500 border-slate-300 dark:border-slate-700'
                  }`}
                >
                  {isBalancedAllowed ? '3+ Yrs' : '< 3 Yrs'}
                </span>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 leading-snug">
                Unlocks <strong>Balanced Advantage (BAF)</strong>, Aggressive Hybrid & Nifty 50 Index for lower drawdown.
              </p>
            </div>
          </button>

          {/* Growth Mode */}
          <button
            type="button"
            disabled={!isGrowthAllowed}
            onClick={() => {
              if (isGrowthAllowed) handleRiskModeChange('Growth');
            }}
            className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
              context.riskMode === 'Growth' || context.riskMode === 'SafePlusGrowth'
                ? 'bg-emerald-50 dark:bg-emerald-950/70 border-emerald-500 text-slate-900 dark:text-white shadow-md shadow-emerald-500/10 dark:shadow-emerald-950/50 cursor-pointer'
                : isGrowthAllowed
                ? 'bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-700/80 text-slate-800 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600 cursor-pointer'
                : 'bg-slate-100 dark:bg-slate-900/30 border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed opacity-60'
            }`}
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  Growth (50–75%)
                </span>
                <span
                  className={`text-[9px] px-1.5 py-0.5 rounded border font-semibold ${
                    isGrowthAllowed
                      ? 'bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-800'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-500 border-slate-300 dark:border-slate-700'
                  }`}
                >
                  {isGrowthAllowed ? '5+ Yrs' : '< 5 Yrs'}
                </span>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 leading-snug">
                Multi-fund equity: <strong>Flexi-Cap, Mid-Cap, Small-Cap, Index & ELSS</strong> with sovereign anchors.
              </p>
            </div>
          </button>
        </div>

        {/* Custom Equity Slider (If activated) */}
        {customEquityMode && !isEmergency && (
          <div className="bg-slate-50 dark:bg-slate-900/90 p-3.5 rounded-xl border border-teal-500/40 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-700 dark:text-slate-300 font-semibold flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                Target Equity Mutual Fund Exposure:
              </span>
              <span className="font-bold text-teal-600 dark:text-teal-300 text-sm">
                {context.desiredEquityPercent ?? 50}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={80}
              step={5}
              value={context.desiredEquityPercent ?? 50}
              onChange={(e) => handleCustomEquityChange(parseInt(e.target.value, 10))}
              className="w-full accent-teal-500 dark:accent-teal-400 h-2 bg-slate-300 dark:bg-slate-700 rounded-lg cursor-pointer"
            />
            <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
              <span>0% (100% Safe Debt)</span>
              <span>25% (Conservative)</span>
              <span>50% (Balanced)</span>
              <span>75% (Aggressive Growth)</span>
            </div>
          </div>
        )}

      </div>

      {/* 5. Tax Regime & Slab Context */}
      <div className="bg-slate-50 dark:bg-slate-900/70 p-4 rounded-xl border border-slate-200 dark:border-slate-700/70 space-y-4">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
            5. Tax Regime & Income Slab
          </label>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Budget 2025/2026 Rules</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Regime Toggle */}
          <div>
            <span className="text-xs text-slate-700 dark:text-slate-300 block mb-1.5 font-medium">Income Tax Regime:</span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onChange({ ...context, taxRegime: 'New' })}
                className={`py-2 px-3 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                  context.taxRegime === 'New'
                    ? 'bg-emerald-600 text-white border-emerald-600 dark:bg-emerald-900/70 dark:border-emerald-500'
                    : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                New Regime (Default)
              </button>
              <button
                type="button"
                onClick={() => onChange({ ...context, taxRegime: 'Old' })}
                className={`py-2 px-3 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                  context.taxRegime === 'Old'
                    ? 'bg-emerald-600 text-white border-emerald-600 dark:bg-emerald-900/70 dark:border-emerald-500'
                    : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Old Regime (80C)
              </button>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5 leading-snug">
              {context.taxRegime === 'New'
                ? 'Sec 87A rebate makes income up to ₹12.75L salaried tax-free. Equity LTCG taxed at 12.5% above ₹1.25L exemption.'
                : 'Sec 80C deduction applies up to ₹1.5L/yr (PPF, SSY, ELSS Mutual Funds, 5-yr FD).'}
            </p>
          </div>

          {/* Tax Slab Selector */}
          <div>
            <span className="text-xs text-slate-700 dark:text-slate-300 block mb-1.5 font-medium">Your Top Marginal Slab:</span>
            <select
              value={context.userTaxSlabPercent}
              onChange={(e) =>
                onChange({
                  ...context,
                  userTaxSlabPercent: parseFloat(e.target.value) || 0,
                })
              }
              className="w-full py-2 px-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-xs font-medium focus:border-emerald-500 focus:outline-none"
            >
              <option value={0}>0% (Income below taxable threshold)</option>
              <option value={5}>5% Slab (₹3L–₹6L Old / Lower Bracket)</option>
              <option value={10}>10% Slab</option>
              <option value={15}>15% Slab (₹12L–₹16L New Regime)</option>
              <option value={20}>20% Slab (₹16L–₹20L New / ₹5L–₹10L Old)</option>
              <option value={25}>25% Slab (₹20L–₹24L New Regime)</option>
              <option value={30}>30% Slab (Above ₹24L New / Above ₹10L Old)</option>
            </select>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5 leading-snug">
              Calculates accurate post-tax yield on slab-taxed instruments (FD, RD, Debt MFs, NSC).
            </p>
          </div>
        </div>
      </div>

      {/* Goal Specific Inputs & Optional Lump Sum */}
      <div className="space-y-3">
        {context.goalType === 'ChildEducationMarriage' && (
          <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 flex items-start gap-3">
            <input
              type="checkbox"
              id="daughterCheck"
              checked={context.hasDaughterUnder10}
              onChange={(e) =>
                onChange({
                  ...context,
                  hasDaughterUnder10: e.target.checked,
                })
              }
              className="mt-1 h-4 w-4 rounded accent-amber-500 bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 cursor-pointer"
            />
            <label htmlFor="daughterCheck" className="text-xs text-slate-800 dark:text-slate-200 cursor-pointer">
              <strong className="text-amber-800 dark:text-amber-300 block">Goal is for a Daughter under 10 years old?</strong>
              Unlocks <strong>Sukanya Samriddhi Yojana (SSY)</strong> — sovereign 8.2% p.a. guaranteed return with 100% EEE tax-free status.
            </label>
          </div>
        )}

        <div>
          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="text-xs text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200 font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <span>{showAdvanced ? '− Hide' : '+ Show'} Optional Inputs (Existing Savings, Senior Citizen)</span>
          </button>

          {showAdvanced && (
            <div className="mt-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700/60 space-y-3">
              <div>
                <label className="text-xs text-slate-700 dark:text-slate-300 block mb-1">
                  Existing Savings Earmarked (Lump-Sum Offset):
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs">₹</span>
                  <input
                    type="number"
                    min={0}
                    step={25000}
                    value={context.currentSavings || ''}
                    onChange={(e) =>
                      onChange({
                        ...context,
                        currentSavings: Math.max(0, parseFloat(e.target.value) || 0),
                      })
                    }
                    className="w-full pl-7 pr-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-xs focus:border-emerald-500 focus:outline-none"
                    placeholder="e.g. 5,00,000"
                  />
                </div>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">
                  This lump sum will grow with compound interest and automatically reduce your monthly SIP requirement.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={context.isSeniorCitizen}
                    onChange={(e) => onChange({ ...context, isSeniorCitizen: e.target.checked })}
                    className="h-3.5 w-3.5 rounded accent-emerald-500 bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700"
                  />
                  <span>Senior Citizen (Age 60+) — Unlocks SCSS (8.2%)</span>
                </label>

                <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={context.isSalaried}
                    onChange={(e) => onChange({ ...context, isSalaried: e.target.checked })}
                    className="h-3.5 w-3.5 rounded accent-emerald-500 bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700"
                  />
                  <span>Salaried Employee (EPF / VPF Eligible)</span>
                </label>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        disabled={
          isLoading ||
          (context.investmentType === 'LumpSum'
            ? !context.lumpSumAmount || context.lumpSumAmount <= 0
            : !context.targetAmount || context.targetAmount <= 0) ||
          (horizonMode === 'date' && !context.targetDate)
        }
        className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-500 to-emerald-600 hover:from-emerald-500 hover:to-teal-400 text-white font-bold text-sm shadow-lg shadow-emerald-600/30 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
      >
        {isLoading ? (
          <span>Computing Portfolio Allocation...</span>
        ) : (
          <>
            <Sparkles className="w-4 h-4" />
            <span>
              {context.investmentType === 'LumpSum'
                ? 'Generate Lump Sum Portfolio Allocation'
                : context.investmentType === 'Both'
                ? 'Generate Lump Sum + SIP Portfolio Plan'
                : 'Generate Portfolio & Monthly SIP Split'}
            </span>
          </>
        )}
      </button>
    </form>
  );
};
