import React, { useState, useMemo } from 'react';
import type { RateItemDto, RateOrigin } from '../types';
import { syncLiveRates } from '../services/api';
import {
  clearLocalRateOverrides,
  loadLocalRateOverrides,
  mergeServerRatesWithLocal,
  saveLocalRateOverrides,
  type LocalRateOverrideEntry,
} from '../utils/rateStorage';
import {
  X,
  SlidersHorizontal,
  CheckCircle,
  AlertTriangle,
  RotateCcw,
  Save,
  Search,
  Tag,
  Info,
  Calendar,
  Undo2,
  Globe,
  RefreshCw,
} from 'lucide-react';

interface RateConfigModalProps {
  rates: RateItemDto[];
  quarterTag: string;
  freshnessInfo: string;
  onClose: () => void;
  onRatesUpdated: () => void;
}

interface EditableRateItem {
  instrumentId: string;
  name: string;
  category: string;
  ratePercent: number;
  compounding: string;
  source: string;
  quarterTag: string;
  lockInMonths: number;
  is80CEligible: boolean;
  riskTier: string;
  taxTreatment: string;
  origin: RateOrigin;
  lastSyncedAt?: string | null;
  originNote?: string | null;
  // Snapshot for dirty checking
  initialRatePercent: number;
  initialCompounding: string;
  initialSource: string;
}

const COMPOUNDING_OPTIONS = [
  { value: 'Annually', label: 'Annually' },
  { value: 'Quarterly', label: 'Quarterly' },
  { value: 'Monthly', label: 'Monthly' },
  { value: 'AtMaturity', label: 'At Maturity' },
  { value: 'None', label: 'None (Direct Growth)' },
];

const CATEGORY_TABS = [
  { id: 'ALL', label: 'All Instruments' },
  { id: 'PhysicalGold', label: 'Physical Gold' },
  { id: 'Stocks', label: 'Stocks' },
  { id: 'MutualFunds', label: 'Mutual Funds' },
  { id: 'GovernmentSavings', label: 'Govt / Sovereign' },
  { id: 'BankDeposits', label: 'Bank Deposits' },
  { id: 'DebtMutualFunds', label: 'Debt Funds' },
  { id: 'EQUITY_ALL', label: 'Equity Funds' },
  { id: 'HybridFunds', label: 'Hybrid' },
  { id: 'ALTERNATES', label: 'Gold & Others' },
];

