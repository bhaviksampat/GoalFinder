import React, { useState, useMemo, useRef, useEffect } from 'react';
import type { RateItemDto, RateOrigin } from '../types';
import { Search, ChevronDown, Check, X, Sparkles } from 'lucide-react';


interface InstrumentOption {
  id: string;
  name: string;
  category: string;
  categoryLabel: string;
  ratePercent: number;
  lockInMonths: number;
  origin?: RateOrigin;
}

interface SearchableInstrumentPickerProps {
  selectedId: string;
  onSelect: (instrument: InstrumentOption) => void;
  rates?: RateItemDto[];
}

const FALLBACK_INSTRUMENTS: InstrumentOption[] = [
  // Stocks / Direct Listed Equity
  {
    id: 'Stocks',
    name: 'Stocks (Direct Equity / Listed Shares)',
    category: 'Stocks',
    categoryLabel: 'Stocks',
    ratePercent: 13.0,
    lockInMonths: 0,
  },

  // Mutual Funds (General Portfolio Tracker)
  {
    id: 'GeneralMutualFund',
    name: 'Mutual Funds (General / 7–8% XIRR)',
    category: 'MutualFunds',
    categoryLabel: 'Mutual Funds',
    ratePercent: 7.5,
    lockInMonths: 0,
  },

  // Physical Gold (Jewellery, Coins & Bars)
  {
    id: 'PhysicalGold',
    name: 'Physical Gold (Jewellery, Coins & Bars)',
    category: 'PhysicalGold',
    categoryLabel: 'Physical Gold',
    ratePercent: 9.0,
    lockInMonths: 0,
  },

  // Hybrid Funds (including Arbitrage Fund)
  {
    id: 'ArbitrageFund',
    name: 'Arbitrage Mutual Fund',
    category: 'HybridFunds',
    categoryLabel: 'Hybrid Mutual Fund',
    ratePercent: 7.1,
    lockInMonths: 0,
  },
  {
    id: 'BalancedAdvantageFund',
    name: 'Balanced Advantage Fund (BAF)',
    category: 'HybridFunds',
    categoryLabel: 'Hybrid Mutual Fund',
    ratePercent: 10.2,
    lockInMonths: 0,
  },
  {
    id: 'AggressiveHybridFund',
    name: 'Aggressive Hybrid Mutual Fund',
    category: 'HybridFunds',
    categoryLabel: 'Hybrid Mutual Fund',
    ratePercent: 11.2,
    lockInMonths: 0,
  },
  {
    id: 'MultiAssetAllocationFund',
    name: 'Multi-Asset Allocation Fund',
    category: 'HybridFunds',
    categoryLabel: 'Hybrid Mutual Fund',
    ratePercent: 10.5,
    lockInMonths: 0,
  },

  // Government & Small Savings
  {
    id: 'PPF',
    name: 'Public Provident Fund (PPF)',
    category: 'GovernmentSavings',
    categoryLabel: 'Government / Small Savings',
    ratePercent: 7.1,
    lockInMonths: 180,
  },
  {
    id: 'SukanyaSamriddhi',
    name: 'Sukanya Samriddhi Yojana (SSY)',
    category: 'GovernmentSavings',
    categoryLabel: 'Government / Small Savings',
    ratePercent: 8.2,
    lockInMonths: 252,
  },
  {
    id: 'EPF_VPF',
    name: 'EPF / VPF (Voluntary Provident Fund)',
    category: 'GovernmentSavings',
    categoryLabel: 'Government / Small Savings',
    ratePercent: 8.25,
    lockInMonths: 180,
  },
  {
    id: 'SCSS',
    name: 'Senior Citizen Savings Scheme (SCSS)',
    category: 'GovernmentSavings',
    categoryLabel: 'Government / Small Savings',
    ratePercent: 8.2,
    lockInMonths: 60,
  },
  {
    id: 'NSC_5Yr',
    name: 'National Savings Certificate (NSC)',
    category: 'GovernmentSavings',
    categoryLabel: 'Government / Small Savings',
    ratePercent: 7.7,
    lockInMonths: 60,
  },
  {
    id: 'PostOfficeTD_5Yr',
    name: 'Post Office Time Deposit (5-Yr)',
    category: 'GovernmentSavings',
    categoryLabel: 'Government / Small Savings',
    ratePercent: 7.5,
    lockInMonths: 60,
  },
  {
    id: 'PostOfficeMIS',
    name: 'Post Office Monthly Income Scheme (POMIS)',
    category: 'GovernmentSavings',
    categoryLabel: 'Government / Small Savings',
    ratePercent: 7.4,
    lockInMonths: 60,
  },
  {
    id: 'KVP',
    name: 'Kisan Vikas Patra (KVP)',
    category: 'GovernmentSavings',
    categoryLabel: 'Government / Small Savings',
    ratePercent: 7.5,
    lockInMonths: 115,
  },
  {
    id: 'GSecs_RetailDirect',
    name: 'Government Securities (RBI Retail Direct)',
    category: 'GovernmentSavings',
    categoryLabel: 'Government / Small Savings',
    ratePercent: 7.15,
    lockInMonths: 120,
  },

  // Bank Deposits
  {
    id: 'BankFD',
    name: 'Bank Fixed Deposit',
    category: 'BankDeposits',
    categoryLabel: 'Bank Deposit',
    ratePercent: 7.0,
    lockInMonths: 12,
  },
  {
    id: 'TaxSaverFD_5Yr',
    name: '5-Year Tax Saver Bank FD',
    category: 'BankDeposits',
    categoryLabel: 'Bank Deposit',
    ratePercent: 6.8,
    lockInMonths: 60,
  },
  {
    id: 'RecurringDeposit',
    name: 'Recurring Deposit (RD)',
    category: 'BankDeposits',
    categoryLabel: 'Bank Deposit',
    ratePercent: 6.8,
    lockInMonths: 12,
  },
  {
    id: 'SavingsAccount',
    name: 'High-Yield Savings Account',
    category: 'BankDeposits',
    categoryLabel: 'Bank Deposit',
    ratePercent: 3.5,
    lockInMonths: 0,
  },

  // Debt Mutual Funds
  {
    id: 'DebtMutualFund_Short',
    name: 'Short Duration Debt Mutual Fund',
    category: 'DebtMutualFunds',
    categoryLabel: 'Debt Mutual Fund',
    ratePercent: 7.2,
    lockInMonths: 0,
  },
  {
    id: 'LiquidFund',
    name: 'Liquid Mutual Fund',
    category: 'DebtMutualFunds',
    categoryLabel: 'Debt Mutual Fund',
    ratePercent: 6.6,
    lockInMonths: 0,
  },
  {
    id: 'CorporateBondFund',
    name: 'Corporate Bond Mutual Fund',
    category: 'DebtMutualFunds',
    categoryLabel: 'Debt Mutual Fund',
    ratePercent: 7.4,
    lockInMonths: 0,
  },

  // Equity Mutual Funds
  {
    id: 'IndexFund_Nifty50',
    name: 'Nifty 50 Bluechip Index Fund',
    category: 'EquityGrowth',
    categoryLabel: 'Equity Index MF',
    ratePercent: 11.8,
    lockInMonths: 0,
  },
  {
    id: 'IndexFund_Nifty500',
    name: 'Nifty 500 Broad Market Index Fund',
    category: 'EquityGrowth',
    categoryLabel: 'Equity Index MF',
    ratePercent: 12.0,
    lockInMonths: 0,
  },
  {
    id: 'FlexiCapFund',
    name: 'Flexi-Cap Mutual Fund',
    category: 'EquityGrowth',
    categoryLabel: 'Equity Active MF',
    ratePercent: 12.8,
    lockInMonths: 0,
  },
  {
    id: 'LargeAndMidCapFund',
    name: 'Large & Mid-Cap Mutual Fund',
    category: 'EquityGrowth',
    categoryLabel: 'Equity Active MF',
    ratePercent: 13.2,
    lockInMonths: 0,
  },
  {
    id: 'ELSS',
    name: 'ELSS Tax Saver Mutual Fund',
    category: 'EquityGrowth',
    categoryLabel: 'Equity Tax Saver (80C)',
    ratePercent: 12.8,
    lockInMonths: 36,
  },
  {
    id: 'MidCapFund',
    name: 'Mid-Cap Mutual Fund',
    category: 'EquityMidSmallCap',
    categoryLabel: 'Mid-Cap Equity MF',
    ratePercent: 14.5,
    lockInMonths: 0,
  },
  {
    id: 'SmallCapFund',
    name: 'Small-Cap Mutual Fund',
    category: 'EquityMidSmallCap',
    categoryLabel: 'Small-Cap Equity MF',
    ratePercent: 16.0,
    lockInMonths: 0,
  },

  // Gold & Alternates
  {
    id: 'GoldETF',
    name: 'Gold ETF',
    category: 'Gold',
    categoryLabel: 'Gold & Commodities',
    ratePercent: 9.0,
    lockInMonths: 0,
  },
  {
    id: 'GoldMutualFund',
    name: 'Gold Mutual Fund (FoF)',
    category: 'Gold',
    categoryLabel: 'Gold & Commodities',
    ratePercent: 8.8,
    lockInMonths: 0,
  },
  {
    id: 'REITs_InvITs',
    name: 'REITs / InvITs',
    category: 'Alternates',
    categoryLabel: 'Alternates & Real Estate',
    ratePercent: 8.0,
    lockInMonths: 0,
  },
];

