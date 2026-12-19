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
import { GoalInputForm } from './components/GoalInputForm';
import { ResultsView } from './components/ResultsView';
import { ScoreBreakdownModal } from './components/ScoreBreakdownModal';
import { RateConfigModal } from './components/RateConfigModal';
import { RatesFooter } from './components/RatesFooter';
import { InvestmentTracker } from './components/InvestmentTracker';
import { formatLakhsCrores, monthsToYearsLabel } from './utils/formatters';
import { generatePortfolioPdf } from './utils/pdfGenerator';
import { AlertTriangle, Sparkles, Download, RefreshCw } from 'lucide-react';

const initialContext: GoalContext = {
  goalType: 'ChildEducationMarriage',
  targetAmount: 2500000,
  adjustForInflation: false,
  inflationRatePercent: 6,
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
  const hasMountedRef = useRef<boolean>(false);

  const loadRatesAndPresets = async () => {
    try {
      const [p, r, f] = await Promise.all([
        fetchGoalPresets(),
        fetchRates(),
        fetchFeatureFlags(),
      ]);
      setPresets(p);
      setRatesData(r);
      setIsTrackerEnabled(f.enablePortfolioTracker);
    } catch (err: any) {
      console.error('Failed to load initial data', err);
    }
  };

  const isContextValidForCalc = (ctx: GoalContext): boolean => {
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
        ) : (
          /* Option A: Split Workbench — Left Inputs (6 cols) + Right Live Portfolio Output (6 cols) */
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Left Column: Goal Configuration */}
            <div className="xl:col-span-6 space-y-4">
              <GoalInputForm
                presets={presets}
                context={context}
                onChange={(updated) =>
                  setContext({ ...updated, selectedInstrumentIds: undefined })
                }
                onSubmit={() => handleCompute(context)}
                isLoading={isLoading}
              />
            </div>

            {/* Right Column: Live Sticky Portfolio Results */}
            <div className="xl:col-span-6 xl:sticky xl:top-20 space-y-4">
              {/* Compact Live Output Action Header */}
              <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 px-4 py-3 rounded-2xl flex flex-wrap items-center justify-between gap-3 shadow-xs">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    Live Portfolio Plan
                  </span>
                  <span className="text-slate-300 dark:text-slate-700">|</span>
                  <span className="text-slate-600 dark:text-slate-400">
                    {formatLakhsCrores(context.targetAmount)} ·{' '}
                    {monthsToYearsLabel(context.horizonMonths)} · {context.riskMode}
                  </span>
                  {isLoading && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 text-[10px] font-semibold">
                      <RefreshCw className="w-2.5 h-2.5 animate-spin" />
                      Syncing...
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {result && (
                    <button
                      type="button"
                      onClick={() => generatePortfolioPdf(result)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                      title="Download clean PDF report"
                    >
                      <Download className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>Export PDF</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleCompute(context)}
                    disabled={isLoading}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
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
                  compact
                />
              ) : (
                <div className="bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center text-slate-500 dark:text-slate-400 space-y-3">
                  <Sparkles className="w-7 h-7 text-slate-400 mx-auto" />
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 m-0">
                    Configure your goal on the left to generate your allocation
                  </p>
                </div>
              )}
            </div>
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
