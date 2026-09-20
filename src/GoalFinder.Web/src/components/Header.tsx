import React from 'react';
import { ShieldCheck, Calendar, SlidersHorizontal, Sparkles } from 'lucide-react';

interface HeaderProps {
  quarterTag: string;
  onOpenRates: () => void;
}

export const Header: React.FC<HeaderProps> = ({ quarterTag, onOpenRates }) => {
  return (
    <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur-md sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-400 flex items-center justify-center shadow-lg shadow-emerald-500/20">
            <ShieldCheck className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-white m-0">GoalFinder</h1>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-800/80 flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> Safe-First
              </span>
            </div>
            <p className="text-xs text-slate-400 m-0">Goal-Based Safe Investment & SIP Planner</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800/80 border border-slate-700/80 text-xs text-slate-300">
            <Calendar className="w-3.5 h-3.5 text-emerald-400" />
            <span>Rates: <strong className="text-white">{quarterTag}</strong></span>
          </div>

          <button
            onClick={onOpenRates}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 transition-colors shadow-sm"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-teal-400" />
            <span>View Rate Config</span>
          </button>
        </div>
      </div>
    </header>
  );
};
