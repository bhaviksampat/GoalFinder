import React, { useState } from 'react';
import type { GoalContext, GoalPreset, GoalType, RiskMode, ScenarioResult } from '../types';
import { formatLakhsCrores, monthsToYearsLabel } from '../utils/formatters';
import {
  Target,
  Clock,
  Sparkles,
  Shield,
  Scale,
  TrendingUp,
  Layers,
  Wand2,
  Coins,
  Repeat,
  ArrowRightLeft,
  ArrowRight,
  ArrowLeft,
  SlidersHorizontal,
  ChevronDown,
} from 'lucide-react';
import { SmartHorizonPanel } from './SmartHorizonPanel';

interface GoalInputFormProps {
  presets: GoalPreset[];
  context: GoalContext;
  onChange: (updated: GoalContext) => void;
  onSubmit: () => void;
  isLoading: boolean;
  wizardStep?: 0 | 1 | 2 | 3;
  onStepChange?: (step: 0 | 1 | 2 | 3) => void;
}

export const GoalInputForm: React.FC<GoalInputFormProps> = ({
  presets,
  context,
  onChange,
  onSubmit,
  isLoading,
  wizardStep,
  onStepChange,
}) => {
  const [horizonMode, setHorizonMode] = useState<'duration' | 'date' | 'smart'>(() => {
    if (context.targetDate) return 'date';
    if (context.inferredScenario) return 'smart';
    return 'duration';
  });
  const [showAdvanced, setShowAdvanced] = useState<boolean>(false);
  const [inflationOptedOut, setInflationOptedOut] = useState<boolean>(false);
  const [customEquityMode, setCustomEquityMode] = useState<boolean>(
    context.desiredEquityPercent !== undefined
  );

  const showStep1 = wizardStep === undefined || wizardStep === 1;
  const showStep2 = wizardStep === undefined || wizardStep === 2;

  const currentPreset = presets.find((p) => p.type === context.goalType) || presets[0];
  const isNoGoal = !!context.hasNoSpecificGoal;
  const hasEmergencyReserve = context.hasEmergencyReserve ?? true;
  const isEmergency = !isNoGoal && context.goalType === 'EmergencyFund';
  const isBalancedAllowed =
    context.horizonMonths >= 36 && !isEmergency && !(isNoGoal && !hasEmergencyReserve);
  const isGrowthAllowed =
    context.horizonMonths >= 60 && !isEmergency && !(isNoGoal && !hasEmergencyReserve);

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
    const defaultInfRate = newType === 'ChildEducationMarriage' ? 9 : 6;
    const shouldAdjustInflation = !isEmerg && defaultMonths >= 36 && !inflationOptedOut;

    onChange({
      ...context,
      goalType: newType,
      hasNoSpecificGoal: false,
      horizonMonths: defaultMonths,
      adjustForInflation: shouldAdjustInflation,
      inflationRatePercent: shouldAdjustInflation ? defaultInfRate : context.inflationRatePercent,
      riskMode: nextMode,
      hasDaughterUnder10: newType === 'ChildEducationMarriage' ? context.hasDaughterUnder10 : false,
      desiredEquityPercent: isEmerg ? 0 : context.desiredEquityPercent,
      inferredScenario: undefined,
      targetDate: nextTargetDate,
    });
  };

  const handleSelectNoGoal = () => {
    const reserve = context.hasEmergencyReserve ?? true;
    const months = context.horizonMonths >= 12 ? context.horizonMonths : 36;
    onChange({
      ...context,
      goalType: 'GeneralWealth',
      hasNoSpecificGoal: true,
      hasEmergencyReserve: reserve,
      monthlySurplusAmount:
        context.monthlySurplusAmount && context.monthlySurplusAmount > 0
          ? context.monthlySurplusAmount
          : 15000,
      horizonMonths: months,
      adjustForInflation: false,
      hasDaughterUnder10: false,
      riskMode: !reserve ? 'Safe' : months >= 60 ? 'Growth' : months >= 36 ? 'Balanced' : 'Safe',
      desiredEquityPercent: !reserve ? 0 : undefined,
      inferredScenario: undefined,
      targetDate: undefined,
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
      targetAmount:
        (context.investmentType || 'Sip') === 'LumpSum'
          ? Math.max(context.targetAmount, next)
          : context.targetAmount,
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
    const nowMonth = now.getMonth() + 1;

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
      riskMode: val === 0 ? 'Safe' : val <= 45 ? 'Balanced' : 'Growth',
    });
  };

  const isSubmitDisabled =
    isLoading ||
    (isNoGoal
      ? context.investmentType === 'LumpSum'
        ? !context.lumpSumAmount || context.lumpSumAmount <= 0
        : context.investmentType === 'Both'
        ? (!context.lumpSumAmount || context.lumpSumAmount <= 0) &&
          (!context.monthlySurplusAmount || context.monthlySurplusAmount <= 0)
        : !context.monthlySurplusAmount || context.monthlySurplusAmount <= 0
      : context.investmentType === 'LumpSum'
      ? !context.lumpSumAmount || context.lumpSumAmount <= 0
      : !context.targetAmount || context.targetAmount <= 0) ||
    (horizonMode === 'date' && !context.targetDate);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (horizonMode === 'date' && !context.targetDate) {
          return;
        }
        onSubmit();
        if (onStepChange) {
          onStepChange(3);
        }
      }}
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-7 shadow-sm space-y-6"
    >
      {/* STEP 1: Choose Your Financial Goal */}
      {showStep1 && (
        <section aria-labelledby="step1-heading" className="space-y-4">
          <div>
            <h2
              id="step1-heading"
              className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white m-0"
            >
              What are you saving for?
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 mt-1 m-0">
              Choose the goal closest to your plan. We automatically suggest a safe timeline and eligible schemes.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {/* Dedicated Surplus-First No-Goal Option */}
            <button
              type="button"
              onClick={handleSelectNoGoal}
              aria-pressed={isNoGoal}
              className={`text-left p-4 rounded-2xl border-2 transition-all min-h-[96px] flex flex-col justify-between gap-2 cursor-pointer ${
                isNoGoal
                  ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-600 text-slate-900 dark:text-white shadow-sm'
                  : 'bg-teal-50/40 dark:bg-slate-800/60 border-dashed border-teal-400 dark:border-teal-700 text-slate-800 dark:text-slate-200 hover:border-teal-600 hover:bg-teal-50/80 dark:hover:bg-slate-800'
              }`}
            >
              <div>
                <div className="font-bold text-base leading-snug">No Specific Goal Yet</div>
                <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
                  I have spare cash or monthly savings and want a safe way to grow it.
                </div>
              </div>
              <div className="text-xs font-semibold text-teal-800 dark:text-teal-300 pt-1 flex items-center justify-between gap-2">
                <span>Flexible · Avoids lock-ins</span>
                <span className="px-2 py-0.5 rounded-full bg-white dark:bg-slate-900 border border-teal-300 dark:border-teal-700">
                  Surplus-First
                </span>
              </div>
            </button>

            {presets.map((preset) => {
              const isSelected = !isNoGoal && context.goalType === preset.type;
              return (
                <button
                  key={preset.type}
                  type="button"
                  onClick={() => handleGoalChange(preset.type)}
                  aria-pressed={isSelected}
                  className={`text-left p-4 rounded-2xl border-2 transition-all min-h-[96px] flex flex-col justify-between gap-2 cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-50 dark:bg-emerald-950/70 border-emerald-600 text-slate-900 dark:text-white shadow-sm'
                      : 'bg-slate-50/70 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-emerald-400 hover:bg-white dark:hover:bg-slate-800'
                  }`}
                >
                  <div>
                    <div className="font-bold text-base leading-snug">{preset.title}</div>
                    <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
                      {preset.description}
                    </div>
                  </div>
                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 pt-1 flex items-center justify-between gap-2">
                    <span>Typical: {monthsToYearsLabel(preset.defaultHorizonMonths)}</span>
                    <span className="px-2 py-0.5 rounded-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200">
                      {preset.liquidityNeed} access
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {isNoGoal ? (
            <div className="p-4 rounded-2xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-300 dark:border-teal-800 space-y-3">
              <div className="text-sm text-slate-800 dark:text-slate-200">
                <strong className="text-teal-800 dark:text-teal-300">Surplus-First Plan: </strong>
                Tell us how much you can invest and when you might need it—we prioritize flexible, low-lock-in options and project how your money grows over 1, 3, 5, and 10 years.
              </div>
              <div className="pt-2 border-t border-teal-200 dark:border-teal-800/60 flex items-start gap-3">
                <input
                  type="checkbox"
                  id="emergencyReserveCheck"
                  checked={hasEmergencyReserve}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    onChange({
                      ...context,
                      hasEmergencyReserve: checked,
                      riskMode: !checked ? 'Safe' : context.riskMode,
                      desiredEquityPercent: !checked ? 0 : context.desiredEquityPercent,
                    });
                  }}
                  className="mt-1 h-5 w-5 rounded accent-teal-600 cursor-pointer shrink-0"
                />
                <label htmlFor="emergencyReserveCheck" className="text-sm sm:text-base text-slate-900 dark:text-slate-100 cursor-pointer">
                  <strong className="block">I already have 6 months of emergency expenses saved</strong>
                  <span className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                    {hasEmergencyReserve
                      ? 'Great — unlocks flexible growth or balanced wealth options based on your timeline.'
                      : 'No problem — we will keep 100% of this surplus in zero-lock-in, market-safe options first.'}
                  </span>
                </label>
              </div>
            </div>
          ) : (
            currentPreset && (
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-sm text-slate-700 dark:text-slate-200">
                <strong className="text-emerald-700 dark:text-emerald-400">Why this matters: </strong>
                {currentPreset.notes}
              </div>
            )
          )}

          {context.goalType === 'ChildEducationMarriage' && (
            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/70 flex items-start gap-3.5">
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
                className="mt-1 h-5 w-5 rounded accent-amber-600 bg-white dark:bg-slate-900 border-slate-400 cursor-pointer shrink-0"
              />
              <label htmlFor="daughterCheck" className="text-sm sm:text-base text-slate-900 dark:text-slate-100 cursor-pointer">
                <strong className="text-amber-900 dark:text-amber-300 block">
                  Is this goal for a daughter under 10 years old?
                </strong>
                <span className="text-sm text-slate-700 dark:text-slate-300">
                  Unlocks <strong>Sukanya Samriddhi Yojana (SSY)</strong> — guaranteed 8.2% p.a. with 100% tax-free returns.
                </span>
              </label>
            </div>
          )}

          {wizardStep === 1 && onStepChange && (
            <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onStepChange(0)}
                  className="min-h-11 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold text-sm flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Start</span>
                </button>
                <span className="text-sm text-slate-600 dark:text-slate-300">
                  Step 1 of 3 · Next: choose your goal amount &amp; timeline
                </span>
              </div>
              <button
                type="button"
                onClick={() => onStepChange(2)}
                className="min-h-12 px-6 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-base shadow-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <span>Continue: Amount &amp; Timeline</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          )}
        </section>
      )}

      {/* STEP 2: Amount, Timeline & Comfort Level */}
      {showStep2 && (
        <section aria-labelledby="step2-heading" className="space-y-6">
          {wizardStep === 2 && (
            <div>
              <h2
                id="step2-heading"
                className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white m-0"
              >
                How much, when, and how safe?
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 mt-1 m-0">
                {isNoGoal ? (
                  <>
                    Tell us how much spare money you can invest and when you might need it for your{' '}
                    <strong className="text-teal-700 dark:text-teal-300">Surplus-First Wealth Plan</strong>.
                  </>
                ) : (
                  <>
                    Answer these 3 simple questions for your{' '}
                    <strong className="text-slate-900 dark:text-white">
                      {currentPreset?.title || context.goalType}
                    </strong>{' '}
                    plan.
                  </>
                )}
              </p>
            </div>
          )}

          {isNoGoal && wizardStep === 2 && (
            <div className="p-4 rounded-2xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-300 dark:border-teal-800 flex items-start gap-3">
              <input
                type="checkbox"
                id="emergencyReserveCheck"
                checked={hasEmergencyReserve}
                onChange={(e) => {
                  const checked = e.target.checked;
                  onChange({
                    ...context,
                    hasEmergencyReserve: checked,
                    riskMode: !checked ? 'Safe' : context.riskMode,
                    desiredEquityPercent: !checked ? 0 : context.desiredEquityPercent,
                  });
                }}
                className="mt-1 h-5 w-5 rounded accent-teal-600 cursor-pointer shrink-0"
              />
              <label htmlFor="emergencyReserveCheck" className="text-sm sm:text-base text-slate-900 dark:text-slate-100 cursor-pointer">
                <strong className="block">I already have 6 months of emergency expenses saved</strong>
                <span className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                  {hasEmergencyReserve
                    ? 'Great — unlocks flexible growth or balanced wealth options based on your timeline.'
                    : 'No problem — we will keep 100% of this surplus in zero-lock-in, market-safe options first.'}
                </span>
              </label>
            </div>
          )}

          {/* 2A. How you want to invest & Target Amount */}
          <div className="space-y-4 p-4 sm:p-5 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/80">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Coins className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                How do you want to invest?
              </label>
              <span className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                {(context.investmentType || 'Sip') === 'Sip'
                  ? 'Monthly Savings'
                  : context.investmentType === 'LumpSum'
                  ? 'One-Time Amount'
                  : 'One-Time + Monthly'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => onChange({ ...context, investmentType: 'Sip' })}
                className={`min-h-12 py-2.5 px-3 rounded-xl border-2 text-sm sm:text-base font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  !context.investmentType || context.investmentType === 'Sip'
                    ? 'bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-300 border-emerald-600 shadow-xs'
                    : 'bg-white/70 dark:bg-slate-900/50 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-400'
                }`}
              >
                <Repeat className="w-4 h-4 shrink-0" />
                <span>Monthly SIP</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const ls =
                    context.lumpSumAmount && context.lumpSumAmount > 0 ? context.lumpSumAmount : 500000;
                  onChange({
                    ...context,
                    investmentType: 'LumpSum',
                    lumpSumAmount: ls,
                    targetAmount: Math.max(context.targetAmount, ls),
                  });
                }}
                className={`min-h-12 py-2.5 px-3 rounded-xl border-2 text-sm sm:text-base font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  context.investmentType === 'LumpSum'
                    ? 'bg-white dark:bg-slate-900 text-teal-800 dark:text-teal-300 border-teal-600 shadow-xs'
                    : 'bg-white/70 dark:bg-slate-900/50 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-400'
                }`}
              >
                <Coins className="w-4 h-4 shrink-0" />
                <span>Direct Lump Sum</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const ls =
                    context.lumpSumAmount && context.lumpSumAmount > 0 ? context.lumpSumAmount : 200000;
                  onChange({
                    ...context,
                    investmentType: 'Both',
                    lumpSumAmount: ls,
                  });
                }}
                className={`min-h-12 py-2.5 px-3 rounded-xl border-2 text-sm sm:text-base font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  context.investmentType === 'Both'
                    ? 'bg-white dark:bg-slate-900 text-indigo-800 dark:text-indigo-300 border-indigo-600 shadow-xs'
                    : 'bg-white/70 dark:bg-slate-900/50 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-400'
                }`}
              >
                <ArrowRightLeft className="w-4 h-4 shrink-0" />
                <span>Both (Lump Sum + SIP)</span>
              </button>
            </div>

            {/* Lump Sum Only Input */}
            {context.investmentType === 'LumpSum' && (
              <div className="bg-teal-50/70 dark:bg-teal-950/30 border border-teal-300 dark:border-teal-800 p-4 rounded-2xl space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="lumpsum-input" className="text-sm sm:text-base font-bold text-teal-950 dark:text-teal-200">
                    One-time amount you have ready to invest
                  </label>
                  <span className="text-base font-extrabold text-teal-800 dark:text-teal-300">
                    {formatLakhsCrores(context.lumpSumAmount || 0)}
                  </span>
                </div>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600 dark:text-slate-300 font-bold text-lg">
                    ₹
                  </span>
                  <input
                    id="lumpsum-input"
                    type="number"
                    inputMode="numeric"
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
                    className="w-full min-h-12 pl-9 pr-4 py-3 rounded-xl bg-white dark:bg-slate-900 border border-teal-400 dark:border-teal-700 text-slate-900 dark:text-white font-bold text-lg"
                    placeholder="e.g. 10,00,000"
                    required
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { label: '+₹1 Lakh', val: 1 },
                    { label: '+₹5 Lakhs', val: 5 },
                    { label: '+₹10 Lakhs', val: 10 },
                    { label: '+₹25 Lakhs', val: 25 },
                  ].map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => handleLumpSumAdd(chip.val)}
                      className="min-h-10 text-sm font-medium px-3 py-1.5 rounded-xl bg-white hover:bg-teal-100 dark:bg-teal-900/60 dark:hover:bg-teal-800 border border-teal-300 dark:border-teal-700 text-teal-900 dark:text-teal-100 cursor-pointer"
                    >
                      {chip.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => onChange({ ...context, lumpSumAmount: 1000000, targetAmount: 1000000 })}
                    className="min-h-10 text-sm font-medium px-3 py-1.5 rounded-xl bg-white hover:bg-teal-100 dark:bg-teal-900/40 border border-teal-300 dark:border-teal-700 text-teal-800 dark:text-teal-200 ml-auto cursor-pointer"
                  >
                    Reset ₹10L
                  </button>
                </div>
              </div>
            )}

            {/* Both Mode Inputs */}
            {context.investmentType === 'Both' && (
              <div className="space-y-4 bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 p-4 rounded-2xl">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="both-lumpsum" className="text-sm sm:text-base font-bold text-indigo-950 dark:text-indigo-200">
                      1. Upfront one-time investment
                    </label>
                    <span className="text-base font-bold text-indigo-800 dark:text-indigo-300">
                      {formatLakhsCrores(context.lumpSumAmount || 0)}
                    </span>
                  </div>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600 font-bold text-lg">₹</span>
                    <input
                      id="both-lumpsum"
                      type="number"
                      inputMode="numeric"
                      min={10000}
                      step={10000}
                      value={context.lumpSumAmount || ''}
                      onChange={(e) =>
                        onChange({
                          ...context,
                          lumpSumAmount: Math.max(0, parseFloat(e.target.value) || 0),
                        })
                      }
                      className="w-full min-h-12 pl-9 pr-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-indigo-300 dark:border-indigo-700 text-slate-900 dark:text-white font-bold text-lg"
                      placeholder="e.g. 5,00,000"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { label: '+₹1 Lakh', val: 1 },
                      { label: '+₹2 Lakhs', val: 2 },
                      { label: '+₹5 Lakhs', val: 5 },
                    ].map((chip) => (
                      <button
                        key={chip.label}
                        type="button"
                        onClick={() => handleLumpSumAdd(chip.val)}
                        className="min-h-10 text-sm font-medium px-3 py-1 rounded-xl bg-white dark:bg-indigo-900/60 border border-indigo-200 dark:border-indigo-700 text-indigo-900 dark:text-indigo-100 cursor-pointer"
                      >
                        {chip.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 pt-3 border-t border-indigo-200 dark:border-indigo-800">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="both-target" className="text-sm sm:text-base font-bold text-indigo-950 dark:text-indigo-200">
                      {isNoGoal ? '2. Ongoing monthly savings you can add' : '2. Total final goal amount'}
                    </label>
                    <span className="text-base font-bold text-indigo-800 dark:text-indigo-300">
                      {formatLakhsCrores(isNoGoal ? context.monthlySurplusAmount || 0 : context.targetAmount)}
                    </span>
                  </div>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600 font-bold text-lg">₹</span>
                    <input
                      id="both-target"
                      type="number"
                      inputMode="numeric"
                      min={1000}
                      step={isNoGoal ? 1000 : 10000}
                      value={(isNoGoal ? context.monthlySurplusAmount : context.targetAmount) || ''}
                      onChange={(e) => {
                        const v = Math.max(0, parseFloat(e.target.value) || 0);
                        onChange(
                          isNoGoal
                            ? { ...context, monthlySurplusAmount: v }
                            : { ...context, targetAmount: v }
                        );
                      }}
                      className="w-full min-h-12 pl-9 pr-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-indigo-300 dark:border-indigo-700 text-slate-900 dark:text-white font-bold text-lg"
                      placeholder={isNoGoal ? 'e.g. 15,000' : 'e.g. 25,00,000'}
                      required
                    />
                  </div>
                </div>
              </div>
            )}

            {/* SIP Only Input (Target Goal OR Monthly Surplus in No-Goal Mode) */}
            {(!context.investmentType || context.investmentType === 'Sip') && (
              isNoGoal ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="monthly-surplus-input" className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <Target className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                      How much spare money can you invest each month?
                    </label>
                    <span className="text-lg font-extrabold text-teal-700 dark:text-teal-300">
                      ₹{Math.round(context.monthlySurplusAmount || 0).toLocaleString('en-IN')} /mo
                    </span>
                  </div>

                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600 dark:text-slate-300 font-bold text-lg">
                      ₹
                    </span>
                    <input
                      id="monthly-surplus-input"
                      type="number"
                      inputMode="numeric"
                      min={1000}
                      step={1000}
                      value={context.monthlySurplusAmount || ''}
                      onChange={(e) =>
                        onChange({
                          ...context,
                          monthlySurplusAmount: Math.max(0, parseFloat(e.target.value) || 0),
                        })
                      }
                      className="w-full min-h-12 pl-9 pr-4 py-3 rounded-xl bg-white dark:bg-slate-900 border border-teal-400 dark:border-teal-700 text-slate-900 dark:text-white font-bold text-lg"
                      placeholder="e.g. 15,000"
                      required
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {[
                      { label: '+₹5,000', val: 5000 },
                      { label: '+₹10,000', val: 10000 },
                      { label: '+₹25,000', val: 25000 },
                    ].map((chip) => (
                      <button
                        key={chip.label}
                        type="button"
                        onClick={() =>
                          onChange({
                            ...context,
                            monthlySurplusAmount: (context.monthlySurplusAmount || 0) + chip.val,
                          })
                        }
                        className="min-h-10 text-sm font-medium px-3 py-1.5 rounded-xl bg-white hover:bg-teal-50 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-200 cursor-pointer"
                      >
                        {chip.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => onChange({ ...context, monthlySurplusAmount: 15000 })}
                      className="min-h-10 text-sm font-medium px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 ml-auto cursor-pointer"
                    >
                      Reset ₹15K
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="target-amount-input" className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Target className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    How much money do you want to save?
                  </label>
                  <span className="text-lg font-extrabold text-emerald-700 dark:text-emerald-400">
                    {formatLakhsCrores(context.targetAmount)}
                  </span>
                </div>

                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600 dark:text-slate-300 font-bold text-lg">
                    ₹
                  </span>
                  <input
                    id="target-amount-input"
                    type="number"
                    inputMode="numeric"
                    min={10000}
                    step={10000}
                    value={context.targetAmount || ''}
                    onChange={(e) =>
                      onChange({
                        ...context,
                        targetAmount: Math.max(0, parseFloat(e.target.value) || 0),
                      })
                    }
                    className="w-full min-h-12 pl-9 pr-4 py-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-bold text-lg"
                    placeholder="e.g. 25,00,000"
                    required
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { label: '+₹5 Lakhs', val: 5 },
                    { label: '+₹10 Lakhs', val: 10 },
                    { label: '+₹25 Lakhs', val: 25 },
                    { label: '+₹50 Lakhs', val: 50 },
                  ].map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => handleAmountAdd(chip.val)}
                      className="min-h-10 text-sm font-medium px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-200 cursor-pointer"
                    >
                      {chip.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => onChange({ ...context, targetAmount: 2500000 })}
                    className="min-h-10 text-sm font-medium px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 ml-auto cursor-pointer"
                  >
                    Reset ₹25L
                  </button>
                </div>

                {context.horizonMonths >= 36 && context.targetAmount > 0 && (
                  <div className="p-3 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/70 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                    {context.adjustForInflation ? (
                      <>
                        <span className="text-emerald-950 dark:text-emerald-100">
                          ✓ <strong>Adjusted for rising costs (+{context.inflationRatePercent ?? 6}%/yr):</strong>{' '}
                          {formatLakhsCrores(context.targetAmount)} today ≈{' '}
                          <strong>
                            {formatLakhsCrores(
                              Math.round(
                                context.targetAmount *
                                  Math.pow(
                                    1 + (context.inflationRatePercent ?? 6) / 100,
                                    context.horizonMonths / 12
                                  )
                              )
                            )}
                          </strong>{' '}
                          in {monthsToYearsLabel(context.horizonMonths)}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setInflationOptedOut(true);
                            onChange({ ...context, adjustForInflation: false });
                          }}
                          className="text-xs font-bold text-emerald-700 dark:text-emerald-300 underline cursor-pointer"
                        >
                          Turn off
                        </button>
                      </>
                    ) : (
                      <>
                        <span className="text-slate-700 dark:text-slate-300">
                          Using today&apos;s value without inflation adjustment.
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setInflationOptedOut(false);
                            onChange({
                              ...context,
                              adjustForInflation: true,
                              inflationRatePercent:
                                context.inflationRatePercent ??
                                (context.goalType === 'ChildEducationMarriage' ? 9 : 6),
                            });
                          }}
                          className="text-xs font-bold text-teal-700 dark:text-teal-300 underline cursor-pointer"
                        >
                          Turn on inflation
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
              )
            )}
          </div>

          {/* 2B. Time Horizon */}
          <div className="space-y-3 p-4 sm:p-5 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/80">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Clock className="w-5 h-5 text-teal-600 dark:text-teal-400" />
                {isNoGoal ? 'Earliest you might need this money?' : 'In how many years do you need it?'}
              </label>

              <div className="inline-flex flex-wrap items-center bg-white dark:bg-slate-900 p-1 rounded-xl border border-slate-300 dark:border-slate-700 gap-1">
                <button
                  type="button"
                  onClick={handleSwitchToDuration}
                  className={`min-h-9 px-3 py-1 rounded-lg text-sm cursor-pointer ${
                    horizonMode === 'duration'
                      ? 'bg-emerald-700 text-white font-semibold'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  Years Slider
                </button>
                <button
                  type="button"
                  onClick={handleSwitchToDate}
                  className={`min-h-9 px-3 py-1 rounded-lg text-sm cursor-pointer ${
                    horizonMode === 'date'
                      ? 'bg-emerald-700 text-white font-semibold'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  Target Date
                </button>
                <button
                  type="button"
                  onClick={() => setHorizonMode('smart')}
                  className={`min-h-9 px-3 py-1 rounded-lg text-sm cursor-pointer flex items-center gap-1.5 ${
                    horizonMode === 'smart'
                      ? 'bg-teal-700 text-white font-semibold'
                      : 'text-teal-700 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <Wand2 className="w-4 h-4" />
                  <span>Help me decide</span>
                </button>
              </div>
            </div>

            {isNoGoal && horizonMode === 'duration' && (
              <div className="flex flex-wrap gap-2">
                {[
                  { label: 'Anytime / Under 1 Yr', months: 12 },
                  { label: '1 to 3 Years', months: 36 },
                  { label: '5+ Years (Freedom Fund)', months: 60 },
                ].map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => {
                      let nextMode: RiskMode = context.riskMode;
                      if (!hasEmergencyReserve || opt.months < 36) nextMode = 'Safe';
                      else if (opt.months < 60 && nextMode === 'Growth') nextMode = 'Balanced';
                      else if (opt.months >= 60 && hasEmergencyReserve) nextMode = 'Balanced';
                      onChange({
                        ...context,
                        horizonMonths: opt.months,
                        riskMode: nextMode,
                        targetDate: undefined,
                      });
                    }}
                    className={`min-h-10 px-3.5 py-1.5 rounded-xl border text-sm font-semibold cursor-pointer ${
                      context.horizonMonths === opt.months
                        ? 'bg-teal-700 text-white border-teal-700'
                        : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:border-teal-500'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}

            {horizonMode === 'smart' ? (
              <SmartHorizonPanel
                context={context}
                onSelectScenario={handleSelectScenario}
                onClose={() => setHorizonMode('duration')}
              />
            ) : horizonMode === 'duration' ? (
              <div className="space-y-3 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-lg font-bold text-slate-900 dark:text-white">
                    {monthsToYearsLabel(context.horizonMonths)}
                  </span>
                  <span className="text-sm text-slate-600 dark:text-slate-300">
                    {context.horizonMonths} monthly payments
                  </span>
                </div>
                <input
                  type="range"
                  aria-label="Investment timeline in months"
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
                  className="w-full accent-emerald-600 h-3 bg-slate-200 dark:bg-slate-700 rounded-lg cursor-pointer"
                />
                <div className="flex justify-between text-xs font-medium text-slate-600 dark:text-slate-300">
                  <span>3 mos</span>
                  <span>3 yrs (Balanced)</span>
                  <span>5 yrs (Growth)</span>
                  <span>15 yrs</span>
                  <span>30 yrs</span>
                </div>
              </div>
            ) : (
              <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2.5">
                <label htmlFor="target-month-input" className="text-sm font-medium text-slate-800 dark:text-slate-200 block">
                  Pick the target month &amp; year:
                </label>
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <input
                    id="target-month-input"
                    type="month"
                    min={`${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`}
                    value={context.targetDate ? context.targetDate.slice(0, 7) : ''}
                    onChange={(e) => handleDateChange(e.target.value)}
                    className="min-h-11 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white text-base"
                  />
                  <span className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                    = {monthsToYearsLabel(context.horizonMonths)}
                  </span>
                </div>
                {!context.targetDate && (
                  <p className="text-sm text-amber-700 dark:text-amber-300 m-0">
                    Please pick a future month and year.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* 2C. Plain-English Comfort / Safety Preference */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Layers className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                How comfortable are you with market ups &amp; downs?
              </label>
              <button
                type="button"
                onClick={() => {
                  const toggled = !customEquityMode;
                  setCustomEquityMode(toggled);
                  if (!toggled) {
                    onChange({ ...context, desiredEquityPercent: undefined });
                  } else {
                    const current =
                      context.riskMode === 'Safe' ? 0 : context.riskMode === 'Balanced' ? 40 : 65;
                    onChange({ ...context, desiredEquityPercent: current });
                  }
                }}
                className="text-sm font-semibold text-teal-700 dark:text-teal-300 hover:underline cursor-pointer"
              >
                {customEquityMode ? 'Use Simple Presets' : 'Set Exact Equity %'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => handleRiskModeChange('Safe')}
                className={`p-4 rounded-2xl border-2 text-left transition-all min-h-[104px] cursor-pointer ${
                  context.riskMode === 'Safe'
                    ? 'bg-emerald-50 dark:bg-emerald-950/70 border-emerald-600 text-slate-900 dark:text-white shadow-xs'
                    : 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-emerald-400'
                }`}
              >
                <div className="flex items-center justify-between gap-1 font-bold text-sm sm:text-base">
                  <span className="flex items-center gap-1.5">
                    <Shield className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    Keep It 100% Safe
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1.5 m-0">
                  Guaranteed govt schemes &amp; bank deposits (0% stock market).
                </p>
              </button>

              <button
                type="button"
                disabled={!isBalancedAllowed}
                onClick={() => {
                  if (isBalancedAllowed) handleRiskModeChange('Balanced');
                }}
                className={`p-4 rounded-2xl border-2 text-left transition-all min-h-[104px] ${
                  context.riskMode === 'Balanced'
                    ? 'bg-emerald-50 dark:bg-emerald-950/70 border-emerald-600 text-slate-900 dark:text-white cursor-pointer'
                    : isBalancedAllowed
                    ? 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-emerald-400 cursor-pointer'
                    : 'bg-slate-100 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 text-slate-400 cursor-not-allowed opacity-60'
                }`}
              >
                <div className="flex items-center justify-between gap-1 font-bold text-sm sm:text-base">
                  <span className="flex items-center gap-1.5">
                    <Scale className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                    Balanced Mix
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600">
                    {isBalancedAllowed ? '3+ Yrs' : 'Needs 3+ Yrs'}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1.5 m-0">
                  Mostly safe savings plus gentle hybrid &amp; index funds (30–50%).
                </p>
              </button>

              <button
                type="button"
                disabled={!isGrowthAllowed}
                onClick={() => {
                  if (isGrowthAllowed) handleRiskModeChange('Growth');
                }}
                className={`p-4 rounded-2xl border-2 text-left transition-all min-h-[104px] ${
                  context.riskMode === 'Growth' || context.riskMode === 'SafePlusGrowth'
                    ? 'bg-emerald-50 dark:bg-emerald-950/70 border-emerald-600 text-slate-900 dark:text-white cursor-pointer'
                    : isGrowthAllowed
                    ? 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-emerald-400 cursor-pointer'
                    : 'bg-slate-100 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 text-slate-400 cursor-not-allowed opacity-60'
                }`}
              >
                <div className="flex items-center justify-between gap-1 font-bold text-sm sm:text-base">
                  <span className="flex items-center gap-1.5">
                    <TrendingUp className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    Long-Term Growth
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600">
                    {isGrowthAllowed ? '5+ Yrs' : 'Needs 5+ Yrs'}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1.5 m-0">
                  Higher growth mutual funds (50–75%) for goals 5+ years away.
                </p>
              </button>
            </div>

            {customEquityMode && !isEmergency && (
              <div className="bg-slate-50 dark:bg-slate-800/70 p-4 rounded-2xl border border-teal-400/60 space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    Target Stock/Equity Share:
                  </span>
                  <span className="font-bold text-teal-700 dark:text-teal-300 text-base">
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
                  className="w-full accent-teal-600 h-2.5 bg-slate-300 dark:bg-slate-700 rounded-lg cursor-pointer"
                />
              </div>
            )}
          </div>

          {/* 2D. Optional Fine-Tune Drawer (Inflation, Tax, Existing Savings) */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <button
              type="button"
              onClick={() => setShowAdvanced(!showAdvanced)}
              aria-expanded={showAdvanced}
              className="w-full min-h-12 px-4 py-3 bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 flex flex-wrap items-center justify-between gap-2 text-left cursor-pointer"
            >
              <span className="flex items-center gap-2 text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
                <SlidersHorizontal className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <span>Fine-tune Inflation, Tax &amp; Existing Savings (Optional)</span>
              </span>
              <span className="flex items-center gap-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                <span>
                  {context.taxRegime} Tax · {context.userTaxSlabPercent}% Slab ·{' '}
                  {context.adjustForInflation ? `${context.inflationRatePercent ?? 6}% Inflation` : 'No Inflation'}
                </span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${showAdvanced ? 'rotate-180' : ''}`}
                />
              </span>
            </button>

            {showAdvanced && (
              <div className="p-4 sm:p-5 space-y-5 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700">
                {/* Inflation */}
                {!isNoGoal && (
                <div className="p-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 space-y-3">
                  <label className="flex items-center gap-3 cursor-pointer text-sm sm:text-base font-semibold text-slate-900 dark:text-amber-100">
                    <input
                      type="checkbox"
                      checked={!!context.adjustForInflation}
                      onChange={(e) => {
                        setInflationOptedOut(!e.target.checked);
                        onChange({
                          ...context,
                          adjustForInflation: e.target.checked,
                          inflationRatePercent: context.inflationRatePercent ?? 6,
                        });
                      }}
                      className="w-5 h-5 rounded accent-amber-600 cursor-pointer shrink-0"
                    />
                    <span>Adjust for rising prices (Inflation)</span>
                  </label>
                  {context.adjustForInflation && (
                    <div className="space-y-2.5 pt-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {[
                          { label: 'General (6%)', rate: 6 },
                          { label: 'Lifestyle (7%)', rate: 7 },
                          { label: 'Education (9%)', rate: 9 },
                          { label: 'Medical (10%)', rate: 10 },
                        ].map((preset) => (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() =>
                              onChange({ ...context, inflationRatePercent: preset.rate })
                            }
                            className={`min-h-9 text-xs sm:text-sm px-3 py-1 rounded-lg font-semibold border cursor-pointer ${
                              (context.inflationRatePercent ?? 6) === preset.rate
                                ? 'bg-amber-700 text-white border-amber-600'
                                : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-amber-100 border-amber-300 dark:border-amber-700'
                            }`}
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                      {context.targetAmount > 0 && context.horizonMonths > 0 && (
                        <div className="text-sm text-slate-800 dark:text-amber-100">
                          Today&apos;s <strong>{formatLakhsCrores(context.targetAmount)}</strong> will cost{' '}
                          <strong>
                            {formatLakhsCrores(
                              Math.round(
                                context.targetAmount *
                                  Math.pow(
                                    1 + (context.inflationRatePercent ?? 6) / 100,
                                    context.horizonMonths / 12
                                  )
                              )
                            )}
                          </strong>{' '}
                          in {monthsToYearsLabel(context.horizonMonths)}.
                        </div>
                      )}
                    </div>
                  )}
                </div>
                )}

                {/* Tax Regime & Slab */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 block">
                      Income Tax Regime:
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => onChange({ ...context, taxRegime: 'New' })}
                        className={`min-h-11 py-2 px-3 rounded-xl border text-sm font-semibold cursor-pointer ${
                          context.taxRegime === 'New'
                            ? 'bg-emerald-700 text-white border-emerald-700'
                            : 'bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        New Regime
                      </button>
                      <button
                        type="button"
                        onClick={() => onChange({ ...context, taxRegime: 'Old' })}
                        className={`min-h-11 py-2 px-3 rounded-xl border text-sm font-semibold cursor-pointer ${
                          context.taxRegime === 'Old'
                            ? 'bg-emerald-700 text-white border-emerald-700'
                            : 'bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        Old Regime (80C)
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="tax-slab-select" className="text-sm font-semibold text-slate-800 dark:text-slate-200 block">
                      Your Income Tax Bracket:
                    </label>
                    <select
                      id="tax-slab-select"
                      value={context.userTaxSlabPercent}
                      onChange={(e) =>
                        onChange({
                          ...context,
                          userTaxSlabPercent: parseFloat(e.target.value) || 0,
                        })
                      }
                      className="w-full min-h-11 py-2 px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white text-sm font-medium"
                    >
                      <option value={0}>0% (No tax)</option>
                      <option value={5}>5% Bracket</option>
                      <option value={10}>10% Bracket</option>
                      <option value={15}>15% Bracket</option>
                      <option value={20}>20% Bracket</option>
                      <option value={25}>25% Bracket</option>
                      <option value={30}>30% Bracket</option>
                    </select>
                  </div>
                </div>

                {/* Existing Savings & Eligibility */}
                <div className="space-y-3">
                  <div>
                    <label htmlFor="existing-savings-input" className="text-sm font-semibold text-slate-800 dark:text-slate-200 block mb-1.5">
                      Money you already set aside for this goal (optional):
                    </label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-600 font-bold">₹</span>
                      <input
                        id="existing-savings-input"
                        type="number"
                        inputMode="numeric"
                        min={0}
                        step={25000}
                        value={context.currentSavings || ''}
                        onChange={(e) =>
                          onChange({
                            ...context,
                            currentSavings: Math.max(0, parseFloat(e.target.value) || 0),
                          })
                        }
                        className="w-full min-h-11 pl-8 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white text-base"
                        placeholder="e.g. 5,00,000"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-5 pt-1">
                    <label className="flex items-center gap-2.5 text-sm text-slate-800 dark:text-slate-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={context.isSeniorCitizen}
                        onChange={(e) => onChange({ ...context, isSeniorCitizen: e.target.checked })}
                        className="h-5 w-5 rounded accent-emerald-600"
                      />
                      <span>Senior Citizen (Age 60+) — Unlocks SCSS (8.2%)</span>
                    </label>

                    <label className="flex items-center gap-2.5 text-sm text-slate-800 dark:text-slate-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={context.isSalaried}
                        onChange={(e) => onChange({ ...context, isSalaried: e.target.checked })}
                        className="h-5 w-5 rounded accent-emerald-600"
                      />
                      <span>Salaried Employee (EPF / VPF)</span>
                    </label>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Step 2 Navigation Footer */}
          <div className="pt-2 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-200 dark:border-slate-800">
            {wizardStep === 2 && onStepChange ? (
              <button
                type="button"
                onClick={() => onStepChange(isNoGoal ? 0 : 1)}
                className="min-h-12 px-5 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white font-semibold text-base flex items-center justify-center gap-2 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>{isNoGoal ? 'Back to Start' : 'Back to Goal'}</span>
              </button>
            ) : (
              <span />
            )}

            <button
              type="submit"
              disabled={isSubmitDisabled}
              className="min-h-12 px-6 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-base shadow-md flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {isLoading ? (
                <span>Preparing Your Plan...</span>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  <span>See My Simple Plan</span>
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </div>
        </section>
      )}
    </form>
  );
};