const CATEGORY_TABS = [
  { key: 'All', label: 'All' },
  { key: 'PhysicalGold', label: 'Physical Gold' },
  { key: 'Stocks', label: 'Stocks' },
  { key: 'MutualFunds', label: 'Mutual Funds' },
  { key: 'HybridFunds', label: 'Hybrid / Arbitrage' },
  { key: 'GovernmentSavings', label: 'Govt / Small Savings' },
  { key: 'BankDeposits', label: 'Bank Deposits' },
  { key: 'EquityGrowth', label: 'Equity MFs' },
  { key: 'DebtMutualFunds', label: 'Debt MFs' },
  { key: 'Gold', label: 'Gold & Alternates' },
];

export const SearchableInstrumentPicker: React.FC<SearchableInstrumentPickerProps> = ({
  selectedId,
  onSelect,
  rates = [],
}) => {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Combine rates data with fallback
  const instrumentOptions = useMemo<InstrumentOption[]>(() => {
    if (rates && rates.length > 0) {
      return rates.map((r) => ({
        id: r.instrumentId,
        name: r.name,
        category: r.category,
        categoryLabel: r.category,
        ratePercent: r.ratePercent,
        lockInMonths: r.lockInMonths,
        origin: r.origin,
      }));
    }
    return FALLBACK_INSTRUMENTS;
  }, [rates]);

  // Find currently selected
  const selectedInstrument = useMemo(() => {
    return (
      instrumentOptions.find((i) => i.id.toLowerCase() === selectedId.toLowerCase()) ||
      instrumentOptions[0]
    );
  }, [instrumentOptions, selectedId]);

  // Filter instruments based on search and category
  const filteredInstruments = useMemo(() => {
    return instrumentOptions.filter((item) => {
      // Category match
      if (activeCategory !== 'All') {
        if (activeCategory === 'Gold') {
          if (item.category !== 'Gold' && item.category !== 'Alternates') return false;
        } else if (activeCategory === 'EquityGrowth') {
          if (item.category !== 'EquityGrowth' && item.category !== 'EquityMidSmallCap') return false;
        } else if (item.category !== activeCategory) {
          return false;
        }
      }

      // Search match
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      return (
        item.name.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (q === 'arbitrage' && item.id === 'ArbitrageFund') ||
        (q === 'arb' && item.id === 'ArbitrageFund') ||
        (q === 'fd' && item.id.includes('FD')) ||
        (q === 'sip' && item.name.includes('Mutual Fund')) ||
        (['physical', 'jewellery', 'jewelry', 'grams', 'gram', 'coin', 'bar', 'bullion'].some((kw) =>
          q.includes(kw)
        ) &&
          item.id === 'PhysicalGold')
      );
    });
  }, [instrumentOptions, activeCategory, searchQuery]);

  // Click outside listener
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleSelect = (inst: InstrumentOption) => {
    onSelect(inst);
    setIsOpen(false);
    setSearchQuery('');
  };

  const getCategoryColor = (cat: string) => {
    switch (cat) {
      case 'Stocks':
        return 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800';
      case 'MutualFunds':
        return 'bg-cyan-100 text-cyan-800 dark:bg-cyan-950 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800';
      case 'HybridFunds':
        return 'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300 border-purple-200 dark:border-purple-800';
      case 'GovernmentSavings':
        return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800';
      case 'BankDeposits':
        return 'bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300 border-sky-200 dark:border-sky-800';
      case 'DebtMutualFunds':
        return 'bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300 border-teal-200 dark:border-teal-800';
      case 'EquityGrowth':
      case 'EquityMidSmallCap':
        return 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300 border-blue-200 dark:border-blue-800';
      case 'PhysicalGold':
        return 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border-amber-300 dark:border-amber-700';
      case 'Gold':
      case 'Alternates':
        return 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300 border-amber-200 dark:border-amber-800';
      default:
        return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
    }
  };

  return (
    <div className="relative" ref={containerRef}>
      {/* Trigger Button showing currently selected instrument */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full text-left p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 hover:border-emerald-500 dark:hover:border-emerald-500 transition-all flex items-center justify-between gap-2 shadow-sm cursor-pointer group"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 shrink-0">
            <Sparkles className="w-3.5 h-3.5" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-bold text-xs text-slate-900 dark:text-white truncate">
                {selectedInstrument.name}
              </span>
              <span
                className={`text-[9px] px-1.5 py-0.2 rounded-full font-semibold border ${getCategoryColor(
                  selectedInstrument.category
                )}`}
              >
                {selectedInstrument.ratePercent}% p.a.
              </span>
            </div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-2">
              <span>{selectedInstrument.categoryLabel}</span>
              <span>•</span>
              <span>
                {selectedInstrument.lockInMonths > 0
                  ? `${Math.round(selectedInstrument.lockInMonths / 12)} yr lock-in`
                  : 'Zero lock-in'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-200">
          <Search className="w-3.5 h-3.5" />
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform duration-200 ${
              isOpen ? 'rotate-180' : ''
            }`}
          />
        </div>
      </button>

      {/* Searchable Dropdown Popover */}
      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-2 z-50 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl overflow-hidden animate-fadeIn space-y-2 p-3">
          {/* Search Input Box */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search instrument (e.g. Arbitrage, PPF, Flexi Cap, FD)..."
              className="w-full pl-9 pr-8 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-xs focus:outline-none focus:border-emerald-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Quick Category Filter Pills */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1 text-[10px] scrollbar-none">
            {CATEGORY_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveCategory(tab.key)}
                className={`px-2.5 py-1 rounded-lg font-semibold shrink-0 transition-all cursor-pointer ${
                  activeCategory === tab.key
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-750'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Instrument Items List */}
          <div className="max-h-60 overflow-y-auto space-y-1 pt-1 divide-y divide-slate-100 dark:divide-slate-800/60">
            {filteredInstruments.length === 0 ? (
              <div className="text-center py-6 text-xs text-slate-500 dark:text-slate-400">
                No instruments found matching "<strong>{searchQuery}</strong>".
              </div>
            ) : (
              filteredInstruments.map((inst) => {
                const isSelected = inst.id.toLowerCase() === selectedId.toLowerCase();
                return (
                  <button
                    key={inst.id}
                    type="button"
                    onClick={() => handleSelect(inst)}
                    className={`w-full text-left p-2 rounded-xl flex items-center justify-between gap-2 transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold text-xs text-slate-900 dark:text-white truncate">
                          {inst.name}
                        </span>
                        {inst.id === 'ArbitrageFund' && (
                          <span className="text-[9px] px-1.5 py-0.2 rounded bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-bold border border-purple-300 dark:border-purple-800">
                            ★ Equity Tax Status
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                        <span
                          className={`px-1.5 py-0.2 rounded-full font-semibold border text-[9px] ${getCategoryColor(
                            inst.category
                          )}`}
                        >
                          {inst.categoryLabel}
                        </span>
                        <span>•</span>
                        <span>
                          {inst.lockInMonths > 0
                            ? `${Math.round(inst.lockInMonths / 12)} yr lock-in`
                            : 'Open-ended (No lock-in)'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          {inst.origin === 'Live' && (
                            <span
                              className="text-[8px] px-1 py-0.2 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 font-bold"
                              title="Live 5-Year CAGR from AMFI"
                            >
                              LIVE
                            </span>
                          )}
                          <span className="text-xs font-black text-emerald-600 dark:text-emerald-400">
                            {inst.ratePercent}%
                          </span>
                        </div>
                        <span className="text-[9px] text-slate-400 block">p.a.</span>
                      </div>
                      {isSelected && (
                        <div className="w-5 h-5 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center shrink-0">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </div>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
