import React, { useState } from 'react';
import type { RecommendationResult } from '../types';
import { generatePortfolioPdf } from '../utils/pdfGenerator';
import { formatLakhsCrores, monthsToYearsLabel, formatINR } from '../utils/formatters';
import {
  FileText,
  Download,
  CheckCircle2,
  PieChart,
  ShieldCheck,
  Calendar,
  Sparkles,
  Loader2,
  FileCheck,
} from 'lucide-react';

interface PdfExportGuideProps {
  result: RecommendationResult;
}

export const PdfExportGuide: React.FC<PdfExportGuideProps> = ({ result }) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  const handleDownload = async () => {
    try {
      setIsGenerating(true);
      await generatePortfolioPdf(result);
      setDownloaded(true);
      setTimeout(() => setDownloaded(false), 4000);
    } catch (err) {
      console.error('Failed to generate PDF:', err);
      alert('Could not generate PDF. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="bg-gradient-to-br from-white via-slate-50 to-slate-100 dark:from-slate-900 dark:via-slate-900 dark:to-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-md dark:shadow-xl relative overflow-hidden transition-all hover:border-slate-300 dark:hover:border-slate-700">
      {/* Background glow decoration */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />

      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 relative z-10">
        {/* Left Column: Visual Guide Depicting Result */}
        <div className="space-y-3 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-800/80 text-[11px] font-semibold text-emerald-800 dark:text-emerald-400">
              <FileCheck className="w-3.5 h-3.5" />
              <span>Official Executive Summary Report</span>
            </span>
            <span className="text-[11px] text-slate-500">• Vector A4 Printable PDF</span>
          </div>

          <div>
            <h3 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white m-0">
              Export Complete Financial Plan to PDF
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 m-0">
              Generate a formatted, print-ready document containing your deterministic asset allocation, 
              SIP schedule, sovereign interest rates, and investor implementation checklist.
            </p>
          </div>

          {/* Visual depiction of what is included in the PDF */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
            <div className="bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 p-2.5 rounded-xl shadow-xs">
              <div className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <FileText className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                Target Corpus
              </div>
              <div className="text-xs font-bold text-slate-900 dark:text-white mt-1">
                {formatLakhsCrores(result.targetAmount)}
              </div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400">
                {monthsToYearsLabel(result.horizonMonths)}
              </div>
            </div>

            <div className="bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 p-2.5 rounded-xl shadow-xs">
              <div className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <Calendar className="w-3 h-3 text-teal-600 dark:text-teal-400" />
                Monthly SIP
              </div>
              <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                {formatINR(result.requiredMonthlySip)}
              </div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400">
                / month split
              </div>
            </div>

            <div className="bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 p-2.5 rounded-xl shadow-xs">
              <div className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <PieChart className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                Asset Split
              </div>
              <div className="text-xs font-bold text-slate-900 dark:text-white mt-1">
                {result.totalEquityPercent}% / {result.totalDebtPercent}%
              </div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400">
                Equity vs Debt
              </div>
            </div>

            <div className="bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 p-2.5 rounded-xl shadow-xs">
              <div className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-cyan-600 dark:text-cyan-400" />
                Selected Assets
              </div>
              <div className="text-xs font-bold text-slate-900 dark:text-white mt-1">
                {result.recommendations.length} Instruments
              </div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400">
                {result.ratesQuarterTag}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Download Card & Trigger */}
        <div className="flex flex-col sm:flex-row lg:flex-col items-center gap-3 w-full lg:w-auto shrink-0">
          <button
            onClick={handleDownload}
            disabled={isGenerating}
            className={`w-full sm:w-auto px-5 py-3 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2.5 transition-all shadow-lg cursor-pointer ${
              downloaded
                ? 'bg-emerald-600 text-white shadow-emerald-900/40 ring-2 ring-emerald-400'
                : 'bg-gradient-to-r from-emerald-600 via-teal-500 to-emerald-600 hover:from-emerald-500 hover:to-teal-400 text-white shadow-emerald-600/20 active:scale-95'
            } disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-white" />
                <span>Generating PDF Report...</span>
              </>
            ) : downloaded ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-white" />
                <span>PDF Downloaded Successfully!</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4 text-white" />
                <span>Download Official PDF Report</span>
              </>
            )}
          </button>

          <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-emerald-600 dark:text-emerald-400 inline" />
            <span>Instant vector PDF download • Ready to print or share</span>
          </p>
        </div>
      </div>
    </div>
  );
};
export default PdfExportGuide;
