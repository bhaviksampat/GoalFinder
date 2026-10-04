import { Calendar, AlertCircle } from 'lucide-react';

interface RatesFooterProps {
  freshnessInfo: string;
  onOpenRates: () => void;
}

export const RatesFooter: React.FC<RatesFooterProps> = ({ freshnessInfo, onOpenRates }) => {
  return (
    <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/80 py-8 px-4 sm:px-6 lg:px-8 mt-12 text-slate-600 dark:text-slate-400 text-xs transition-colors duration-200">
      <div className="max-w-7xl mx-auto space-y-4">
        {/* Verification banner */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
            <Calendar className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{freshnessInfo}</span>
          </div>
          <button
            onClick={onOpenRates}
            className="text-xs text-teal-600 dark:text-teal-400 hover:text-teal-700 dark:hover:text-teal-300 underline font-medium self-start sm:self-auto cursor-pointer"
          >
            Inspect Central Rates Config & Sources →
          </button>
        </div>

        {/* Disclaimer */}
        <div className="flex items-start gap-2.5 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
          <AlertCircle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
          <p className="m-0">
            <strong>Regulatory & Planning Disclaimer:</strong> GoalFinder is an educational and mathematical financial planning tool, not SEBI-registered investment advisory. Returns, allocations, and tax calculations are illustrative and based on prevailing government notifications for the Jul–Sep 2026 quarter. Financial rules (such as Income-tax Act, 2025 and quarterly small-savings circulars) reset periodically. For major financial decisions, consult a qualified Chartered Accountant (CA) or a SEBI-registered Investment Adviser (RIA).
          </p>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-900 text-[11px] text-slate-500 dark:text-slate-400">
          <span>© 2026 GoalFinder · Safe-First Financial Architecture</span>
          <span>Clean Architecture .NET 10 & React 19</span>
        </div>
      </div>
    </footer>
  );
};
