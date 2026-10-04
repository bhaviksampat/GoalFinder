import React, { useState } from 'react';
import { StatCard } from '@/components/ui/card-10';
import {
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
  Sparkles,
  Users,
  Bug,
  Server,
  TrendingUp,
  ShieldCheck,
  Percent,
} from 'lucide-react';
import type { RecommendationResult } from '../types';

interface StatCardShowcaseProps {
  result?: RecommendationResult | null;
}

export const StatCardShowcase: React.FC<StatCardShowcaseProps> = ({ result }) => {
  const [refreshKey, setRefreshKey] = useState(0);

  // Sample values that can be animated on refresh
  const [teamMetric, setTeamMetric] = useState(95);
  const [bugMetric, setBugMetric] = useState(12);
  const [uptimeMetric, setUptimeMetric] = useState(99);

  const handleRefresh = () => {
    // Generate slight variations to trigger framer-motion spring re-animations
    setTeamMetric(Math.floor(88 + Math.random() * 11));
    setBugMetric(Math.floor(8 + Math.random() * 8));
    setUptimeMetric(Math.floor(98 + Math.random() * 2));
    setRefreshKey((prev) => prev + 1);
  };

  return (
    <div className="space-y-8 animate-fadeIn" key={refreshKey}>
      {/* Header controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-xs dark:shadow-none">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <Sparkles className="w-4 h-4" />
            </span>
            <h3 className="text-base font-bold text-slate-900 dark:text-white m-0">Animated StatCard Component Gallery</h3>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 m-0">
            Powered by Framer Motion, Tailwind CSS & shadcn UI structure with responsive auto-fit layouts.
          </p>
        </div>

        <button
          onClick={handleRefresh}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white text-xs font-semibold shadow-md shadow-emerald-950 transition-all self-start sm:self-auto cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Re-animate Values</span>
        </button>
      </div>

      {/* 1. Standard Demo Cards */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs uppercase tracking-wider font-bold text-slate-700 dark:text-slate-400">
            Default Stat Cards (demo.tsx)
          </h4>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">Responsive grid (1 col &rarr; 2 cols &rarr; 3 cols)</span>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {/* Example 1: Positive Trend */}
          <StatCard
            title="Team member showed up"
            value={teamMetric}
            change={32}
            changeDescription="last week"
            icon={<ArrowUpRight className="h-4 w-4 text-green-600 dark:text-green-400" />}
          />

          {/* Example 2: Negative Trend */}
          <StatCard
            title="Bugs reported"
            value={bugMetric}
            change={-15}
            changeDescription="last month"
            icon={<ArrowDownRight className="h-4 w-4 text-red-600 dark:text-red-400" />}
          />

          {/* Example 3: Neutral/Slight Positive Trend */}
          <StatCard
            title="Server Uptime"
            value={uptimeMetric}
            change={0.5}
            changeDescription="last 24h"
            icon={<ArrowUpRight className="h-4 w-4 text-green-600 dark:text-green-400" />}
          />
        </div>
      </div>

      {/* 2. Visual Media & Unsplash Stock Images Showcase */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs uppercase tracking-wider font-bold text-slate-700 dark:text-slate-400">
            Rich Cards with Unsplash Stock Images & Context Badges
          </h4>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">High-resolution stock imagery</span>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {/* Card with Team Stock Image */}
          <div className="flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 overflow-hidden shadow-xs dark:shadow-lg hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
            <div className="relative h-32 w-full overflow-hidden">
              <img
                src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=600&q=80"
                alt="Engineering Team Collaboration"
                className="w-full h-full object-cover"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/40 to-transparent" />
              <div className="absolute top-3 left-3 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900/80 backdrop-blur-md text-[11px] font-medium text-emerald-400 border border-slate-700/60">
                <Users className="w-3 h-3" />
                <span>Engineering Squad</span>
              </div>
            </div>
            <div className="p-2 -mt-4 relative">
              <StatCard
                className="border-0 bg-transparent shadow-none p-4"
                title="Sprint Attendance Rate"
                value={96}
                change={28}
                changeDescription="vs previous sprint"
                icon={<ArrowUpRight className="h-4 w-4 text-green-600 dark:text-green-400" />}
              />
            </div>
          </div>

          {/* Card with Code / Bug Tracking Stock Image */}
          <div className="flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 overflow-hidden shadow-xs dark:shadow-lg hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
            <div className="relative h-32 w-full overflow-hidden">
              <img
                src="https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=600&q=80"
                alt="Software Quality and Code Review"
                className="w-full h-full object-cover"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/40 to-transparent" />
              <div className="absolute top-3 left-3 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900/80 backdrop-blur-md text-[11px] font-medium text-teal-400 border border-slate-700/60">
                <Bug className="w-3 h-3" />
                <span>Code Reliability</span>
              </div>
            </div>
            <div className="p-2 -mt-4 relative">
              <StatCard
                className="border-0 bg-transparent shadow-none p-4"
                title="Critical Defect Rate"
                value={8}
                change={-42}
                changeDescription="post-patch release"
                icon={<ArrowDownRight className="h-4 w-4 text-emerald-500 dark:text-emerald-400" />}
              />
            </div>
          </div>

          {/* Card with Datacenter Server Stock Image */}
          <div className="flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 overflow-hidden shadow-xs dark:shadow-lg hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
            <div className="relative h-32 w-full overflow-hidden">
              <img
                src="https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=600&q=80"
                alt="Cloud Server Infrastructure"
                className="w-full h-full object-cover"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/40 to-transparent" />
              <div className="absolute top-3 left-3 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900/80 backdrop-blur-md text-[11px] font-medium text-cyan-400 border border-slate-700/60">
                <Server className="w-3 h-3" />
                <span>Cloud Infrastructure</span>
              </div>
            </div>
            <div className="p-2 -mt-4 relative">
              <StatCard
                className="border-0 bg-transparent shadow-none p-4"
                title="SLA Compliance"
                value={99}
                change={0.8}
                changeDescription="across multi-region clusters"
                icon={<ArrowUpRight className="h-4 w-4 text-green-600 dark:text-green-400" />}
              />
            </div>
          </div>
        </div>
      </div>

      {/* 3. Live GoalFinder Portfolio Stat Cards Integration */}
      {result && (
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <h4 className="text-xs uppercase tracking-wider font-bold text-slate-700 dark:text-slate-400">
              Live GoalFinder Allocation & Yield Metrics
            </h4>
            <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">Active Goal Calculation</span>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <StatCard
              title="Equity Growth Allocation"
              value={Math.round(result.totalEquityPercent)}
              change={result.totalEquityPercent > 40 ? 15 : -10}
              changeDescription="target risk profile"
              icon={<TrendingUp className="h-4 w-4 text-blue-500" />}
            />

            <StatCard
              title="Sovereign / Debt Safety Sleeve"
              value={Math.round(result.totalDebtPercent)}
              change={result.totalDebtPercent >= 50 ? 20 : -5}
              changeDescription="principal protection"
              icon={<ShieldCheck className="h-4 w-4 text-emerald-500" />}
            />

            <StatCard
              title="Blended Annual Expected Return"
              value={Math.round(result.blendedAnnualReturn)}
              change={Number((result.blendedPostTaxReturn - 7.0).toFixed(1))}
              changeDescription="above sovereign baseline"
              icon={<Percent className="h-4 w-4 text-teal-400" />}
            />
          </div>
        </div>
      )}
    </div>
  );
};
export default StatCardShowcase;
