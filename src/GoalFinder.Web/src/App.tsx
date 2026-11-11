import React, { useState, useEffect } from 'react';
import type { GoalContext, GoalPreset, InstrumentRecommendation, RatesResponse, RecommendationResult } from './types';
import { fetchFeatureFlags, fetchGoalPresets, fetchRates, getRecommendations } from './services/api';
import { Header } from './components/Header';
import { GoalInputForm } from './components/GoalInputForm';
import { ResultsView } from './components/ResultsView';
import { ScoreBreakdownModal } from './components/ScoreBreakdownModal';
import { RateConfigModal } from './components/RateConfigModal';
import { RatesFooter } from './components/RatesFooter';
import { AlertTriangle, Sparkles, LayoutDashboard, BarChart3, ArrowLeft, ArrowRight, CheckCircle2, SlidersHorizontal, Download, Wallet } from 'lucide-react';
import { StatCardShowcase } from './components/StatCardShowcase';
import { InvestmentTracker } from './components/InvestmentTracker';
import { formatLakhsCrores, monthsToYearsLabel } from './utils/formatters';
import { generatePortfolioPdf } from './utils/pdfGenerator';


const initialContext: GoalContext = {
  goalType: 'ChildEducationMarriage',
  targetAmount: 2500000,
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
  const [activeTab, setActiveTab] = useState<'planner' | 'statcards' | 'tracker'>('planner');
  const [currentStep, setCurrentStep] = useState<1 | 2>(1);
  const [isTrackerEnabled, setIsTrackerEnabled] = useState<boolean>(true);

  const loadRatesAndPresets = async () => {
    try {
      const [p, r, f] = await Promise.all([fetchGoalPresets(), fetchRates(), fetchFeatureFlags()]);
      setPresets(p);
      setRatesData(r);
      setIsTrackerEnabled(f.enablePortfolioTracker);
    } catch (err: any) {
      console.error('Failed to load initial data', err);
    }
  };


  const handleCompute = async (currentCtx = context, autoAdvance = true) => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await getRecommendations(currentCtx);
      setResult(res);
      if (autoAdvance) {
        setCurrentStep(2);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to calculate recommendations');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadRatesAndPresets();
    handleCompute(initialContext, false);
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200">
      <Header
        quarterTag={ratesData?.quarterTag || 'Jul–Sep 2026'}
        onOpenRates={() => setShowRatesModal(true)}
        onNavigateTracker={() => setActiveTab('tracker')}
        isTrackerEnabled={isTrackerEnabled}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
        {/* Intro banner with Tab Switcher */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white m-0">
              {activeTab === 'tracker'
                ? "Multi-User Investment Ledger & Purpose Tracker"
                : "Safe-First Portfolio & SIP Generator"}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 m-0">
              {activeTab === 'tracker'
                ? "Track multiple family members' existing investments, their intended goals, and exact maturity horizons."
                : "Deterministic, tax-optimized allocation across Government Small Savings, Sovereign Bonds, Bank Deposits & Index Sleeves."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center p-1 bg-slate-200/70 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl">
              <button
                onClick={() => setActiveTab('planner')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  activeTab === 'planner'
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-950'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                <span>Goal Planner</span>
              </button>

              {isTrackerEnabled && (
                <button
                  onClick={() => setActiveTab('tracker')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    activeTab === 'tracker'
                      ? 'bg-emerald-600 text-white shadow-md shadow-emerald-950'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  <Wallet className="w-3.5 h-3.5" />
                  <span>Portfolio Tracker</span>
                </button>
              )}

              <button
                onClick={() => setActiveTab('statcards')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  activeTab === 'statcards'
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-950'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Stat Cards Demo</span>
              </button>
            </div>

            <div className="hidden sm:flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/80 px-3 py-1.5 rounded-xl shrink-0">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Jul–Sep 2026 Engine</span>
            </div>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Tab 1: Tracker View */}
        {activeTab === 'tracker' && isTrackerEnabled ? (
          <InvestmentTracker rates={ratesData?.rates || []} />
        ) : activeTab === 'statcards' ? (
          <StatCardShowcase result={result} />
        ) : (
          /* Tab 2: Planner 2-Step Layout: Step 1 (Insert Data) & Step 2 (Showcase Result) */
          <div className="space-y-6">

            {/* 2-Step Stepper Progress Bar */}
            <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-sm dark:shadow-lg transition-colors">
              <div className="flex items-center justify-between max-w-xl mx-auto relative">
                {/* Connecting track */}
                <div className="absolute top-1/2 left-10 right-10 -translate-y-1/2 h-0.5 bg-slate-200 dark:bg-slate-800 -z-0">
                  <div
                    className={`h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500 ${
                      currentStep === 2 ? 'w-full' : 'w-0'
                    }`}
                  />
                </div>

                {/* Step 1 Button */}
                <button
                  onClick={() => setCurrentStep(1)}
                  className={`relative z-10 flex items-center gap-3 px-3 py-2 rounded-xl transition-all cursor-pointer text-left ${
                    currentStep === 1
                      ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white ring-2 ring-emerald-500/60 shadow-md'
                      : 'bg-white dark:bg-slate-900/90 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm shadow-md transition-colors ${
                      currentStep === 1
                        ? 'bg-emerald-500 text-slate-950 font-black'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-emerald-400 border border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    1
                  </div>
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Step 1</div>
                    <div className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white">Insert Goal Data</div>
                  </div>
                </button>

                {/* Step 2 Button */}
                <button
                  onClick={() => {
                    if (result) setCurrentStep(2);
                  }}
                  disabled={!result && isLoading}
                  className={`relative z-10 flex items-center gap-3 px-3 py-2 rounded-xl transition-all text-left ${
                    !result && !isLoading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
                  } ${
                    currentStep === 2
                      ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white ring-2 ring-emerald-500/60 shadow-md'
                      : 'bg-white dark:bg-slate-900/90 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm shadow-md transition-colors ${
                      currentStep === 2
                        ? 'bg-emerald-500 text-slate-950 font-black'
                        : result
                        ? 'bg-slate-100 dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-800/50'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 border border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    {result && currentStep === 1 ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      '2'
                    )}
                  </div>
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <span>Step 2</span>
                      {result && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-800/60 font-medium">
                          Ready
                        </span>
                      )}
                    </div>
                    <div className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white">Showcase Results</div>
                  </div>
                </button>
              </div>
            </div>

            {/* STEP 1: INSERT DATA */}
            {currentStep === 1 && (
              <div className="space-y-6 animate-fadeIn">
                <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm dark:shadow-lg transition-colors">
                  <span className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 font-medium">
                    <SlidersHorizontal className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>Step 1: Configure your financial goal, horizon, tax regime & risk appetite below</span>
                  </span>
                  {result && (
                    <button
                      onClick={() => setCurrentStep(2)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-emerald-700 dark:text-emerald-400 border border-slate-300 dark:border-slate-700 text-xs font-semibold transition-all cursor-pointer shadow-sm self-start sm:self-auto shrink-0"
                    >
                      <span>Showcase Results</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <GoalInputForm
                  presets={presets}
                  context={context}
                  onChange={(updated) => {
                    setContext(updated);
                  }}
                  onSubmit={() => handleCompute(context, true)}
                  isLoading={isLoading}
                />
              </div>
            )}

            {/* STEP 2: SHOWCASE RESULT */}
            {currentStep === 2 && (
              <div className="space-y-6 animate-fadeIn">
                {/* Step 2 Action & Summary Bar */}
                <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm dark:shadow-lg transition-colors">
                  <div className="flex flex-wrap items-center gap-2.5 text-xs">
                    <button
                      onClick={() => setCurrentStep(1)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 font-semibold transition-all cursor-pointer shadow-sm group"
                    >
                      <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
                      <span>Edit Goal Data</span>
                    </button>

                    <span className="text-slate-300 dark:text-slate-600 hidden sm:inline">|</span>

                    {/* Summary Badges */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-300">
                        Target: <strong className="text-slate-900 dark:text-white">{formatLakhsCrores(context.targetAmount)}</strong>
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-300">
                        Horizon: <strong className="text-slate-900 dark:text-white">{monthsToYearsLabel(context.horizonMonths)}</strong>
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-300">
                        Risk: <strong className="text-slate-900 dark:text-white">{context.riskMode}</strong>
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-start sm:self-auto">
                    {result && (
                      <button
                        onClick={() => generatePortfolioPdf(result)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 text-xs font-semibold transition-all cursor-pointer shadow-sm"
                        title="Download clean PDF report"
                      >
                        <Download className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        <span>Export PDF</span>
                      </button>
                    )}
                    <button
                      onClick={() => handleCompute(context, true)}
                      disabled={isLoading}
                      className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white text-xs font-semibold shadow-md shadow-emerald-950 transition-all cursor-pointer disabled:opacity-50"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{isLoading ? 'Recalculating...' : 'Recalculate'}</span>
                    </button>
                  </div>
                </div>

                {/* Results View */}
                {result ? (
                  <ResultsView
                    result={result}
                    onSelectInstrument={(rec) => setSelectedRec(rec)}
                  />
                ) : (
                  <div className="bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center text-slate-600 dark:text-slate-400 space-y-4 shadow-sm dark:shadow-none">
                    <Sparkles className="w-8 h-8 text-slate-400 dark:text-slate-600 mx-auto" />
                    <div>
                      <p className="text-base font-semibold text-slate-900 dark:text-slate-200">No calculation yet</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Please return to Step 1 and submit your goal parameters to generate your portfolio.</p>
                    </div>
                    <button
                      onClick={() => setCurrentStep(1)}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                    >
                      Go to Step 1: Insert Data
                    </button>
                  </div>
                )}

                {/* Bottom Back Helper */}
                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-between items-center text-xs text-slate-500 dark:text-slate-400">
                  <button
                    onClick={() => setCurrentStep(1)}
                    className="flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back to Step 1 (Adjust parameters)</span>
                  </button>
                  <span className="text-[11px] text-slate-400 dark:text-slate-500">Step 2 of 2: Recommended Portfolio</span>
                </div>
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

      {/* Rate Config & Simulation Modal */}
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
