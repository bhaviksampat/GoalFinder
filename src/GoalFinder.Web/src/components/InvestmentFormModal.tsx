import React, { useState, useEffect } from 'react';
import type { CreateInvestmentRequest, GoalType, InvestmentStatus, RateItemDto, UpdateInvestmentRequest, UserInvestment } from '../types';
import { X, Calendar, Save, AlertCircle, Sparkles, Building, User, Target } from 'lucide-react';
import { SearchableInstrumentPicker } from './SearchableInstrumentPicker';
import { formatINR } from '../utils/formatters';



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
  const [startDate, setStartDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [maturityDate, setMaturityDate] = useState<string>('');
  const [goalTag, setGoalTag] = useState<GoalType>('GeneralWealth');
  const [notes, setNotes] = useState<string>('');
  const [status, setStatus] = useState<InvestmentStatus>('Active');

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (existingInvestment) {
      setUserName(existingInvestment.userName);
      setInstrumentType(existingInvestment.instrumentType);
      setPlatform(existingInvestment.platform);
      setInvestedAmount(existingInvestment.investedAmount);
      setMonthlySipAmount(existingInvestment.monthlySipAmount ?? '');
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
      setUserName(existingUsers.length > 0 ? existingUsers[0] : 'Bhavik');
      setInstrumentType('PPF');
      setPlatform('SBI');
      setInvestedAmount(100000);
      setMonthlySipAmount('');
      setStartDate(new Date().toISOString().slice(0, 10));
      setMaturityDate('');
      setGoalTag('Retirement');
      setNotes('');
      setStatus('Active');
    }
    setError(null);
  }, [existingInvestment, isOpen, existingUsers]);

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
        monthlySipAmount: monthlySipAmount !== '' && Number(monthlySipAmount) > 0 ? Number(monthlySipAmount) : null,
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
              placeholder="e.g. Bhavik, Priya, Rajesh"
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
                onSelect={(inst) => setInstrumentType(inst.id)}
                rates={rates}
              />
            </div>


            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                <Building className="w-3.5 h-3.5 text-teal-500" />
                <span>Platform / Institution</span>
              </label>
              <input
                type="text"
                required
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                placeholder="e.g. SBI, Zerodha, Post Office"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Invested Amount & Monthly SIP (2-column) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700 dark:text-slate-300">
                Principal Invested Amount (₹)
              </label>
              <input
                type="number"
                min={100}
                step={1000}
                required
                value={investedAmount}
                onChange={(e) => setInvestedAmount(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
              />
              <div className="flex gap-1.5 pt-1">
                {[50000, 100000, 500000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setInvestedAmount((prev) => prev + amt)}
                    className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-emerald-500 cursor-pointer"
                  >
                    +{formatINR(amt)}
                  </button>
                ))}
              </div>
            </div>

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
