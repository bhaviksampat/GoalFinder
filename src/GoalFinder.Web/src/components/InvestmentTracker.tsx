import React, { useState, useEffect } from 'react';
import type { CreateInvestmentRequest, InvestmentDashboard, RateItemDto, UpdateInvestmentRequest, UserInvestment } from '../types';
import { createInvestment, deleteInvestment, fetchInvestmentDashboard, fetchInvestments, fetchRates, updateInvestment } from '../services/api';

import { InvestmentCharts } from './InvestmentCharts';
import { InvestmentFormModal } from './InvestmentFormModal';
import { formatINR, formatLakhsCrores } from '../utils/formatters';
import {
  Wallet,
  Plus,
  Search,
  Edit2,
  Trash2,
  AlertCircle,
  TrendingUp,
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
  const [goalFilter, setGoalFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('Active');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Modal & Edit State
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingInvestment, setEditingInvestment] = useState<UserInvestment | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const loadData = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const promises: [Promise<UserInvestment[]>, Promise<InvestmentDashboard>, Promise<any>?] = [
        fetchInvestments({
          user: userFilter,
          goal: goalFilter,
          status: statusFilter,
        }),
        fetchInvestmentDashboard(),
      ];

      if (liveRates.length === 0) {
        promises.push(fetchRates());
      }

      const [invList, dashData, ratesRes] = await Promise.all(promises);

      setInvestments(invList);
      setDashboard(dashData);
      if (ratesRes?.rates) {
        setLiveRates(ratesRes.rates);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load investment ledger.');
    } finally {
      setIsLoading(false);
    }
  };


  useEffect(() => {
    loadData();
  }, [userFilter, goalFilter, statusFilter]);

  const existingUsers = Array.from(new Set(dashboard?.byUser.map((u) => u.userName) || [])).filter(Boolean);

  const handleSaveInvestment = async (
    data: CreateInvestmentRequest | UpdateInvestmentRequest,
    id?: string
  ) => {
    if (id) {
      await updateInvestment(id, data as UpdateInvestmentRequest);
    } else {
      await createInvestment(data as CreateInvestmentRequest);
    }
    await loadData();
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteInvestment(id);
      setDeleteConfirmId(null);
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to delete investment.');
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

          <button
            onClick={() => {
              setEditingInvestment(null);
              setIsModalOpen(true);
            }}
            className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white text-xs font-bold shadow-lg shadow-emerald-950/30 transition-all cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Investment</span>
          </button>
        </div>

        {/* 2. Top Summary Stat Cards */}
        {dashboard && (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 pt-2">
            {/* Total Invested */}
            <div className="bg-slate-50 dark:bg-slate-850 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 block">
                Total Invested
              </span>
              <span className="text-base sm:text-lg font-black text-slate-900 dark:text-white mt-0.5 block">
                {formatLakhsCrores(dashboard.totalInvested)}
              </span>
              <span className="text-[10px] text-slate-500">
                {dashboard.totalActiveInvestments} active holdings
              </span>
            </div>

            {/* Estimated Current Value */}
            <div className="bg-slate-50 dark:bg-slate-850 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] uppercase font-bold text-emerald-600 dark:text-emerald-400 block">
                Estimated Current Value
              </span>
              <span className="text-base sm:text-lg font-black text-emerald-600 dark:text-emerald-400 mt-0.5 block">
                {formatLakhsCrores(dashboard.totalEstimatedValue)}
              </span>
              <span className="text-[10px] text-emerald-700/80 dark:text-emerald-400/80 font-medium flex items-center gap-1">
                <TrendingUp className="w-3 h-3" />
                Compounded growth
              </span>
            </div>

            {/* Monthly SIP Commitment */}
            <div className="bg-slate-50 dark:bg-slate-850 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 block">
                Monthly SIP Outflow
              </span>
              <span className="text-base sm:text-lg font-black text-slate-900 dark:text-white mt-0.5 block">
                {formatINR(dashboard.totalMonthlySip)}
              </span>
              <span className="text-[10px] text-slate-500">Ongoing contributions</span>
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
                className={`text-base sm:text-lg font-black mt-0.5 block ${
                  dashboard.maturingWithin1YearCount > 0
                    ? 'text-rose-700 dark:text-rose-300'
                    : 'text-slate-900 dark:text-white'
                }`}
              >
                {dashboard.maturingWithin1YearCount} holdings
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400">
                {dashboard.maturingWithin1YearCount > 0
                  ? 'Decide: reinvest or redeem'
                  : 'No immediate maturities'}
              </span>
            </div>

            {/* Unique Users */}
            <div className="bg-slate-50 dark:bg-slate-850 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 block">
                Family Members
              </span>
              <span className="text-base sm:text-lg font-black text-slate-900 dark:text-white mt-0.5 block">
                {dashboard.uniqueUsersCount} users
              </span>
              <span className="text-[10px] text-slate-500">
                {dashboard.byUser.map((u) => u.userName).join(', ') || 'None'}
              </span>
            </div>

            {/* Tracked Goals */}
            <div className="bg-slate-50 dark:bg-slate-850 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 block">
                Purposes Tagged
              </span>
              <span className="text-base sm:text-lg font-black text-slate-900 dark:text-white mt-0.5 block">
                {dashboard.byGoal.length} goals
              </span>
              <span className="text-[10px] text-slate-500">Clear purpose mapping</span>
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
      {dashboard && (
        <InvestmentCharts
          dashboard={dashboard}
          onFilterGoal={(goal) => setGoalFilter(goal)}
          onFilterUser={(u) => setUserFilter(u)}
        />
      )}

      {/* 4. Filter Bar & Search Controls */}
      <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 shadow-sm space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* User Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase mr-1">
              User:
            </span>
            {['All', ...existingUsers].map((u) => (
              <button
                key={u}
                onClick={() => setUserFilter(u)}
                className={`px-3 py-1 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  userFilter.toLowerCase() === u.toLowerCase()
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm'
                    : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {u}
              </button>
            ))}
          </div>

          {/* Goal & Status & Search Filters */}
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            {/* Goal Filter */}
            <select
              value={goalFilter}
              onChange={(e) => setGoalFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:outline-none cursor-pointer"
            >
              <option value="All">All Purposes / Goals</option>
              <option value="EmergencyFund">Emergency Fund</option>
              <option value="ChildEducationMarriage">Child Education / Marriage</option>
              <option value="Retirement">Retirement Corpus</option>
              <option value="HousePurchase">House Purchase</option>
              <option value="MediumGoal">Medium Goal (3–7 yrs)</option>
              <option value="ShortPurchase">Short Purchase (&lt; 3 yrs)</option>
              <option value="GeneralWealth">General Wealth</option>
            </select>

            {/* Status Filter */}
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

            {/* Search Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search notes, platform..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs focus:outline-none w-44 sm:w-56"
              />
            </div>
          </div>
        </div>
      </div>

      {/* 5. Investments Ledger Table */}
      <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-sm">
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white m-0">
              Holdings Ledger ({filteredInvestments.length})
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 m-0">
              Review invested amounts, estimated values, and explicit purpose redemption notes.
            </p>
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
            <button
              onClick={() => {
                setEditingInvestment(null);
                setIsModalOpen(true);
              }}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
            >
              + Add First Investment
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50/80 dark:bg-slate-850/80 border-b border-slate-200 dark:border-slate-800 text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider">
                  <th className="py-3 px-4">User & Platform</th>
                  <th className="py-3 px-4">Instrument & Category</th>
                  <th className="py-3 px-4">Principal & SIP</th>
                  <th className="py-3 px-4">Est. Current Value</th>
                  <th className="py-3 px-4">Purpose / Goal</th>
                  <th className="py-3 px-4">Maturity / When to Break</th>
                  <th className="py-3 px-4">Notes</th>
                  <th className="py-3 px-4">Status</th>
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
                      className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      {/* User & Platform */}
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {inv.userName}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {inv.platform}
                        </div>
                      </td>

                      {/* Instrument & Category */}
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-emerald-700 dark:text-emerald-400">
                          {inv.instrumentName}
                        </div>
                        <div className="text-[10px] text-slate-400 dark:text-slate-500">
                          {inv.categoryName}
                        </div>
                      </td>

                      {/* Principal & SIP */}
                      <td className="py-3.5 px-4">
                        <div className="font-black text-slate-900 dark:text-white">
                          {formatINR(inv.investedAmount)}
                        </div>
                        {inv.monthlySipAmount ? (
                          <div className="text-[10px] text-teal-600 dark:text-teal-400 font-medium">
                            +{formatINR(inv.monthlySipAmount)}/mo SIP
                          </div>
                        ) : (
                          <div className="text-[10px] text-slate-400">Lump sum</div>
                        )}
                      </td>

                      {/* Estimated Value */}
                      <td className="py-3.5 px-4">
                        <div className="font-extrabold text-slate-900 dark:text-white">
                          {formatINR(inv.estimatedCurrentValue)}
                        </div>
                        {inv.estimatedGainLoss > 0 && (
                          <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
                            +{formatINR(inv.estimatedGainLoss)} ({inv.estimatedRatePercent}% p.a.)
                          </div>
                        )}
                      </td>

                      {/* Purpose / Goal Tag */}
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-cyan-50 dark:bg-cyan-950 text-cyan-700 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800 inline-block">
                          {inv.goalName}
                        </span>
                      </td>

                      {/* Maturity / When to Break */}
                      <td className="py-3.5 px-4">
                        {inv.maturityDate ? (
                          <div>
                            <div className="font-semibold text-slate-800 dark:text-slate-200">
                              {new Date(inv.maturityDate).toLocaleDateString('en-IN', {
                                month: 'short',
                                year: 'numeric',
                              })}
                            </div>
                            <span
                              className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold border inline-block mt-0.5 ${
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
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">Open-ended</span>
                        )}
                      </td>

                      {/* Notes (till what time broken) */}
                      <td className="py-3.5 px-4 max-w-xs">
                        <p className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2 m-0">
                          {inv.notes || '—'}
                        </p>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4">
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                            inv.status === 'Active'
                              ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                              : inv.status === 'Matured'
                              ? 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                              : 'bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                          }`}
                        >
                          {inv.status}
                        </span>
                      </td>

                      {/* Actions */}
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

    </div>
  );
};
