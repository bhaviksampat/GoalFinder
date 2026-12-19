import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { RecommendationResult } from '../types';

const { mockDoc, autoTableMock } = vi.hoisted(() => {
  const doc = {
    internal: { pageSize: { getWidth: () => 210, getHeight: () => 297 } },
    setFillColor: vi.fn(),
    rect: vi.fn(),
    setFont: vi.fn(),
    setFontSize: vi.fn(),
    setTextColor: vi.fn(),
    text: vi.fn(),
    setDrawColor: vi.fn(),
    setLineWidth: vi.fn(),
    line: vi.fn(),
    roundedRect: vi.fn(),
    splitTextToSize: vi.fn((text: string) => [text]),
    addPage: vi.fn(),
    setPage: vi.fn(),
    getNumberOfPages: vi.fn(() => 1),
    save: vi.fn(),
    lastAutoTable: { finalY: 140 },
  };
  const tableMock = vi.fn(() => {
    doc.lastAutoTable = { finalY: 140 };
  });
  return { mockDoc: doc, autoTableMock: tableMock };
});

vi.mock('jspdf', () => ({
  default: function MockJsPDF() {
    return mockDoc;
  },
}));

vi.mock('jspdf-autotable', () => ({
  default: autoTableMock,
}));

import { generatePortfolioPdf } from '../utils/pdfGenerator';

function createSampleResult(investmentType: 'Sip' | 'LumpSum' | 'Both'): RecommendationResult {
  return {
    goal: {
      goalType: 'ChildEducationMarriage',
      investmentType,
      lumpSumAmount: investmentType === 'Sip' ? 0 : 200000,
      targetAmount: 2500000,
      adjustForInflation: true,
      inflationRatePercent: 6,
      horizonMonths: 144,
      riskMode: 'Balanced',
      taxRegime: 'Old',
      userTaxSlabPercent: 20,
      currentSavings: 0,
      hasDaughterUnder10: true,
      isSeniorCitizen: false,
      isSalaried: true,
    },
    targetAmount: 5000000,
    isInflationAdjusted: true,
    inflationRatePercent: 6,
    todaysValueTargetAmount: 2500000,
    horizonMonths: 144,
    investmentType,
    directLumpSumInvested: investmentType === 'Sip' ? 0 : 200000,
    projectedMaturityCorpus: 5100000,
    currentSavingsLumpSum: 0,
    lumpSumFutureValue: 0,
    netTargetAmount: 5000000,
    requiredMonthlySip: investmentType === 'LumpSum' ? 0 : 12500,
    blendedAnnualReturn: 10.5,
    blendedPostTaxReturn: 9.8,
    totalEquityPercent: 40,
    totalDebtPercent: 60,
    ratesQuarterTag: 'Jul–Sep 2026',
    ratesLastVerified: 'Test Freshness',
    disclaimer: 'Educational disclaimer',
    recommendations: [
      {
        rank: 1,
        nominalRate: 8.2,
        postTaxRate: 8.2,
        monthlySipAmount: investmentType === 'LumpSum' ? 0 : 7500,
        lumpSumAmount: investmentType === 'Sip' ? 0 : 120000,
        allocationPercent: 60,
        fitHighlight: 'Top EEE sovereign pick',
        instrument: {
          id: 'SukanyaSamriddhi',
          name: 'Sukanya Samriddhi Yojana (SSY)',
          category: 'GovernmentSavings',
          riskTier: 'Tier0_Guaranteed',
          lockInMonths: 252,
          isSection80CEligible: true,
          minMonthlyInvestment: 250,
          description: 'Sovereign scheme',
          taxNotes: 'EEE',
          liquidityNotes: 'Partial at 18',
          requiresDaughterUnder10: true,
          requiresSeniorCitizen: false,
          requiresSalaried: false,
        },
        scoreBreakdown: {
          safetyScore: 100,
          liquidityScore: 70,
          nominalReturn: 8.2,
          postTaxReturn: 8.2,
          returnScore: 95,
          goalFitBonus: 20,
          finalScore: 90,
          weightSafety: 0.4,
          weightLiquidity: 0.25,
          weightReturn: 0.2,
          weightGoalFit: 0.15,
          rationale: 'High safety + tax-free',
          taxRationale: '100% EEE',
        },
      },
    ],
  };
}

describe('generatePortfolioPdf', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('generates and saves a PDF report for SIP, LumpSum, and Both modes', async () => {
    await generatePortfolioPdf(createSampleResult('Sip'));
    expect(autoTableMock).toHaveBeenCalledTimes(1);
    expect(mockDoc.save).toHaveBeenCalledWith(expect.stringMatching(/^GoalFinder_Plan_ChildEducationMarriage_.*\.pdf$/));

    vi.clearAllMocks();
    await generatePortfolioPdf(createSampleResult('LumpSum'));
    expect(autoTableMock).toHaveBeenCalledTimes(1);
    expect(mockDoc.save).toHaveBeenCalledTimes(1);

    vi.clearAllMocks();
    await generatePortfolioPdf(createSampleResult('Both'));
    expect(autoTableMock).toHaveBeenCalledTimes(1);
    expect(mockDoc.save).toHaveBeenCalledTimes(1);
  });
});
