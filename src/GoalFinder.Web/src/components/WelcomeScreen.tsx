import React from 'react';
import { ShieldCheck, Scale, FileDown, ArrowRight, Sparkles, Coins, Target, Lock } from 'lucide-react';

interface WelcomeScreenProps {
  onStartWithGoal: () => void;
  onStartWithSurplus: () => void;
  onStartSenior?: () => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  onStartWithGoal,
  onStartWithSurplus,
  onStartSenior,
}) => {
  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Main Value Proposition Hero */}
      <section
        aria-labelledby="welcome-hero-title"
        className="bg-gradient-to-br from-emerald-950 via-slate-900 to-slate-900 text-white rounded-3xl p-6 sm:p-8 border border-emerald-500/30 shadow-lg space-y-4"
      >
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
          <Sparkles className="w-3.5 h-3.5" />
          100% Free · Zero Login · Browser-Private
        </span>

        <h2
          id="welcome-hero-title"
          className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-snug m-0"
        >
          Stop guessing between Bank FDs, PPF &amp; Mutual Funds.
        </h2>

        <p className="text-sm sm:text-base text-slate-200 max-w-2xl leading-relaxed m-0">
          Bank FDs lose to inflation after tax, while putting short-term cash in stocks risks sudden drops.
          Tell us your goal or spare money—GoalFinder compares 30+ Indian govt schemes, FDs &amp; funds to give you a safe, tax-aware plan in 30 seconds.
        </p>
      </section>

      {/* 3 Quick Plain-English Benefits */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-slate-900 dark:text-white">Safe-First Split</div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 m-0 mt-0.5">
              Never puts near-term savings into volatile stock funds.
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-400 flex items-center justify-center shrink-0">
            <Scale className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-slate-900 dark:text-white">Tax-Bracket Aware</div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 m-0 mt-0.5">
              Compares real returns after Old or New Income Tax rules.
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <FileDown className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-slate-900 dark:text-white">Exportable Plan</div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 m-0 mt-0.5">
              Pick which options you like and download a clean PDF report.
            </p>
          </div>
        </div>
      </div>

      {/* 2 Clear Starter Paths */}
      <div className="space-y-3">
        <div className="text-sm font-bold text-slate-700 dark:text-slate-300">
          Choose how you want to start:
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={onStartWithGoal}
            className="min-h-[112px] p-5 rounded-2xl bg-emerald-700 hover:bg-emerald-600 text-white text-left shadow-md transition-all flex items-center justify-between gap-4 cursor-pointer"
          >
            <div className="space-y-1.5">
              <div className="text-lg font-extrabold flex items-center gap-2">
                <Target className="w-5 h-5 text-emerald-200 shrink-0" />
                <span>I Have a Specific Goal</span>
              </div>
              <p className="text-sm text-emerald-100 m-0">
                Emergency fund, child&apos;s education, buying a home, or retirement.
              </p>
            </div>
            <ArrowRight className="w-6 h-6 shrink-0" />
          </button>

          <button
            type="button"
            onClick={onStartWithSurplus}
            className="min-h-[112px] p-5 rounded-2xl bg-white hover:bg-teal-50/70 dark:bg-slate-900 dark:hover:bg-slate-800 border-2 border-teal-600 text-slate-900 dark:text-white text-left shadow-xs transition-all flex items-center justify-between gap-4 cursor-pointer"
          >
            <div className="space-y-1.5">
              <div className="text-lg font-extrabold flex items-center gap-2">
                <Coins className="w-5 h-5 text-teal-600 dark:text-teal-400 shrink-0" />
                <span>I Just Have Spare Money</span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300 m-0">
                No fixed goal yet—safely park or grow monthly savings or a lump sum.
              </p>
            </div>
            <ArrowRight className="w-6 h-6 text-teal-700 dark:text-teal-400 shrink-0" />
          </button>
        </div>

        {onStartSenior && (
          <button
            type="button"
            onClick={onStartSenior}
            className="w-full p-3.5 sm:p-4 rounded-2xl bg-teal-50/80 hover:bg-teal-100/80 dark:bg-teal-950/30 dark:hover:bg-teal-950/60 border border-teal-300 dark:border-teal-800 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-colors cursor-pointer"
          >
            <div className="text-xs sm:text-sm text-slate-800 dark:text-slate-200">
              <strong className="text-teal-900 dark:text-teal-300">Age 60+ Senior Citizen?</strong>{' '}
              Jump straight to guaranteed safe income options (SCSS 8.2% + RBI Bonds 8.05% + Post Office MIS).
            </div>
            <span className="text-xs sm:text-sm font-extrabold text-teal-800 dark:text-teal-300 shrink-0 flex items-center gap-1">
              <span>Start Senior Safe Plan</span>
              <ArrowRight className="w-4 h-4" />
            </span>
          </button>
        )}
      </div>

      {/* Privacy & Zero-Data Guarantee Banner */}
      <section
        aria-labelledby="privacy-guarantee-title"
        className="bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/70 rounded-2xl p-4 sm:p-5 flex items-start gap-3.5"
      >
        <div className="w-10 h-10 rounded-xl bg-emerald-700 text-white flex items-center justify-center shrink-0 mt-0.5">
          <Lock className="w-5 h-5" />
        </div>
        <div className="space-y-1.5">
          <h3
            id="privacy-guarantee-title"
            className="text-sm sm:text-base font-extrabold text-emerald-950 dark:text-emerald-200 m-0"
          >
            100% Private — Everything Stays in Your Browser (Zero Server Storage)
          </h3>
          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed m-0">
            <strong>Nothing stored on our servers:</strong> Your goal numbers, custom interest rates, and Portfolio Ledger FDs/Mutual Funds stay strictly inside your browser (<code className="font-mono text-emerald-800 dark:text-emerald-300">localStorage</code>) and never affect other visitors.
          </p>
          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed m-0">
            <strong>Zero personal details asked:</strong> No account, email, phone number, PAN, Aadhaar, or bank logins — come back and run as many plans as you like safely.
          </p>
        </div>
      </section>
    </div>
  );
};
