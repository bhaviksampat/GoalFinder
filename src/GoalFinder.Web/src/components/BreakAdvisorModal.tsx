import React, { useState, useEffect } from 'react';
import type { BreakAdvisorResponse, BreakAdvisorTier } from '../types';
import { fetchBreakAdvisorPlan } from '../services/api';
import { getBreakAdvisorHoldingsPayload } from '../utils/investmentStorage';
import { formatINR, formatLakhsCrores } from '../utils/formatters';
import {
  X,
  Scissors,
  AlertTriangle,
  CheckCircle2,
  Lock,
  ShieldAlert,
  Loader2,
  User,
  IndianRupee,
} from 'lucide-react';

interface BreakAdvisorModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingUsers: string[];
}

function getTierBadgeConfig(tier: BreakAdvisorTier) {
  switch (tier) {
    case 'BreakFirst':
      return {
        label: 'Break First · Low Impact',
        badgeClass:
          'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700',
        cardBorder: 'border-emerald-300/80 dark:border-emerald-700/70',
      };
    case 'SecondaryOption':
      return {
        label: 'Secondary Option',
        badgeClass:
          'bg-cyan-100 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-300 border-cyan-300 dark:border-cyan-700',
        cardBorder: 'border-slate-200 dark:border-slate-700',
      };
    case 'BreakWithCaution':
      return {
        label: 'Break With Caution',
        badgeClass:
          'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700',
        cardBorder: 'border-amber-200 dark:border-amber-800/60',
      };
    case 'LockedOrProtected':
    default:
      return {
        label: 'Locked / Protected',
        badgeClass:
          'bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300 border-rose-300 dark:border-rose-800',
        cardBorder: 'border-rose-200 dark:border-rose-900/60 opacity-90',
      };
  }
}

