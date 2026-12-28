import React from 'react';
import {
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  Moon,
  Wallet,
  LayoutDashboard,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

interface HeaderProps {
  quarterTag: string;
  liveRatesCount?: number;
  activeTab: 'planner' | 'tracker';
  onTabChange: (tab: 'planner' | 'tracker') => void;
  onOpenRates: () => void;
  onShowWelcome?: () => void;
  isTrackerEnabled?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  quarterTag,
  liveRatesCount = 0,
  activeTab,
  onTabChange,
  onOpenRates,
  onShowWelcome,
  isTrackerEnabled = true,
}) => {
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md sticky top-0 z-30 transition-colors duration-200">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* Left: Brand + Primary Navigation */}
        <div className="flex items-center gap-4 sm:gap-6 min-w-0">
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center shadow-md shadow-emerald-500/20">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-extrabold tracking-tight text-slate-900 dark:text-white m-0 leading-none">
                GoalFinder
              </h1>
              <p className="hidden sm:block text-[11px] text-slate-500 dark:text-slate-400 m-0 mt-0.5 leading-none">
                Safe-First Wealth Planner
              </p>
            </div>
          </div>

          {onShowWelcome && (
            <button
              type="button"
              onClick={onShowWelcome}
              className="hidden md:inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 border border-teal-200 dark:border-teal-800 cursor-pointer"
            >
              How It Works
            </button>
          )}

          {/* Primary Tab Switcher */}
          <nav
            aria-label="Primary sections"
            className="inline-flex items-center p-1 bg-slate-100 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700/80 rounded-xl"
          >
            <button
              type="button"
              onClick={() => onTabChange('planner')}
              className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'planner'
                  ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-300 shadow-xs border border-slate-200/80 dark:border-slate-700'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span className={isTrackerEnabled ? '' : 'hidden sm:inline'}>Goal Planner</span>
            </button>

            {isTrackerEnabled && (
              <button
                type="button"
                onClick={() => onTabChange('tracker')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  activeTab === 'tracker'
                    ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-300 shadow-xs border border-slate-200/80 dark:border-slate-700'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                <Wallet className="w-3.5 h-3.5" />
                <span>Portfolio Ledger</span>
              </button>
            )}
          </nav>
        </div>

        {/* Right: Rate Config & Theme */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenRates}
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
            title="Inspect & sync live market rates or edit defaults"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
            <span className="hidden md:inline">Rates:</span>
            <strong className="text-slate-900 dark:text-white font-semibold hidden sm:inline">
              {quarterTag}
            </strong>
            {liveRatesCount > 0 && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                {liveRatesCount} Live
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle light or dark theme"
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
            title={theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-indigo-600" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
