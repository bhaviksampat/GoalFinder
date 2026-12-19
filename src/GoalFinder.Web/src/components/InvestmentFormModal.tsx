import React, { useState, useEffect } from 'react';
import type {
  CreateInvestmentRequest,
  GoalType,
  InvestmentStatus,
  LiveGoldPriceResponse,
  RateItemDto,
  UpdateInvestmentRequest,
  UserInvestment,
} from '../types';
import { X, Calendar, Save, AlertCircle, Sparkles, Building, User, Target, Coins, RefreshCw } from 'lucide-react';
import { SearchableInstrumentPicker } from './SearchableInstrumentPicker';
import { formatINR } from '../utils/formatters';
import { fetchLiveGoldPrices } from '../services/api';



interface InvestmentFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: CreateInvestmentRequest | UpdateInvestmentRequest, id?: string) => Promise<void>;
  existingInvestment?: UserInvestment | null;
  existingUsers: string[];
  rates?: RateItemDto[];
}

const GOAL_OPTIONS: { type: GoalType; label: string }[] = [
  { type: 'EmergencyFund', label: 'Emergency Fund' },
  { type: 'ShortPurchase', label: 'Short Purchase (< 3 yrs)' },
  { type: 'MediumGoal', label: 'Medium Goal (3–7 yrs)' },
  { type: 'ChildEducationMarriage', label: 'Child Education / Marriage' },
  { type: 'HousePurchase', label: 'House Purchase' },
  { type: 'Retirement', label: 'Retirement Corpus' },
  { type: 'GeneralWealth', label: 'General Wealth Creation' },
];

