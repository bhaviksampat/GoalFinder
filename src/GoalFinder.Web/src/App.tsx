import React, { useState, useEffect, useRef } from 'react';
import type {
  GoalContext,
  GoalPreset,
  InstrumentRecommendation,
  RatesResponse,
  RecommendationResult,
} from './types';
import {
  fetchFeatureFlags,
  fetchGoalPresets,
  fetchRates,
  getRecommendations,
} from './services/api';
import { Header } from './components/Header';
import { WelcomeScreen } from './components/WelcomeScreen';
import { GoalInputForm } from './components/GoalInputForm';
import { ResultsView } from './components/ResultsView';
import { ScoreBreakdownModal } from './components/ScoreBreakdownModal';
import { RateConfigModal } from './components/RateConfigModal';
import { RatesFooter } from './components/RatesFooter';
import { InvestmentTracker } from './components/InvestmentTracker';
import { formatLakhsCrores, formatINR, monthsToYearsLabel } from './utils/formatters';
import { generatePortfolioPdf } from './utils/pdfGenerator';
import { mergeServerRatesWithLocal } from './utils/rateStorage';
import { AlertTriangle, Sparkles, Download, RefreshCw, ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';

const initialContext: GoalContext = {
  goalType: 'ChildEducationMarriage',
  targetAmount: 2500000,
  adjustForInflation: true,
  inflationRatePercent: 9,
  horizonMonths: 144, // 12 years
  riskMode: 'SafePlusGrowth',
  taxRegime: 'Old',
  userTaxSlabPercent: 20,
  currentSavings: 0,
  investmentType: 'Sip',
  lumpSumAmount: 0,
  hasDaughterUnder10: true,
  isSeniorCitizen: false,
  isSalaried: true,
};

export const App: React.FC = () => {
  const [presets, setPresets] = useState<GoalPreset[]>([]);
  const [ratesData, setRatesData] = useState<RatesResponse | null>(null);
  const [context, setContext] = useState<GoalContext>(initialContext);
  const [result, setResult] = useState<RecommendationResult | null>(null);
  const [selectedRec, setSelectedRec] = useState<InstrumentRecommendation | null>(null);
  const [showRatesModal, setShowRatesModal] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'planner' | 'tracker'>('planner');
  const [isTrackerEnabled, setIsTrackerEnabled] = useState<boolean>(true);
  const [visiblePoolIds, setVisiblePoolIds] = useState<string[]>([]);
  const [wizardStep, setWizardStep] = useState<0 | 1 | 2 | 3>(0);
  const [hasInteracted, setHasInteracted] = useState<boolean>(false);
  const hasMountedRef = useRef<boolean>(false);

  const loadRatesAndPresets = async () => {
    try {
      const [p, r, f] = await Promise.all([
        fetchGoalPresets(),
        fetchRates(),
        fetchFeatureFlags(),
      ]);
      setPresets(p);
      setRatesData(mergeServerRatesWithLocal(r));
      setIsTrackerEnabled(f.enablePortfolioTracker);
    } catch (err: any) {
      console.error('Failed to load initial data', err);
    }
  };

  const isContextValidForCalc = (ctx: GoalContext): boolean => {
    if (ctx.hasNoSpecificGoal) {
      if (ctx.investmentType === 'LumpSum') {
        return !!ctx.lumpSumAmount && ctx.lumpSumAmount > 0;
      }
      if (ctx.investmentType === 'Both') {
        return (!!ctx.lumpSumAmount && ctx.lumpSumAmount > 0) || (!!ctx.monthlySurplusAmount && ctx.monthlySurplusAmount > 0);
      }
      return !!ctx.monthlySurplusAmount && ctx.monthlySurplusAmount > 0;
    }
    if (ctx.investmentType === 'LumpSum') {
      return !!ctx.lumpSumAmount && ctx.lumpSumAmount > 0;
    }
    return !!ctx.targetAmount && ctx.targetAmount > 0;
  };

  const handleCompute = async (currentCtx = context) => {
    if (!isContextValidForCalc(currentCtx)) return;
    try {
      setIsLoading(true);
      setError(null);
      const res = await getRecommendations(currentCtx);
      setResult(res);
      if (!currentCtx.selectedInstrumentIds || currentCtx.selectedInstrumentIds.length === 0) {
        setVisiblePoolIds(res.recommendations.map((r) => r.instrument.id));
      } else {
        setVisiblePoolIds((prev) => {
          const merged = new Set(prev);
          res.recommendations.forEach((r) => merged.add(r.instrument.id));
          return Array.from(merged);
        });
      }
    } catch (err: any) {
      setError(err.message || 'Failed to calculate recommendations');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadRatesAndPresets();
    handleCompute(initialContext);
  }, []);

  // Debounced live workbench sync when inputs change
  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    if (!isContextValidForCalc(context)) return;

    const delayMs = context.selectedInstrumentIds ? 120 : 350;
    const timer = setTimeout(() => {
      handleCompute(context);
    }, delayMs);

    return () => clearTimeout(timer);
  }, [context]);

  const handleToggleInstrument = (instrumentId: string) => {
    if (!result) return;
    const currentSelected = result.recommendations.map((r) => r.instrument.id);
    let nextSelected: string[];

    if (currentSelected.includes(instrumentId)) {
      if (currentSelected.length <= 1) {
        return; // Keep at least 1 instrument selected
      }
      nextSelected = currentSelected.filter((id) => id !== instrumentId);
    } else {
      nextSelected = [...currentSelected, instrumentId];
      setVisiblePoolIds((prev) =>
        prev.includes(instrumentId) ? prev : [...prev, instrumentId]
      );
    }

    setContext((prev) => ({
      ...prev,
      selectedInstrumentIds: nextSelected,
    }));
  };

  const handleResetSelection = () => {
    setContext((prev) => ({
      ...prev,
      selectedInstrumentIds: undefined,
    }));
  };

  const liveRatesCount =
    ratesData?.rates.filter((r) => r.origin === 'Live').length ?? 0;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200">
      <Header
        quarterTag={ratesData?.quarterTag || 'Jul–Sep 2026'}
        liveRatesCount={liveRatesCount}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onOpenRates={() => setShowRatesModal(true)}
        onShowWelcome={activeTab === 'planner' && wizardStep > 0 ? () => setWizardStep(0) : undefined}
        isTrackerEnabled={isTrackerEnabled}
      />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-5">
        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {activeTab === 'tracker' && isTrackerEnabled ? (
          <InvestmentTracker rates={ratesData?.rates || []} />
        ) : wizardStep === 0 ? (
          <WelcomeScreen
            onStartWithGoal={() => {
              const nextCtx: GoalContext = {
                ...context,
                hasNoSpecificGoal: false,
                selectedInstrumentIds: undefined,
              };
              setHasInteracted(true);
              setContext(nextCtx);
              handleCompute(nextCtx);
              setWizardStep(1);
            }}
            onStartWithSurplus={() => {
              const months = context.horizonMonths >= 12 ? context.horizonMonths : 36;
              const nextRisk = !context.hasEmergencyReserve
                ? 'Safe'
                : months >= 60
                ? 'Balanced'
                : months >= 36
                ? 'Balanced'
                : 'Safe';
              const nextCtx: GoalContext = {
                ...context,
                hasNoSpecificGoal: true,
                monthlySurplusAmount:
                  context.monthlySurplusAmount && context.monthlySurplusAmount > 0
                    ? context.monthlySurplusAmount
                    : 15000,
                horizonMonths: months,
                riskMode: nextRisk,
                desiredEquityPercent: undefined,
                selectedInstrumentIds: undefined,
              };
              setHasInteracted(true);
              setContext(nextCtx);
              handleCompute(nextCtx);
              setWizardStep(2);
            }}
            onStartSenior={() => {
              const nextCtx: GoalContext = {
                ...context,
                hasNoSpecificGoal: false,
                goalType: 'MediumGoal',
                investmentType: 'LumpSum',
                lumpSumAmount: 1500000,
                targetAmount: 1500000,
                adjustForInflation: false,
                horizonMonths: 60,
                riskMode: 'Safe',
                isSeniorCitizen: true,
                isSalaried: false,
                desiredEquityPercent: undefined,
                selectedInstrumentIds: undefined,
              };
              setHasInteracted(true);
              setContext(nextCtx);
              handleCompute(nextCtx);
              setWizardStep(2);
            }}
          />
        ) : (
          /* Option B: Welcome Entry + Mobile Slim Progress + Calm 3-Step Story */
          <div className="max-w-4xl mx-auto space-y-6">
            {/* Slim Mobile Step Progress (< 640px) */}
            <nav
              aria-label="Mobile planning progress"
              className="sm:hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 shadow-xs space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="px-2 py-0.5 rounded-lg bg-emerald-700 text-white text-xs font-extrabold shrink-0">
                    Step {wizardStep} of 3
                  </span>
                  <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {wizardStep === 1
                      ? 'Choose Goal'
                      : wizardStep === 2
                      ? 'Amount & Time'
                      : 'Your Simple Plan'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setWizardStep(0)}
                  className="text-xs font-semibold text-teal-700 dark:text-teal-300 hover:underline shrink-0 cursor-pointer"
                >
                  ← Start
                </button>
              </div>
              <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-600 rounded-full transition-all duration-300"
                  style={{ width: `${wizardStep === 1 ? 33 : wizardStep === 2 ? 66 : 100}%` }}
                />
              </div>
            </nav>

            {/* Desktop 3-Step Horizontal Stepper (>= 640px) */}
            <nav
              aria-label="Goal planning steps"
              className="hidden sm:grid sm:grid-cols-3 gap-2.5"
            >
              {[
                { step: 1 as const, label: '1. Choose Goal', sub: 'What you are saving for' },
                { step: 2 as const, label: '2. Amount & Time', sub: 'How much, when & safety' },
                { step: 3 as const, label: '3. Your Simple Plan', sub: 'Where your money goes' },
              ].map((item) => {
                const isCurrent = wizardStep === item.step;
                const isCompleted = wizardStep > item.step;
                return (
                  <button
                    key={item.step}
                    type="button"
                    aria-current={isCurrent ? 'step' : undefined}
                    onClick={() => setWizardStep(item.step)}
                    className={`min-h-14 text-left px-4 py-3 rounded-2xl border-2 transition-all flex items-center justify-between gap-2 cursor-pointer ${
                      isCurrent
                        ? 'bg-emerald-50 dark:bg-emerald-950/70 border-emerald-600 text-slate-900 dark:text-white shadow-xs'
                        : isCompleted
                        ? 'bg-white dark:bg-slate-900 border-emerald-300 dark:border-emerald-800 text-slate-800 dark:text-slate-200 hover:border-emerald-500'
                        : 'bg-white/80 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-400'
                    }`}
                  >
                    <div>
                      <div className="text-sm font-bold leading-snug">{item.label}</div>
                      <div className="text-xs text-slate-600 dark:text-slate-400">{item.sub}</div>
                    </div>
                    {isCompleted && (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    )}
                  </button>
                );
              })}
            </nav>

            {wizardStep < 3 ? (
              <div className="space-y-4">
                <GoalInputForm
                  presets={presets}
                  context={context}
                  onChange={(updated) => {
                    setHasInteracted(true);
                    setContext({ ...updated, selectedInstrumentIds: undefined });
                  }}
                  onSubmit={() => {
                    setHasInteracted(true);
                    handleCompute(context);
                  }}
                  isLoading={isLoading}
                  wizardStep={wizardStep}
                  onStepChange={setWizardStep}
                />

                {/* Calm Live Estimate Bar so users can jump straight to Step 3 anytime */}
                {hasInteracted && result && (
                  <div className="bg-slate-900 dark:bg-slate-900 border border-slate-700 text-white px-5 py-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
                    <div className="space-y-0.5">
                      <div className="text-xs uppercase tracking-wider text-emerald-300 font-bold">
                        Live Estimate Ready
                      </div>
                      <div className="text-sm sm:text-base text-slate-100">
                        {result.isSurplusFirstMode
                          ? result.investmentType === 'LumpSum'
                            ? `Invest ${formatINR(result.directLumpSumInvested ?? 0)} once → grows to ~${formatLakhsCrores(result.projectedMaturityCorpus ?? 0)}`
                            : `Invest ${formatINR(result.monthlySurplusInvested ?? result.requiredMonthlySip)} / mo → grows to ~${formatLakhsCrores(result.projectedMaturityCorpus ?? 0)}`
                          : result.investmentType === 'LumpSum'
                          ? `One-time ${formatINR(result.directLumpSumInvested ?? 0)} grows to ~${formatLakhsCrores(result.projectedMaturityCorpus ?? 0)}`
                          : `Save ${formatINR(result.requiredMonthlySip)} / month for ${formatLakhsCrores(result.targetAmount)}`}
                        {' · '}
                        <span className="text-slate-300">{monthsToYearsLabel(context.horizonMonths)}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setWizardStep(3)}
                      className="min-h-11 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      <span>View Full Plan</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {/* Step 3 Action Header */}
                <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 px-5 py-4 rounded-2xl flex flex-wrap items-center justify-between gap-3 shadow-xs">
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setWizardStep(2)}
                      className="min-h-10 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Edit Inputs</span>
                    </button>
                    <div className="text-sm">
                      <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        Live Portfolio Plan
                      </span>
                      <span className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                        {context.hasNoSpecificGoal
                          ? `Flexible Surplus Plan · ${monthsToYearsLabel(context.horizonMonths)}`
                          : `${formatLakhsCrores(context.targetAmount)} · ${monthsToYearsLabel(context.horizonMonths)}`}
                      </span>
                    </div>
                    {isLoading && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-teal-50 dark:bg-teal-950 text-teal-800 dark:text-teal-200 border border-teal-200 dark:border-teal-800 text-xs font-semibold">
                        <RefreshCw className="w-3 h-3 animate-spin" />
                        Updating...
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {result && (
                      <button
                        type="button"
                        onClick={() => generatePortfolioPdf(result)}
                        className="min-h-10 flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 text-sm font-semibold transition-colors cursor-pointer"
                        title="Download clean PDF report"
                      >
                        <Download className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        <span>Export PDF</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleCompute(context)}
                      disabled={isLoading}
                      className="min-h-10 flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                      <span>Recalculate</span>
                    </button>
                  </div>
                </div>

                {result ? (
                  <ResultsView
                    result={result}
                    onSelectInstrument={(rec) => setSelectedRec(rec)}
                    visiblePoolIds={visiblePoolIds}
                    onToggleInstrument={handleToggleInstrument}
                    onResetSelection={handleResetSelection}
                    isCustomSelection={!!(context.selectedInstrumentIds && context.selectedInstrumentIds.length > 0)}
                  />
                ) : (
                  <div className="bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center text-slate-600 dark:text-slate-300 space-y-3">
                    <Sparkles className="w-7 h-7 text-slate-400 mx-auto" />
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 m-0">
                      Complete Steps 1 &amp; 2 to view your personalized portfolio plan
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Score Breakdown Modal ("Why it ranked here") */}
      <ScoreBreakdownModal
        rec={selectedRec}
        onClose={() => setSelectedRec(null)}
      />

      {/* Rate Config & Live Market Sync Modal */}
      {showRatesModal && ratesData && (
        <RateConfigModal
          rates={ratesData.rates}
          quarterTag={ratesData.quarterTag}
          freshnessInfo={ratesData.freshnessInfo}
          onClose={() => setShowRatesModal(false)}
          onRatesUpdated={() => {
            loadRatesAndPresets();
            handleCompute(context);
          }}
        />
      )}

      <RatesFooter
        freshnessInfo={ratesData?.freshnessInfo || 'Rates last verified: Jul–Sep 2026 Quarter'}
        onOpenRates={() => setShowRatesModal(true)}
      />
    </div>
  );
};

export default App;
