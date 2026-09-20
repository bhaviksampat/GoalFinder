import React, { useState } from 'react';
import type { RateItemDto } from '../types';
import { updateRate } from '../services/api';
import { X, SlidersHorizontal, CheckCircle, AlertTriangle } from 'lucide-react';

interface RateConfigModalProps {
  rates: RateItemDto[];
  quarterTag: string;
  freshnessInfo: string;
  onClose: () => void;
  onRatesUpdated: () => void;
}

export const RateConfigModal: React.FC<RateConfigModalProps> = ({
  rates,
  quarterTag,
  freshnessInfo,
  onClose,
  onRatesUpdated,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<string>('');
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const startEdit = (item: RateItemDto) => {
    setEditingId(item.instrumentId);
    setEditValue(item.ratePercent.toString());
  };

  const handleSave = async (item: RateItemDto) => {
    const num = parseFloat(editValue);
    if (isNaN(num) || num < 0 || num > 50) return;

    try {
      setIsSaving(true);
      await updateRate(item.instrumentId, num);
      setFeedback(`Updated ${item.name} to ${num}%`);
      setEditingId(null);
      onRatesUpdated();
      setTimeout(() => setFeedback(null), 3000);
    } catch (err: any) {
      alert(`Error updating rate: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div className="bg-slate-800 border border-slate-700 rounded-2xl max-w-5xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-700 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-teal-500/20 text-teal-400 flex items-center justify-center">
              <SlidersHorizontal className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white m-0">
                Rate Engine & Central Config ({quarterTag})
              </h2>
              <p className="text-xs text-slate-400 m-0">{freshnessInfo}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Notice banner */}
        <div className="bg-slate-900 px-4 py-2.5 border-b border-slate-700/80 flex items-center justify-between text-xs text-slate-300">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              Rates reflect Ministry of Finance circulars and market benchmarks for <strong>{quarterTag}</strong>.
              Small-savings rates reset quarterly around 30 Sept, 31 Dec, 31 Mar, 30 Jun.
            </span>
          </div>
          {feedback && (
            <span className="text-xs text-emerald-400 font-semibold flex items-center gap-1">
              <CheckCircle className="w-3.5 h-3.5" /> {feedback}
            </span>
          )}
        </div>

        {/* Rates Table */}
        <div className="overflow-x-auto flex-1 p-4">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-700 text-slate-400 uppercase text-[10px] tracking-wider">
                <th className="py-2.5 px-3">Instrument</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3">Published Rate</th>
                <th className="py-2.5 px-3">Compounding</th>
                <th className="py-2.5 px-3">Lock-in</th>
                <th className="py-2.5 px-3">Tax Treatment</th>
                <th className="py-2.5 px-3">Official Source</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/60">
              {rates.map((r) => {
                const isEditing = editingId === r.instrumentId;
                return (
                  <tr key={r.instrumentId} className="hover:bg-slate-700/30 transition-colors">
                    <td className="py-2.5 px-3 font-semibold text-white">
                      {r.name}
                      {r.is80CEligible && (
                        <span className="ml-1.5 text-[9px] px-1.5 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-800 font-normal">
                          80C
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-slate-400">
                      {r.category.replace(/([A-Z])/g, ' $1').trim()}
                    </td>
                    <td className="py-2.5 px-3">
                      {isEditing ? (
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            step="0.05"
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            className="w-16 px-1.5 py-1 rounded bg-slate-900 border border-emerald-500 text-white font-bold text-xs"
                            autoFocus
                          />
                          <span className="text-slate-400">%</span>
                        </div>
                      ) : (
                        <span className="font-bold text-emerald-400">{r.ratePercent.toFixed(2)}%</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-slate-400">{r.compounding}</td>
                    <td className="py-2.5 px-3 text-slate-400">
                      {r.lockInMonths === 0 ? 'None' : `${r.lockInMonths} mo`}
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          r.taxTreatment === 'EEE'
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                            : r.taxTreatment === 'EquityCapitalGains'
                            ? 'bg-blue-950 text-blue-300 border border-blue-800'
                            : 'bg-slate-700 text-slate-300'
                        }`}
                      >
                        {r.taxTreatment}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-400 truncate max-w-xs" title={r.source}>
                      {r.source}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      {isEditing ? (
                        <div className="flex items-center justify-end gap-1">
                          <button
                            disabled={isSaving}
                            onClick={() => handleSave(r)}
                            className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-[10px]"
                          >
                            Save
                          </button>
                          <button
                            onClick={() => setEditingId(null)}
                            className="px-2 py-1 rounded bg-slate-700 hover:bg-slate-600 text-slate-300 text-[10px]"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => startEdit(r)}
                          className="px-2 py-1 rounded bg-slate-700/80 hover:bg-slate-600 text-slate-300 hover:text-white text-[10px] transition-colors"
                        >
                          Simulate
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="p-3 bg-slate-900 border-t border-slate-700 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-white text-xs font-semibold"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