export const InvestmentFormModal: React.FC<InvestmentFormModalProps> = ({
  isOpen,
  onClose,
  onSave,
  existingInvestment,
  existingUsers,
  rates = [],
}) => {
  const isEditing = !!existingInvestment;

  const [userName, setUserName] = useState<string>('');
  const [instrumentType, setInstrumentType] = useState<string>('PPF');
  const [platform, setPlatform] = useState<string>('');
  const [investedAmount, setInvestedAmount] = useState<number>(100000);
  const [monthlySipAmount, setMonthlySipAmount] = useState<number | ''>('');
  const [quantityInGrams, setQuantityInGrams] = useState<number | ''>('');
  const [currentPricePerGram, setCurrentPricePerGram] = useState<number | ''>('');
  const [hasEditedCostManually, setHasEditedCostManually] = useState<boolean>(false);
  const [startDate, setStartDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [maturityDate, setMaturityDate] = useState<string>('');
  const [goalTag, setGoalTag] = useState<GoalType>('GeneralWealth');
  const [notes, setNotes] = useState<string>('');
  const [status, setStatus] = useState<InvestmentStatus>('Active');

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [liveGold, setLiveGold] = useState<LiveGoldPriceResponse | null>(null);
  const [isLoadingGold, setIsLoadingGold] = useState<boolean>(false);

  const isPhysicalGold = instrumentType === 'PhysicalGold';

  const loadLiveGold = async (applyIfNew = false) => {
    try {
      setIsLoadingGold(true);
      const data = await fetchLiveGoldPrices();
      setLiveGold(data);
      if (applyIfNew && !isEditing) {
        setCurrentPricePerGram((prev) =>
          prev === '' || prev === 7800 ? data.price24KPerGram : prev
        );
      }
    } catch {
      // Silently keep defaults if endpoint unreachable
    } finally {
      setIsLoadingGold(false);
    }
  };

  useEffect(() => {
    if (isOpen && isPhysicalGold && !liveGold) {
      loadLiveGold(true);
    }
  }, [isOpen, isPhysicalGold]);
  const goldApproxValue =
    isPhysicalGold && Number(quantityInGrams) > 0 && Number(currentPricePerGram) > 0
      ? Math.round(Number(quantityInGrams) * Number(currentPricePerGram))
      : 0;

  useEffect(() => {
    if (existingInvestment) {
      setUserName(existingInvestment.userName);
      setInstrumentType(existingInvestment.instrumentType);
      setPlatform(existingInvestment.platform);
      setInvestedAmount(existingInvestment.investedAmount);
      setMonthlySipAmount(existingInvestment.monthlySipAmount ?? '');
      setQuantityInGrams(existingInvestment.quantityInGrams ?? '');
      setCurrentPricePerGram(existingInvestment.currentPricePerGram ?? '');
      setHasEditedCostManually(true);
      setStartDate(
        existingInvestment.startDate
          ? new Date(existingInvestment.startDate).toISOString().slice(0, 10)
          : new Date().toISOString().slice(0, 10)
      );
      setMaturityDate(
        existingInvestment.maturityDate
          ? new Date(existingInvestment.maturityDate).toISOString().slice(0, 10)
          : ''
      );
      setGoalTag(existingInvestment.goalTag);
      setNotes(existingInvestment.notes || '');
      setStatus(existingInvestment.status);
    } else {
      setUserName(existingUsers.length > 0 ? existingUsers[0] : 'Investor A');
      setInstrumentType('PPF');
      setPlatform('SBI');
      setInvestedAmount(100000);
      setMonthlySipAmount('');
      setQuantityInGrams('');
      setCurrentPricePerGram('');
      setHasEditedCostManually(false);
      setStartDate(new Date().toISOString().slice(0, 10));
      setMaturityDate('');
      setGoalTag('Retirement');
      setNotes('');
      setStatus('Active');
    }
    setError(null);
  }, [existingInvestment, isOpen, existingUsers]);

  // Auto-sync purchase cost to current valuation for new Physical Gold entries unless manually overridden
  useEffect(() => {
    if (isPhysicalGold && !isEditing && !hasEditedCostManually && goldApproxValue > 0) {
      setInvestedAmount(goldApproxValue);
    }
  }, [isPhysicalGold, isEditing, hasEditedCostManually, goldApproxValue]);

  if (!isOpen) return null;

  // Auto calculate maturity date from lock-in months if user clicks auto-suggest
  const handleAutoSuggestMaturity = () => {
    const selectedRate = rates.find((r) => r.instrumentId === instrumentType);
    const lockIn = selectedRate?.lockInMonths || 0;
    if (lockIn > 0 && startDate) {
      const start = new Date(startDate);
      start.setMonth(start.getMonth() + lockIn);
      setMaturityDate(start.toISOString().slice(0, 10));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userName.trim()) {
      setError('Please provide a User Name.');
      return;
    }
    if (!platform.trim()) {
      setError('Please provide the Platform or Institution name.');
      return;
    }
    if (isPhysicalGold) {
      if (!quantityInGrams || Number(quantityInGrams) <= 0) {
        setError('Please enter total gold weight in grams.');
        return;
      }
      if (!currentPricePerGram || Number(currentPricePerGram) <= 0) {
        setError('Please enter the current gold rate per gram (₹).');
        return;
      }
    }
    if (investedAmount <= 0) {
      setError('Invested amount must be greater than zero.');
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);

      const payload = {
        userName: userName.trim(),
        instrumentType,
        platform: platform.trim(),
        investedAmount,
        monthlySipAmount:
          !isPhysicalGold && monthlySipAmount !== '' && Number(monthlySipAmount) > 0
            ? Number(monthlySipAmount)
            : null,
        quantityInGrams: isPhysicalGold && Number(quantityInGrams) > 0 ? Number(quantityInGrams) : null,
        currentPricePerGram: isPhysicalGold && Number(currentPricePerGram) > 0 ? Number(currentPricePerGram) : null,
        startDate: new Date(startDate).toISOString(),
        maturityDate: maturityDate ? new Date(maturityDate).toISOString() : null,
        goalTag,
        notes: notes.trim(),
        status,
      };

      await onSave(payload, existingInvestment?.id);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save investment.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-xl w-full p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {isEditing ? 'Edit Investment Details' : 'Add New Investment'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Record where money is invested, for which purpose, and when it should be redeemed.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* User Name Selection */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>User / Family Member</span>
            </label>
            <input
              type="text"
              required
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              placeholder="e.g. Investor A, Investor B"
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
            />
            {existingUsers.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[10px] text-slate-400">Quick select:</span>
                {existingUsers.map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setUserName(u)}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold border transition-all cursor-pointer ${
                      userName.toLowerCase() === u.toLowerCase()
                        ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-400'
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Instrument Type & Platform (2-column) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between">
                <span>Instrument Type</span>
                <span className="text-[10px] text-slate-400 font-normal">Searchable</span>
              </label>
              <SearchableInstrumentPicker
                selectedId={instrumentType}
                onSelect={(inst) => {
                  setInstrumentType(inst.id);
                  if (inst.id === 'PhysicalGold' && !isEditing) {
                    if (platform === 'SBI') {
                      setPlatform('Home Safe / Bank Locker');
                    }
                    if (currentPricePerGram === '') {
                      setCurrentPricePerGram(7800);
                    }
                  }
                }}
                rates={rates}
              />
            </div>


            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                <Building className="w-3.5 h-3.5 text-teal-500" />
                <span>{isPhysicalGold ? 'Storage / Locker Location' : 'Platform / Institution'}</span>
              </label>
              <input
                type="text"
                required
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                placeholder={isPhysicalGold ? 'e.g. HDFC Bank Locker, Home Safe' : 'e.g. SBI, Zerodha, Post Office'}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Physical Gold Valuation Calculator */}
          {isPhysicalGold && (
            <div className="p-4 rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-300/80 dark:border-amber-800/70 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="p-1.5 rounded-lg bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300">
                    <Coins className="w-4 h-4" />
                  </span>
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h3 className="text-xs font-bold text-amber-900 dark:text-amber-200 m-0">
                        Physical Gold Valuation Calculator
                      </h3>
                      {liveGold ? (
                        <span
                          title={liveGold.originNote}
                          className={`inline-flex items-center gap-1 px-1.5 py-0.2 rounded-full text-[9px] font-bold border ${
                            liveGold.isLive
                              ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              liveGold.isLive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                            }`}
                          />
                          {liveGold.isLive ? 'LIVE SPOT INR' : 'DEFAULT BENCHMARK'}
                        </span>
                      ) : null}
                    </div>
                    <p className="text-[10px] text-amber-700/80 dark:text-amber-300/70 m-0">
                      {liveGold?.originNote ||
                        'Enter total grams and current market rate per gram to generate approximate portfolio value.'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => loadLiveGold(true)}
                  disabled={isLoadingGold}
                  className="self-start sm:self-auto px-2 py-1 rounded-lg bg-white/80 dark:bg-slate-800 border border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300 text-[10px] font-semibold flex items-center gap-1 hover:border-amber-500 cursor-pointer disabled:opacity-50"
                  title="Refresh live gold spot price (gold-api.com + Frankfurter ECB)"
                >
                  <RefreshCw className={`w-3 h-3 ${isLoadingGold ? 'animate-spin' : ''}`} />
                  <span>{isLoadingGold ? 'Fetching...' : 'Live Rate'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="font-semibold text-amber-900 dark:text-amber-200">
                    Total Gold Weight (Grams)
                  </label>
                  <input
                    type="number"
                    min={0.1}
                    step={0.1}
                    required
                    value={quantityInGrams}
                    onChange={(e) =>
                      setQuantityInGrams(e.target.value === '' ? '' : Number(e.target.value))
                    }
                    placeholder="e.g. 50"
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-slate-900 dark:text-white focus:outline-none focus:border-amber-500 font-bold"
                  />
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {[10, 20, 50, 100, 250].map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setQuantityInGrams(g)}
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold border cursor-pointer transition-colors ${
                          quantityInGrams === g
                            ? 'bg-amber-500 text-slate-950 border-amber-400'
                            : 'bg-white dark:bg-slate-800 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800 hover:border-amber-400'
                        }`}
                      >
                        {g}g
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="font-semibold text-amber-900 dark:text-amber-200">
                    Current Gold Rate (₹ / gram)
                  </label>
                  <input
                    type="number"
                    min={100}
                    step={50}
                    required
                    value={currentPricePerGram}
                    onChange={(e) =>
                      setCurrentPricePerGram(e.target.value === '' ? '' : Number(e.target.value))
                    }
                    placeholder="e.g. 7800"
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-slate-900 dark:text-white focus:outline-none focus:border-amber-500 font-bold"
                  />
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {[
                      {
                        label: `24K (${formatINR(liveGold?.price24KPerGram ?? 7800)})`,
                        rate: liveGold?.price24KPerGram ?? 7800,
                      },
                      {
                        label: `22K (${formatINR(liveGold?.price22KPerGram ?? 7150)})`,
                        rate: liveGold?.price22KPerGram ?? 7150,
                      },
                      {
                        label: `18K (${formatINR(liveGold?.price18KPerGram ?? 5850)})`,
                        rate: liveGold?.price18KPerGram ?? 5850,
                      },
                    ].map((preset) => (
                      <button
                        key={preset.rate}
                        type="button"
                        onClick={() => setCurrentPricePerGram(preset.rate)}
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold border cursor-pointer transition-colors ${
                          currentPricePerGram === preset.rate
                            ? 'bg-amber-500 text-slate-950 border-amber-400'
                            : 'bg-white dark:bg-slate-800 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800 hover:border-amber-400'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {goldApproxValue > 0 && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-amber-100/90 dark:bg-amber-900/40 border border-amber-300 dark:border-amber-700">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-amber-800 dark:text-amber-300 block">
                      Generated Approximate Value
                    </span>
                    <div className="flex items-baseline gap-2">
                      <span className="text-base font-black text-amber-950 dark:text-amber-100">
                        {formatINR(goldApproxValue)}
                      </span>
                      <span className="text-[11px] text-amber-800 dark:text-amber-300 font-medium">
                        ({quantityInGrams}g × {formatINR(Number(currentPricePerGram))}/g)
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setInvestedAmount(goldApproxValue);
                      setHasEditedCostManually(true);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-[10px] font-bold shadow-xs cursor-pointer shrink-0 transition-colors"
                  >
                    Use as Cost Value
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Invested Amount & Monthly SIP (2-column) */}
          <div className={`grid grid-cols-1 ${isPhysicalGold ? '' : 'sm:grid-cols-2'} gap-3`}>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="font-semibold text-slate-700 dark:text-slate-300">
                  {isPhysicalGold
                    ? 'Original Purchase Cost (₹)'
                    : 'Principal Invested Amount (₹)'}
                </label>
                {isPhysicalGold && goldApproxValue > 0 && investedAmount !== goldApproxValue && (
                  <button
                    type="button"
                    onClick={() => {
                      setInvestedAmount(goldApproxValue);
                      setHasEditedCostManually(true);
                    }}
                    className="text-[10px] text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                  >
                    Match Valuation ({formatINR(goldApproxValue)})
                  </button>
                )}
              </div>
              <input
                type="number"
                min={100}
                step={1000}
                required
                value={investedAmount}
                onChange={(e) => {
                  setInvestedAmount(Number(e.target.value));
                  setHasEditedCostManually(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
              />
              <div className="flex gap-1.5 pt-1">
                {[50000, 100000, 500000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => {
                      setInvestedAmount((prev) => prev + amt);
                      setHasEditedCostManually(true);
                    }}
                    className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-emerald-500 cursor-pointer"
                  >
                    +{formatINR(amt)}
                  </button>
                ))}
              </div>
            </div>

            {!isPhysicalGold && (
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300">
                  Monthly SIP Amount (₹, Optional)
                </label>
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={monthlySipAmount}
                  onChange={(e) => setMonthlySipAmount(e.target.value === '' ? '' : Number(e.target.value))}
                  placeholder="Leave blank if one-time"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            )}
          </div>

          {/* Goal Tag Purpose */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5 text-cyan-500" />
              <span>For What Purpose Was This Investment Done?</span>
            </label>
            <select
              value={goalTag}
              onChange={(e) => setGoalTag(e.target.value as GoalType)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 cursor-pointer"
            >
              {GOAL_OPTIONS.map((g) => (
                <option key={g.type} value={g.type}>
                  {g.label}
                </option>
              ))}
            </select>
          </div>

          {/* Dates: Start Date & Maturity Date (2-column) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span>Start / Inception Date</span>
              </label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-rose-400" />
                  <span>Maturity / Redemption Date</span>
                </label>
                <button
                  type="button"
                  onClick={handleAutoSuggestMaturity}
                  className="text-[10px] text-teal-600 dark:text-teal-400 hover:underline flex items-center gap-0.5 cursor-pointer"
                  title="Auto-fill using instrument's official lock-in duration"
                >
                  <Sparkles className="w-2.5 h-2.5" /> Auto-calc
                </button>
              </div>
              <input
                type="date"
                value={maturityDate}
                onChange={(e) => setMaturityDate(e.target.value)}
                placeholder="Optional"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Status Segmented Pill */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-700 dark:text-slate-300">
              Holding Status
            </label>
            <div className="grid grid-cols-4 gap-2">
              {(['Active', 'Matured', 'Broken', 'Paused'] as InvestmentStatus[]).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatus(st)}
                  className={`py-1.5 px-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                    status === st
                      ? 'bg-slate-800 text-white border-emerald-500 ring-1 ring-emerald-500/50 dark:bg-slate-700'
                      : 'bg-slate-50 dark:bg-slate-850 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-slate-400'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* Notes: When Should It Be Broken? */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-700 dark:text-slate-300">
              Notes & Redemption Rules (Till what time should it be broken?)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Locked for Ananya's college. Do not break before 2035 even for emergencies!"
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 resize-none"
            />
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white font-bold flex items-center gap-1.5 shadow-md shadow-emerald-950 transition-all cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{isSubmitting ? 'Saving...' : isEditing ? 'Update Investment' : 'Save Investment'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