export const RateConfigModal: React.FC<RateConfigModalProps> = ({
  rates,
  quarterTag: initialQuarterTag,
  freshnessInfo: initialFreshnessInfo,
  onClose,
  onRatesUpdated,
}) => {
  const [quarterTag, setQuarterTag] = useState<string>(initialQuarterTag);
  const [freshnessInfo, setFreshnessInfo] = useState<string>(initialFreshnessInfo);

  // Editable items initialized from incoming rates
  const [items, setItems] = useState<EditableRateItem[]>(() =>
    rates.map((r) => ({
      ...r,
      origin: r.origin || 'Default',
      initialRatePercent: r.ratePercent,
      initialCompounding: r.compounding,
      initialSource: r.source,
    }))
  );

  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [originFilter, setOriginFilter] = useState<'ALL' | RateOrigin>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isResetting, setIsResetting] = useState<boolean>(false);
  const [isSyncingLive, setIsSyncingLive] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const matchesCategoryTab = (itemCategory: string, tabId: string): boolean => {
    if (tabId === 'ALL') return true;
    if (tabId === 'EQUITY_ALL') {
      return itemCategory === 'EquityGrowth' || itemCategory === 'EquityMidSmallCap';
    }
    if (tabId === 'ALTERNATES') {
      return itemCategory === 'Gold' || itemCategory === 'Alternates';
    }
    return itemCategory === tabId;
  };

  const isRowEdited = (it: EditableRateItem): boolean =>
    it.ratePercent !== it.initialRatePercent ||
    it.compounding !== it.initialCompounding ||
    it.source !== it.initialSource;

  const getEffectiveOrigin = (it: EditableRateItem): RateOrigin => {
    return isRowEdited(it) ? 'Manual' : it.origin || 'Default';
  };

  const originCounts = useMemo(() => {
    let live = 0;
    let def = 0;
    let manual = 0;
    for (const it of items) {
      const effectiveOrigin = getEffectiveOrigin(it);
      if (effectiveOrigin === 'Live') live++;
      else if (effectiveOrigin === 'Manual') manual++;
      else def++;
    }
    return { live, def, manual };
  }, [items]);

  const categoryStats = useMemo(() => {
    const map: Record<string, { total: number; live: number; def: number; manual: number }> = {};
    for (const tab of CATEGORY_TABS) {
      const matching = items.filter((it) => matchesCategoryTab(it.category, tab.id));
      let live = 0;
      let def = 0;
      let manual = 0;
      for (const it of matching) {
        const eff = getEffectiveOrigin(it);
        if (eff === 'Live') live++;
        else if (eff === 'Manual') manual++;
        else def++;
      }
      map[tab.id] = { total: matching.length, live, def, manual };
    }
    return map;
  }, [items]);

  // Check if any edits have been made
  const dirtyItems = useMemo(() => {
    return items.filter(
      (it) =>
        it.ratePercent !== it.initialRatePercent ||
        it.compounding !== it.initialCompounding ||
        it.source !== it.initialSource
    );
  }, [items]);

  const hasHeaderChanges =
    quarterTag.trim() !== initialQuarterTag.trim() ||
    freshnessInfo.trim() !== initialFreshnessInfo.trim();

  const hasUnsavedChanges = dirtyItems.length > 0 || hasHeaderChanges;

  const showNotification = (type: 'success' | 'error', text: string) => {
    setStatusMessage({ type, text });
    setTimeout(() => setStatusMessage(null), 4000);
  };

  const handleRateChange = (id: string, val: string) => {
    const num = parseFloat(val);
    setItems((prev) =>
      prev.map((item) =>
        item.instrumentId === id
          ? { ...item, ratePercent: isNaN(num) ? 0 : Math.max(0, Math.min(50, num)) }
          : item
      )
    );
  };

  const handleCompoundingChange = (id: string, val: string) => {
    setItems((prev) =>
      prev.map((item) => (item.instrumentId === id ? { ...item, compounding: val } : item))
    );
  };

  const handleSourceChange = (id: string, val: string) => {
    setItems((prev) =>
      prev.map((item) => (item.instrumentId === id ? { ...item, source: val } : item))
    );
  };

  const handleResetRow = (id: string) => {
    setItems((prev) =>
      prev.map((item) =>
        item.instrumentId === id
          ? {
              ...item,
              ratePercent: item.initialRatePercent,
              compounding: item.initialCompounding,
              source: item.initialSource,
            }
          : item
      )
    );
  };

  const handleSaveAll = async () => {
    try {
      setIsSaving(true);
      const overrides: Record<string, LocalRateOverrideEntry> = {};
      for (const it of items) {
        if (isRowEdited(it) || it.origin === 'Manual') {
          overrides[it.instrumentId] = {
            ratePercent: it.ratePercent,
            compounding: it.compounding,
            source: it.source,
            originNote: 'Saved privately in your browser (localStorage)',
          };
        }
      }

      const trimmedQuarter = quarterTag.trim();
      const trimmedFreshness = freshnessInfo.trim();
      const existingLocal = loadLocalRateOverrides();

      saveLocalRateOverrides({
        quarterTag:
          trimmedQuarter !== initialQuarterTag.trim()
            ? trimmedQuarter
            : existingLocal?.quarterTag,
        freshnessInfo:
          trimmedFreshness !== initialFreshnessInfo.trim()
            ? trimmedFreshness
            : existingLocal?.freshnessInfo,
        overrides,
      });

      // Update snapshots & mark edited rows as Manual in modal UI
      setItems((prev) =>
        prev.map((it) => {
          const edited = isRowEdited(it);
          return {
            ...it,
            origin: edited ? 'Manual' : it.origin,
            lastSyncedAt: edited ? null : it.lastSyncedAt,
            originNote: edited
              ? 'Saved privately in your browser (localStorage)'
              : it.originNote,
            initialRatePercent: it.ratePercent,
            initialCompounding: it.compounding,
            initialSource: it.source,
          };
        })
      );

      showNotification(
        'success',
        'Saved privately in your browser! Only your plan uses these custom rates — other visitors are unaffected.'
      );
      onRatesUpdated();
    } catch (err: any) {
      showNotification('error', `Failed to save browser overrides: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSyncLiveRates = async () => {
    try {
      setIsSyncingLive(true);
      const synced = await syncLiveRates();
      const mergedWithLocal = mergeServerRatesWithLocal({
        quarterTag: synced.quarterTag,
        freshnessInfo: synced.freshnessInfo,
        rates: synced.rates,
      });

      setQuarterTag(mergedWithLocal.quarterTag);
      setFreshnessInfo(mergedWithLocal.freshnessInfo);
      setItems(
        mergedWithLocal.rates.map((r) => ({
          ...r,
          origin: r.origin || 'Default',
          initialRatePercent: r.ratePercent,
          initialCompounding: r.compounding,
          initialSource: r.source,
        }))
      );

      if (synced.liveCount > 0) {
        showNotification(
          'success',
          `Synced ${synced.liveCount} Live 5Y CAGR rates via AMFI · ${synced.defaultFallbackCount} Default fallback.`
        );
      } else {
        showNotification(
          'error',
          `Live market sources unreachable — all ${synced.defaultFallbackCount} instruments reverted to defaults.`
        );
      }
      onRatesUpdated();
    } catch (err: any) {
      showNotification('error', `Live sync failed (defaults retained): ${err.message}`);
    } finally {
      setIsSyncingLive(false);
    }
  };

  const handleResetToDefaults = async () => {
    if (
      !window.confirm(
        'Clear your private browser rate edits and restore official government & live benchmarks?'
      )
    ) {
      return;
    }

    try {
      setIsResetting(true);
      clearLocalRateOverrides();
      showNotification(
        'success',
        'Cleared your browser overrides and restored official/live benchmarks!'
      );
      onRatesUpdated();
      onClose();
    } catch (err: any) {
      showNotification('error', `Failed to clear browser overrides: ${err.message}`);
    } finally {
      setIsResetting(false);
    }
  };

  // Filter items according to search, origin bifurcation, and category tab
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      // Origin filter match
      if (originFilter !== 'ALL' && getEffectiveOrigin(item) !== originFilter) {
        return false;
      }

      // Category tab match
      if (!matchesCategoryTab(item.category, selectedCategory)) return false;

      // Search match
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.source.toLowerCase().includes(q) ||
        item.taxTreatment.toLowerCase().includes(q) ||
        (item.origin || '').toLowerCase().includes(q)
      );
    });
  }, [items, selectedCategory, originFilter, searchQuery]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 dark:bg-black/85 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl max-w-6xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-100 dark:bg-teal-500/20 text-teal-600 dark:text-teal-400 flex items-center justify-center border border-teal-200 dark:border-teal-500/30">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white m-0">
                  Rate Engine & Central Config
                </h2>
                {hasUnsavedChanges && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-500/40 font-semibold animate-pulse">
                    {dirtyItems.length} unsaved changes
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 m-0">
                Directly configure small-savings circular rates, debt/equity yields, compounding & citations.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 self-end sm:self-auto">
            <button
              onClick={handleSyncLiveRates}
              disabled={isSyncingLive || isResetting || isSaving}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-500/50 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
              title="Fetch 5-year CAGR live from official open AMFI JSON feed (mfapi.in); falls back cleanly to defaults if unavailable"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncingLive ? 'animate-spin' : ''}`} />
              {isSyncingLive ? 'Syncing AMFI...' : 'Sync Live (5Y CAGR)'}
            </button>
            <button
              onClick={handleResetToDefaults}
              disabled={isResetting || isSaving || isSyncingLive}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white hover:bg-slate-100 dark:bg-slate-700/60 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white text-xs font-medium transition-colors cursor-pointer"
              title="Reset all rates to built-in official circular defaults"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${isResetting ? 'animate-spin' : ''}`} />
              Reset Defaults
            </button>
            <button
              onClick={handleSaveAll}
              disabled={!hasUnsavedChanges || isSaving || isResetting}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold shadow transition-all ${
                hasUnsavedChanges
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer shadow-emerald-900/30'
                  : 'bg-slate-100 dark:bg-slate-700/50 text-slate-400 dark:text-slate-500 cursor-not-allowed'
              }`}
            >
              <Save className="w-3.5 h-3.5" />
              {isSaving ? 'Saving...' : 'Save All Changes'}
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              title="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Global Metadata Editor Banner */}
        <div className="bg-slate-50 dark:bg-slate-900/80 px-4 py-3 border-b border-slate-200 dark:border-slate-700 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
          <div className="flex flex-1 flex-col sm:flex-row sm:items-center gap-2.5">
            <div className="flex items-center gap-1.5 shrink-0 text-slate-500 dark:text-slate-400">
              <Calendar className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
              <span className="font-semibold text-slate-700 dark:text-slate-300">Quarter Tag:</span>
            </div>
            <input
              type="text"
              value={quarterTag}
              onChange={(e) => setQuarterTag(e.target.value)}
              className="px-2.5 py-1 rounded bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 focus:border-teal-500 text-slate-900 dark:text-white text-xs w-full sm:w-48 font-medium"
              placeholder="e.g. Q3-2026 (Jul–Sep)"
            />

            <div className="flex items-center gap-1.5 shrink-0 text-slate-500 dark:text-slate-400 ml-0 sm:ml-2">
              <Tag className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
              <span className="font-semibold text-slate-700 dark:text-slate-300">Freshness Note:</span>
            </div>
            <input
              type="text"
              value={freshnessInfo}
              onChange={(e) => setFreshnessInfo(e.target.value)}
              className="px-2.5 py-1 rounded bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 focus:border-teal-500 text-slate-900 dark:text-white text-xs flex-1 font-medium"
              placeholder="Notes on Ministry circular or benchmark reset..."
            />
          </div>

          {statusMessage && (
            <div
              className={`shrink-0 flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold ${
                statusMessage.type === 'success'
                  ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                  : 'bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300 border border-rose-300 dark:border-rose-800'
              }`}
            >
              {statusMessage.type === 'success' ? (
                <CheckCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <AlertTriangle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
              )}
              {statusMessage.text}
            </div>
          )}
        </div>

        {/* Origin Bifurcation & Filter Strip */}
        <div className="px-4 py-2 bg-white dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-700/80 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-semibold text-slate-500 dark:text-slate-400 mr-1 flex items-center gap-1">
              <Globe className="w-3.5 h-3.5 text-emerald-500" />
              Rate Origin:
            </span>
            <button
              type="button"
              onClick={() => setOriginFilter('ALL')}
              className={`px-2.5 py-0.5 rounded-full font-semibold border transition-colors cursor-pointer ${
                originFilter === 'ALL'
                  ? 'bg-slate-800 text-white border-slate-700 dark:bg-slate-200 dark:text-slate-900'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
            >
              All ({items.length})
            </button>
            <button
              type="button"
              onClick={() => setOriginFilter('Live')}
              className={`px-2.5 py-0.5 rounded-full font-semibold border flex items-center gap-1.5 transition-colors cursor-pointer ${
                originFilter === 'Live'
                  ? 'bg-emerald-600 text-white border-emerald-500'
                  : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800 hover:border-emerald-400'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
              Live Online ({originCounts.live})
            </button>
            <button
              type="button"
              onClick={() => setOriginFilter('Default')}
              className={`px-2.5 py-0.5 rounded-full font-semibold border flex items-center gap-1.5 transition-colors cursor-pointer ${
                originFilter === 'Default'
                  ? 'bg-slate-700 text-white border-slate-600'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-400'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-slate-400 inline-block" />
              Default / Fallback ({originCounts.def})
            </button>
            {originCounts.manual > 0 && (
              <button
                type="button"
                onClick={() => setOriginFilter('Manual')}
                className={`px-2.5 py-0.5 rounded-full font-semibold border flex items-center gap-1.5 transition-colors cursor-pointer ${
                  originFilter === 'Manual'
                    ? 'bg-amber-600 text-white border-amber-500'
                    : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 inline-block" />
                Manual Edit ({originCounts.manual})
              </button>
            )}
          </div>
          <span className="text-[10px] text-slate-400 dark:text-slate-500">
            Legal open AMFI 5Y CAGR feed · Non-market &amp; failed fetches stay at Defaults
          </span>
        </div>

        {/* Filter bar: Tabs + Search input */}
        <div className="px-4 py-2.5 bg-slate-100/70 dark:bg-slate-850 border-b border-slate-200 dark:border-slate-700/80 flex flex-col md:flex-row md:items-center justify-between gap-2.5">
          {/* Category Tabs with per-category Live vs Default indicator */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-thin">
            {CATEGORY_TABS.map((tab) => {
              const isActive = selectedCategory === tab.id;
              const stats = categoryStats[tab.id] || { total: 0, live: 0, def: 0, manual: 0 };
              const allLive = stats.total > 0 && stats.live === stats.total;
              const partialLive = stats.live > 0 && stats.live < stats.total;

              return (
                <button
                  key={tab.id}
                  onClick={() => setSelectedCategory(tab.id)}
                  title={`${tab.label}: ${stats.live} Live, ${stats.def} Default${stats.manual > 0 ? `, ${stats.manual} Manual` : ''}`}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-teal-100 dark:bg-teal-500/20 text-teal-800 dark:text-teal-300 border border-teal-300 dark:border-teal-500/50'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700/40'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      allLive
                        ? 'bg-emerald-500 animate-pulse'
                        : partialLive
                        ? 'bg-teal-400'
                        : 'bg-slate-400 dark:bg-slate-500'
                    }`}
                  />
                  <span>{tab.label}</span>
                  {stats.total > 0 && (
                    <span
                      className={`text-[9px] px-1.5 py-0.2 rounded-full font-bold border ${
                        allLive
                          ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
                          : partialLive
                          ? 'bg-teal-100 dark:bg-teal-950 text-teal-700 dark:text-teal-300 border-teal-300 dark:border-teal-700'
                          : 'bg-slate-200/70 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      {stats.live > 0 ? `${stats.live}/${stats.total} Live` : 'Default'}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Search box */}
          <div className="relative shrink-0 w-full md:w-64">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search instruments or source..."
              className="w-full pl-8 pr-3 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-teal-500 transition-colors"
            />
          </div>
        </div>

        {/* Rates Table */}
        <div className="overflow-x-auto flex-1 p-4 scrollbar-thin">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="sticky top-0 bg-slate-100 dark:bg-slate-800 shadow-xs z-10">
              <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 uppercase text-[10px] tracking-wider">
                <th className="py-2.5 px-3">Instrument</th>
                <th className="py-2.5 px-3">Data Origin</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3 w-28">Rate (% p.a.)</th>
                <th className="py-2.5 px-3 w-36">Compounding</th>
                <th className="py-2.5 px-3">Lock-in</th>
                <th className="py-2.5 px-3">Tax Treatment</th>
                <th className="py-2.5 px-3 min-w-[200px]">Official Source / Circular Note</th>
                <th className="py-2.5 px-3 text-right">Reset</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700/60">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-500">
                    No instruments found matching your search.
                  </td>
                </tr>
              ) : (
                filteredItems.map((r) => {
                  const isModified =
                    r.ratePercent !== r.initialRatePercent ||
                    r.compounding !== r.initialCompounding ||
                    r.source !== r.initialSource;
                  const effectiveOrigin = getEffectiveOrigin(r);

                  return (
                    <tr
                      key={r.instrumentId}
                      className={`hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors ${
                        isModified ? 'bg-amber-500/10 dark:bg-amber-500/5' : ''
                      }`}
                    >
                      {/* Name & Badges */}
                      <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span>{r.name}</span>
                          {r.is80CEligible && (
                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300 border border-purple-300 dark:border-purple-800 font-normal">
                              80C
                            </span>
                          )}
                          {isModified && (
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" title="Modified" />
                          )}
                        </div>
                      </td>

                      {/* Data Origin (Live vs Default vs Manual) */}
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span
                          title={r.originNote || (effectiveOrigin === 'Live' ? 'Fetched live from AMFI 5Y CAGR' : 'Using verified default')}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            effectiveOrigin === 'Live'
                              ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
                              : effectiveOrigin === 'Manual'
                              ? 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              effectiveOrigin === 'Live'
                                ? 'bg-emerald-500 animate-pulse'
                                : effectiveOrigin === 'Manual'
                                ? 'bg-amber-500'
                                : 'bg-slate-400'
                            }`}
                          />
                          {effectiveOrigin === 'Live'
                            ? 'LIVE · 5Y'
                            : effectiveOrigin === 'Manual'
                            ? 'MANUAL'
                            : 'DEFAULT'}
                        </span>
                      </td>

                      {/* Category */}
                      <td className="py-2.5 px-3 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {r.category.replace(/([A-Z])/g, ' $1').trim()}
                      </td>

                      {/* Editable Rate */}
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            step="0.05"
                            min="0"
                            max="50"
                            value={r.ratePercent}
                            onChange={(e) => handleRateChange(r.instrumentId, e.target.value)}
                            className={`w-20 px-2 py-1 rounded border text-xs font-bold transition-colors ${
                              r.ratePercent !== r.initialRatePercent
                                ? 'bg-amber-50 dark:bg-slate-900 border-amber-500 dark:border-amber-400 text-amber-700 dark:text-amber-300'
                                : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-emerald-600 dark:text-emerald-400 focus:border-teal-500'
                            }`}
                          />
                          <span className="text-slate-500 dark:text-slate-400 font-medium">%</span>
                        </div>
                      </td>

                      {/* Editable Compounding */}
                      <td className="py-2.5 px-3">
                        <select
                          value={r.compounding}
                          onChange={(e) => handleCompoundingChange(r.instrumentId, e.target.value)}
                          className={`w-full px-2 py-1 rounded border text-xs font-medium transition-colors ${
                            r.compounding !== r.initialCompounding
                              ? 'bg-amber-50 dark:bg-slate-900 border-amber-500 dark:border-amber-400 text-amber-700 dark:text-amber-300'
                              : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-300 focus:border-teal-500'
                          }`}
                        >
                          {COMPOUNDING_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </td>

                      {/* Lock-in (Read-only) */}
                      <td className="py-2.5 px-3 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {r.lockInMonths === 0 ? 'None' : `${r.lockInMonths} mo`}
                      </td>

                      {/* Tax Treatment (Read-only) */}
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            r.taxTreatment === 'EEE'
                              ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                              : r.taxTreatment === 'EquityCapitalGains'
                              ? 'bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 border border-blue-300 dark:border-blue-800'
                              : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {r.taxTreatment}
                        </span>
                      </td>

                      {/* Editable Source */}
                      <td className="py-2.5 px-3">
                        <input
                          type="text"
                          value={r.source}
                          onChange={(e) => handleSourceChange(r.instrumentId, e.target.value)}
                          placeholder="Source or circular reference..."
                          className={`w-full px-2 py-1 rounded border text-xs font-normal transition-colors ${
                            r.source !== r.initialSource
                              ? 'bg-amber-50 dark:bg-slate-900 border-amber-500 dark:border-amber-400 text-amber-700 dark:text-amber-300'
                              : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-300 focus:border-teal-500'
                          }`}
                        />
                      </td>

                      {/* Row Revert Button */}
                      <td className="py-2.5 px-3 text-right">
                        {isModified ? (
                          <button
                            onClick={() => handleResetRow(r.instrumentId)}
                            className="p-1 rounded text-amber-600 dark:text-amber-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                            title="Revert changes for this instrument"
                          >
                            <Undo2 className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <span className="text-slate-400 dark:text-slate-600 text-[10px]">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="p-3.5 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            <Info className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
            <span>
              Your custom rate edits stay privately in your browser (<code className="text-teal-700 dark:text-teal-300 font-mono">localStorage</code>) — nothing is saved on our server and other visitors are never affected.
            </span>
          </div>
          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
            <button
              onClick={onClose}
              className="px-4 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Close
            </button>
            <button
              onClick={handleSaveAll}
              disabled={!hasUnsavedChanges || isSaving}
              className={`flex items-center gap-1.5 px-5 py-1.5 rounded-lg text-xs font-semibold shadow transition-all ${
                hasUnsavedChanges
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer shadow-emerald-900/30'
                  : 'bg-slate-100 dark:bg-slate-700/50 text-slate-400 dark:text-slate-500 cursor-not-allowed'
              }`}
            >
              <Save className="w-3.5 h-3.5" />
              {isSaving ? 'Saving...' : 'Save Configuration'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