export const BreakAdvisorModal: React.FC<BreakAdvisorModalProps> = ({
  isOpen,
  onClose,
  existingUsers,
}) => {
  const [amountNeeded, setAmountNeeded] = useState<number>(200000);
  const [selectedUser, setSelectedUser] = useState<string>('All');
  const [data, setData] = useState<BreakAdvisorResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || amountNeeded <= 0) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        setIsLoading(true);
        setError(null);
        const res = await fetchBreakAdvisorPlan({
          amountNeeded,
          userName: selectedUser === 'All' ? undefined : selectedUser,
          holdings: getBreakAdvisorHoldingsPayload(),
        });
        if (!cancelled) {
          setData(res);
        }
      } catch (err: any) {
        if (!cancelled) {
          setError(err.message || 'Failed to compute break-first recommendations');
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }, 200);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [isOpen, amountNeeded, selectedUser]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/75 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-700 flex items-center justify-center shrink-0">
              <Scissors className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white m-0">
                Which Investment Should I Break First?
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 m-0">
                Ranks active holdings by liquidity, lock-in constraints &amp; tax drag — analyzed in memory only without server storage.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Inputs Strip */}
        <div className="p-4 bg-slate-50/70 dark:bg-slate-850 border-b border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="space-y-1.5">
            <label className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <IndianRupee className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>How much cash do you need to raise?</span>
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1000}
                step={10000}
                value={amountNeeded || ''}
                onChange={(e) => setAmountNeeded(Math.max(1000, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-bold focus:outline-none focus:border-emerald-500"
                placeholder="e.g. 200000"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[50000, 100000, 200000, 500000, 1000000].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setAmountNeeded(amt)}
                  className={`px-2.5 py-0.5 rounded-lg text-[10px] font-semibold border cursor-pointer transition-colors ${
                    amountNeeded === amt
                      ? 'bg-emerald-600 text-white border-emerald-500'
                      : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                  }`}
                >
                  {formatLakhsCrores(amt)}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
              <span>Filter by Family Member (Optional)</span>
            </label>
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {['All', ...existingUsers].map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setSelectedUser(u)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                    selectedUser === u
                      ? 'bg-slate-900 text-white border-slate-800 dark:bg-white dark:text-slate-900'
                      : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-400'
                  }`}
                >
                  {u === 'All' ? 'All Members' : u}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {isLoading && !data ? (
            <div className="py-12 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-emerald-500" />
              <span>Analyzing lock-ins, maturities, tax impact &amp; protection notes...</span>
            </div>
          ) : error ? (
            <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : data ? (
            <>
              {/* Waterfall Summary Card */}
              <div
                className={`p-4 rounded-2xl border space-y-2 ${
                  data.shortfallAmount <= 0
                    ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800'
                    : 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold">
                    {data.shortfallAmount <= 0 ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                    )}
                    <span className="text-slate-900 dark:text-white">
                      Recommended Withdrawal Waterfall ({formatINR(data.amountNeeded)})
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-[11px]">
                    <span className="text-slate-600 dark:text-slate-300">
                      Safely Available:{' '}
                      <strong className="text-emerald-700 dark:text-emerald-300">
                        {formatINR(data.totalSafelyAvailable)}
                      </strong>
                    </span>
                    {data.shortfallAmount > 0 && (
                      <span className="text-rose-700 dark:text-rose-300 font-bold">
                        Shortfall: {formatINR(data.shortfallAmount)}
                      </span>
                    )}
                  </div>
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-300 m-0 leading-relaxed">
                  {data.suggestedPlanSummary}
                </p>
              </div>

              {/* Ranked Cards */}
              {data.rankedHoldings.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500">
                  No active or matured holdings found for the selected filter.
                </div>
              ) : (
                <div className="space-y-3">
                  {data.rankedHoldings.map((item) => {
                    const cfg = getTierBadgeConfig(item.tier);
                    const inv = item.investment;

                    return (
                      <div
                        key={inv.id}
                        className={`p-4 rounded-2xl border bg-white dark:bg-slate-800/60 space-y-2.5 ${cfg.cardBorder}`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div className="flex items-start gap-2.5">
                            <span className="w-7 h-7 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-xs font-black text-slate-700 dark:text-slate-200 shrink-0">
                              #{item.rank}
                            </span>
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-sm font-bold text-slate-900 dark:text-white">
                                  {inv.instrumentName}
                                </span>
                                <span
                                  className={`text-[10px] px-2 py-0.5 rounded-full font-bold border inline-flex items-center gap-1 ${cfg.badgeClass}`}
                                >
                                  {item.isStatutorilyLocked && <Lock className="w-2.5 h-2.5" />}
                                  {item.protectedByUserNote && !item.isStatutorilyLocked && (
                                    <ShieldAlert className="w-2.5 h-2.5" />
                                  )}
                                  {cfg.label}
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-2">
                                <span>
                                  <strong>{inv.userName}</strong> · {inv.platform}
                                </span>
                                <span>•</span>
                                <span>Goal: {inv.goalName}</span>
                                <span>•</span>
                                <span>Liquidity Score: {item.breakScore}/100</span>
                              </div>
                            </div>
                          </div>

                          <div className="text-left sm:text-right shrink-0">
                            <div className="text-xs text-slate-500 dark:text-slate-400">
                              Est. Value:{' '}
                              <strong className="text-slate-900 dark:text-white">
                                {formatINR(inv.estimatedCurrentValue)}
                              </strong>
                            </div>
                            {item.suggestedWithdrawalAmount > 0 ? (
                              <div className="mt-0.5 inline-block px-2 py-0.5 rounded-lg bg-emerald-600 text-white text-[11px] font-bold">
                                Suggested Break: {formatINR(item.suggestedWithdrawalAmount)}
                              </div>
                            ) : (
                              <div className="text-[10px] text-slate-400 mt-0.5">
                                {item.isStatutorilyLocked || item.protectedByUserNote
                                  ? 'Preserve / Protected'
                                  : 'Not needed for target amount'}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Tax / Penalty Impact */}
                        <div className="text-[11px] px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-300">
                          <strong>Tax &amp; Penalty Impact:</strong> {item.penaltyAndTaxImpact}
                        </div>

                        {/* Reasons & Notes */}
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 text-[11px]">
                          <ul className="m-0 pl-4 space-y-0.5 text-slate-600 dark:text-slate-400">
                            {item.reasons.map((r, idx) => (
                              <li key={idx}>{r}</li>
                            ))}
                          </ul>
                          {inv.notes && (
                            <div
                              className={`px-2.5 py-1 rounded-lg border text-[10px] max-w-xs shrink-0 ${
                                item.protectedByUserNote
                                  ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200 font-semibold'
                                  : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              Note: {inv.notes}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
};
