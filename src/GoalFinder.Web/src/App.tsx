import React, { useState, useEffect } from 'react';
import type { GoalContext, GoalPreset, InstrumentRecommendation, RatesResponse, RecommendationResult } from './types';
import { fetchGoalPresets, fetchRates, getRecommendations } from './services/api';
import { Header } from './components/Header';
import { GoalInputForm } from './components/GoalInputForm';
import { ResultsView } from './components/ResultsView';
import { ScoreBreakdownModal } from './components/ScoreBreakdownModal';
import { RateConfigModal } from './components/RateConfigModal';
import { RatesFooter } from './components/RatesFooter';
import { AlertTriangle, Sparkles } from 'lucide-react';

const initialContext: GoalContext = {
  goalType: 'ChildEducationMarriage',
  targetAmount: 2500000,
  horizonMonths: 144, // 12 years
  riskMode: 'SafePlusGrowth',
  taxRegime: 'Old',
  userTaxSlabPercent: 20,
  currentSavings: 0,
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

  const loadRatesAndPresets = async () => {
    try {
      const [p, r] = await Promise.all([fetchGoalPresets(), fetchRates()]);
      setPresets(p);
      setRatesData(r);
    } catch (err: any) {
      console.error('Failed to load initial data', err);
    }
  };

  const handleCompute = async (currentCtx = context) => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await getRecommendations(currentCtx);
      setResult(res);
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

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <Header
        quarterTag={ratesData?.quarterTag || 'Jul–Sep 2026'}
        onOpenRates={() => setShowRatesModal(true)}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
        {/* Intro banner */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white m-0">
              Safe-First Portfolio & SIP Generator
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 m-0">
              Deterministic, tax-optimized allocation across Government Small Savings, Sovereign Bonds, Bank Deposits & Index Sleeves.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs text-emerald-400 bg-emerald-950/60 border border-emerald-800/80 px-3 py-1.5 rounded-xl shrink-0">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Jul–Sep 2026 Small-Savings Reset Engine</span>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-rose-950/50 border border-rose-800 text-rose-200 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* 2-Column Responsive Layout: Inputs on left, Results on right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Input Form (5 cols on lg) */}
          <div className="lg:col-span-5 sticky top-20">
            <GoalInputForm
              presets={presets}
              context={context}
              onChange={(updated) => {
                setContext(updated);
              }}
              onSubmit={() => handleCompute(context)}
              isLoading={isLoading}
            />
          </div>

          {/* Right Column: Results (7 cols on lg) */}
          <div className="lg:col-span-7">
            {result ? (
              <ResultsView
                result={result}
                onSelectInstrument={(rec) => setSelectedRec(rec)}
              />
            ) : (
              <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-12 text-center text-slate-400 space-y-2">
                <Sparkles className="w-8 h-8 text-slate-600 mx-auto" />
                <p className="text-sm font-semibold text-slate-300">No calculation yet</p>
                <p className="text-xs">Pick your goal on the left and click Generate to see your personalized safe portfolio.</p>
              </div>
            )}
          </div>
        </div>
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
