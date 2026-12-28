import React, { useState, useEffect, useRef } from 'react';
import type { CreateInvestmentRequest, InvestmentDashboard, RateItemDto, UpdateInvestmentRequest, UserInvestment } from '../types';
import { fetchRates } from '../services/api';
import {
  createLocalInvestment,
  deleteLocalInvestment,
  exportInvestmentsJson,
  importInvestmentsJson,
  loadSampleDemoInvestments,
  queryLocalInvestmentsAndDashboard,
  updateLocalInvestment,
} from '../utils/investmentStorage';
import { mergeServerRatesWithLocal } from '../utils/rateStorage';

import { InvestmentCharts } from './InvestmentCharts';
import { InvestmentFormModal } from './InvestmentFormModal';
import { BreakAdvisorModal } from './BreakAdvisorModal';
import { formatINR, formatLakhsCrores } from '../utils/formatters';
import {
  Wallet,
  Plus,
  Search,
  Edit2,
  Trash2,
  AlertCircle,
  TrendingUp,
  Scissors,
  BarChart2,
  Lock,
  Download,
  Upload,
} from 'lucide-react';

interface InvestmentTrackerProps {
  rates?: RateItemDto[];
}

export const InvestmentTracker: React.FC<InvestmentTrackerProps> = ({ rates = [] }) => {
  const [investments, setInvestments] = useState<UserInvestment[]>([]);
  const [dashboard, setDashboard] = useState<InvestmentDashboard | null>(null);
  const [liveRates, setLiveRates] = useState<RateItemDto[]>(rates);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [userFilter, setUserFilter] = useState<string>('All');
  const [isBreakAdvisorOpen, setIsBreakAdvisorOpen] = useState<boolean>(false);
  const [showCharts, setShowCharts] = useState<boolean>(true);
  const [goalFilter, setGoalFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('Active');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Modal & Edit State
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingInvestment, setEditingInvestment] = useState<UserInvestment | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const loadData = async () => {
    try {
      setIsLoading(true);
      setError(null);

      let activeRates = liveRates;
      if (activeRates.length === 0) {
        try {
          const ratesRes = await fetchRates();
          activeRates = mergeServerRatesWithLocal(ratesRes).rates;
          setLiveRates(activeRates);
        } catch {
          // Offline or API unavailable: fallback metadata inside investmentStorage handles rates cleanly
        }
      }

      const { investments: invList, dashboard: dashData } = queryLocalInvestmentsAndDashboard(activeRates, {
        user: userFilter,
        goal: goalFilter,
        status: statusFilter,
      });
      setInvestments(invList);
      setDashboard(dashData);
    } catch (err: any) {
      setError(err.message || 'Failed to load browser investment ledger.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [userFilter, goalFilter, statusFilter, rates]);

  const existingUsers = Array.from(new Set(dashboard?.byUser.map((u) => u.userName) || [])).filter(Boolean);

  const handleSaveInvestment = async (
    data: CreateInvestmentRequest | UpdateInvestmentRequest,
    id?: string
  ) => {
    if (id) {
      updateLocalInvestment(id, data as UpdateInvestmentRequest);
    } else {
      createLocalInvestment(data as CreateInvestmentRequest);
    }
    await loadData();
  };

  const handleDelete = async (id: string) => {
    try {
      deleteLocalInvestment(id);
      setDeleteConfirmId(null);
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to delete investment.');
    }
  };

  const handleExportJson = () => {
    const json = exportInvestmentsJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `goalfinder-ledger-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      importInvestmentsJson(text);
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to import backup JSON.');
    } finally {
      e.target.value = '';
    }
  };

  // Filter investments by search query locally
  const filteredInvestments = investments.filter((inv) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();
    return (
      inv.userName.toLowerCase().includes(q) ||
      inv.instrumentName.toLowerCase().includes(q) ||
      inv.instrumentType.toLowerCase().includes(q) ||
      inv.categoryName.toLowerCase().includes(q) ||
      inv.platform.toLowerCase().includes(q) ||
      inv.goalName.toLowerCase().includes(q) ||
      (inv.notes && inv.notes.toLowerCase().includes(q))
    );
  });


  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Browser-Only Privacy & Backup Strip */}
      <div className="bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/70 rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 text-xs sm:text-sm text-emerald-950 dark:text-emerald-100">
          <Lock className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
          <span>
            <strong>Private Browser Ledger (localStorage):</strong> Your FDs, SSY &amp; Mutual Funds stay strictly on this device — never saved on any server. Back up anytime as JSON.
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <input
            ref={importInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 text-xs font-bold hover:bg-emerald-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>
          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 text-xs font-bold hover:bg-emerald-50 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import Backup</span>
          </button>
        </div>
      </div>

      {/* 1. Header Bar with Summary and "+ Add Investment" Button */}
      <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                <Wallet className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white m-0">
                  Existing Investment & Purpose Ledger
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 m-0 mt-0.5">
                  Track multiple family members' investments, their intended goals, and redemption horizons.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowCharts((prev) => !prev)}
              className={`flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                showCharts
                  ? 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400'
              }`}
              title="Toggle portfolio visual analytics & timeline"
            >
              <BarChart2 className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
              <span>{showCharts ? 'Hide Charts' : 'Show Charts'}</span>
            </button>
            <button
              onClick={() => setIsBreakAdvisorOpen(true)}
              className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/60 dark:hover:bg-amber-900/60 border border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300 text-xs font-bold shadow-xs transition-all cursor-pointer"
              title="Find which investment to redeem first when you need cash"
            >
              <Scissors className="w-3.5 h-3.5" />
              <span>Which to Break First?</span>
            </button>
            <button
              onClick={() => {
                setEditingInvestment(null);
                setIsModalOpen(true);
              }}
              className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white text-xs font-bold shadow-md shadow-emerald-950/20 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Investment</span>
            </button>
          </div>
        </div>

        {/* 2. Streamlined 4-Card Summary Grid */}
        {dashboard && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
            {/* Total Invested + SIP */}
            <div className="bg-slate-50 dark:bg-slate-850 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 block">
                Total Invested
              </span>
              <span className="text-lg font-black text-slate-900 dark:text-white mt-0.5 block">
                {formatLakhsCrores(dashboard.totalInvested)}
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {dashboard.totalActiveInvestments} active · {formatINR(dashboard.totalMonthlySip)}/mo SIP
              </span>
            </div>

            {/* Estimated Current Value */}
            <div className="bg-slate-50 dark:bg-slate-850 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] uppercase font-bold text-emerald-600 dark:text-emerald-400 block">
                Est. Current Value
              </span>
              <span className="text-lg font-black text-emerald-600 dark:text-emerald-400 mt-0.5 block">
                {formatLakhsCrores(dashboard.totalEstimatedValue)}
              </span>
              <span className="text-[11px] text-emerald-700/80 dark:text-emerald-400/80 font-medium flex items-center gap-1">
                <TrendingUp className="w-3 h-3" />
                {dashboard.totalEstimatedValue >= dashboard.totalInvested
                  ? `+${formatLakhsCrores(dashboard.totalEstimatedValue - dashboard.totalInvested)} unrealized gain`
                  : 'Current valuation'}
              </span>
            </div>

            {/* Maturing < 1 Year Alert */}
            <div
              className={`p-3.5 rounded-2xl border ${
                dashboard.maturingWithin1YearCount > 0
                  ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/80'
                  : 'bg-slate-50 dark:bg-slate-850 border-slate-200 dark:border-slate-800'
              }`}
            >
              <span
                className={`text-[10px] uppercase font-bold block ${
                  dashboard.maturingWithin1YearCount > 0
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                Maturing &lt; 1 Year
              </span>
              <span
                className={`text-lg font-black mt-0.5 block ${
                  dashboard.maturingWithin1YearCount > 0
                    ? 'text-rose-700 dark:text-rose-300'
                    : 'text-slate-900 dark:text-white'
                }`}
              >
                {dashboard.maturingWithin1YearCount} holdings
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {dashboard.maturingWithin1YearCount > 0
                  ? 'Review: reinvest or redeem'
                  : 'No immediate maturities'}
              </span>
            </div>

            {/* Family Members & Goals */}
            <div className="bg-slate-50 dark:bg-slate-850 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 block">
                Family &amp; Purposes
              </span>
              <span className="text-lg font-black text-slate-900 dark:text-white mt-0.5 block">
                {dashboard.uniqueUsersCount} members · {dashboard.byGoal.length} goals
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate block">
                {dashboard.byUser.map((u) => u.userName).join(', ') || 'None'}
              </span>
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* 3. Interactive Decision Charts (Goal Allocation & Asset Distribution & Maturity Timeline) */}
      {dashboard && showCharts && (
        <InvestmentCharts
          dashboard={dashboard}
          onFilterGoal={(goal) => setGoalFilter(goal)}
          onFilterUser={(u) => setUserFilter(u)}
        />
      )}

      {/* 4. Holdings Ledger Card with Integrated Filter Toolbar & 6-Column Scannable Table */}
      <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-sm">
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white m-0">
                Holdings Ledger ({filteredInvestments.length})
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 m-0">
                Owner, instrument, current valuation, intended purpose &amp; hold rules in one view.
              </p>
            </div>

            {/* Integrated Goal & Status & Search Filters */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <select
                value={goalFilter}
                onChange={(e) => setGoalFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:outline-none cursor-pointer"
              >
                <option value="All">All Purposes</option>
                <option value="EmergencyFund">Emergency Fund</option>
                <option value="ChildEducationMarriage">Child Education / Marriage</option>
                <option value="Retirement">Retirement Corpus</option>
                <option value="HousePurchase">House Purchase</option>
                <option value="MediumGoal">Medium Goal (3–7 yrs)</option>
                <option value="ShortPurchase">Short Purchase (&lt; 3 yrs)</option>
                <option value="GeneralWealth">General Wealth</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:outline-none cursor-pointer"
              >
                <option value="Active">Active Only</option>
                <option value="All">All Statuses</option>
                <option value="Matured">Matured</option>
                <option value="Broken">Broken</option>
                <option value="Paused">Paused</option>
              </select>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search notes, platform..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 pr-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs focus:outline-none w-44 sm:w-52"
                />
              </div>
            </div>
          </div>

          {/* User Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase mr-1">
              Member:
            </span>
            {['All', ...existingUsers].map((u) => (
              <button
                key={u}
                onClick={() => setUserFilter(u)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  userFilter.toLowerCase() === u.toLowerCase()
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs'
                    : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {u}
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-xs text-slate-500 dark:text-slate-400">
            Loading investment records...
          </div>
        ) : filteredInvestments.length === 0 ? (
          <div className="text-center py-12 space-y-3">
            <Wallet className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              No matching investments found
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
              {searchQuery || userFilter !== 'All' || goalFilter !== 'All'
                ? 'Try adjusting your filters or search keywords.'
                : 'Start tracking your existing investments so you never forget why they were made or when to break them.'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                onClick={() => {
                  setEditingInvestment(null);
                  setIsModalOpen(true);
                }}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
              >
                + Add First Investment
              </button>
              {!(searchQuery || userFilter !== 'All' || goalFilter !== 'All') && (
                <button
                  type="button"
                  onClick={() => {
                    loadSampleDemoInvestments();
                    loadData();
                  }}
                  className="px-4 py-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-teal-50 border border-teal-300 dark:border-teal-700 text-teal-800 dark:text-teal-200 text-xs font-semibold cursor-pointer"
                >
                  Load Sample Demo
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50/80 dark:bg-slate-850/80 border-b border-slate-200 dark:border-slate-800 text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider">
                  <th className="py-3 px-4">Owner &amp; Platform</th>
                  <th className="py-3 px-4">Instrument</th>
                  <th className="py-3 px-4">Invested → Est. Value</th>
                  <th className="py-3 px-4">Purpose &amp; Hold Rule</th>
                  <th className="py-3 px-4">Maturity &amp; Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {filteredInvestments.map((inv) => {
                  const isUrgent = inv.maturityUrgency === 'UrgentUnder1Year';
                  const isMedium = inv.maturityUrgency === 'MediumTerm';
                  const isMatured = inv.maturityUrgency === 'Matured';

                  return (
                    <tr
                      key={inv.id}
                      className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors align-top"
                    >
                      {/* 1. User & Platform */}
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {inv.userName}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {inv.platform}
                        </div>
                      </td>

                      {/* 2. Instrument & Category */}
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-emerald-700 dark:text-emerald-400">
                          {inv.instrumentName}
                        </div>
                        <div className="text-[10px] text-slate-400 dark:text-slate-500 flex items-center gap-1.5 flex-wrap mt-0.5">
                          <span>{inv.categoryName}</span>
                          {inv.quantityInGrams && inv.currentPricePerGram && (
                            <span className="px-1.5 py-0.2 rounded bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 font-semibold border border-amber-200 dark:border-amber-800">
                              {inv.quantityInGrams}g @ {formatINR(inv.currentPricePerGram)}/g
                            </span>
                          )}
                        </div>
                      </td>

                      {/* 3. Invested -> Estimated Value */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-baseline gap-1.5 flex-wrap">
                          <span className="font-bold text-slate-700 dark:text-slate-300">
                            {formatINR(inv.investedAmount)}
                          </span>
                          <span className="text-slate-400">→</span>
                          <span className="font-black text-slate-900 dark:text-white">
                            {formatINR(inv.estimatedCurrentValue)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 flex-wrap mt-0.5 text-[10px]">
                          {inv.monthlySipAmount ? (
                            <span className="text-teal-600 dark:text-teal-400 font-medium">
                              +{formatINR(inv.monthlySipAmount)}/mo SIP
                            </span>
                          ) : inv.instrumentType === 'PhysicalGold' && inv.quantityInGrams ? (
                            <span className="text-amber-600 dark:text-amber-400 font-medium">
                              {inv.quantityInGrams}g Gold
                            </span>
                          ) : null}
                          {inv.instrumentType === 'PhysicalGold' && inv.quantityInGrams && inv.currentPricePerGram ? (
                            <span className="font-semibold text-amber-600 dark:text-amber-400">
                              {inv.estimatedGainLoss > 0
                                ? `+${formatINR(inv.estimatedGainLoss)} gain`
                                : inv.estimatedGainLoss < 0
                                ? `${formatINR(inv.estimatedGainLoss)} diff`
                                : `${inv.quantityInGrams}g × ${formatINR(inv.currentPricePerGram)}/g`}
                            </span>
                          ) : (
                            inv.estimatedGainLoss > 0 && (
                              <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                                +{formatINR(inv.estimatedGainLoss)} ({inv.estimatedRatePercent}%)
                              </span>
                            )
                          )}
                        </div>
                      </td>

                      {/* 4. Purpose / Goal Tag + Hold Rule Notes */}
                      <td className="py-3.5 px-4 max-w-sm">
                        <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-cyan-50 dark:bg-cyan-950 text-cyan-700 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800 inline-block">
                          {inv.goalName}
                        </span>
                        {inv.notes && (
                          <p className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2 m-0 mt-1">
                            {inv.notes}
                          </p>
                        )}
                      </td>

                      {/* 5. Maturity / When to Break + Status */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {inv.maturityDate ? (
                            <span className="font-semibold text-slate-800 dark:text-slate-200">
                              {new Date(inv.maturityDate).toLocaleDateString('en-IN', {
                                month: 'short',
                                year: 'numeric',
                              })}
                            </span>
                          ) : (
                            <span className="text-[11px] text-slate-400 italic">Open-ended</span>
                          )}
                          <span
                            className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold border ${
                              inv.status === 'Active'
                                ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                                : inv.status === 'Matured'
                                ? 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                                : 'bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                            }`}
                          >
                            {inv.status}
                          </span>
                        </div>
                        {inv.maturityDate && (
                          <span
                            className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold border inline-block mt-1 ${
                              isMatured
                                ? 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-300'
                                : isUrgent
                                ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border-rose-300 dark:border-rose-800'
                                : isMedium
                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border-amber-300 dark:border-amber-800'
                                : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800'
                            }`}
                          >
                            {isMatured
                              ? 'Matured'
                              : isUrgent
                              ? `${inv.daysUntilMaturity} days left`
                              : `in ${(inv.daysUntilMaturity! / 365).toFixed(1)} yrs`}
                          </span>
                        )}
                      </td>

                      {/* 6. Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => {
                              setEditingInvestment(inv);
                              setIsModalOpen(true);
                            }}
                            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
                            title="Edit Investment"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setDeleteConfirmId(inv.id)}
                            className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/60 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-sm w-full p-5 shadow-2xl space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white m-0">
              Delete Investment Record?
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 m-0">
              Are you sure you want to remove this investment from your ledger? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(deleteConfirmId)}
                className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-bold text-white shadow-md cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Insert / Edit Modal */}
      <InvestmentFormModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingInvestment(null);
        }}
        onSave={handleSaveInvestment}
        existingInvestment={editingInvestment}
        existingUsers={existingUsers}
        rates={liveRates}
      />

      {/* Break-First Liquidity Advisor Modal */}
      <BreakAdvisorModal
        isOpen={isBreakAdvisorOpen}
        onClose={() => setIsBreakAdvisorOpen(false)}
        existingUsers={existingUsers}
      />

    </div>
  );
};
