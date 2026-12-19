import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { RecommendationResult } from '../types';

/**
 * Format numbers as readable Indian currency strings for PDF (ASCII safe)
 */
function formatPdfCurrency(amount: number): string {
  if (isNaN(amount) || amount === null || amount === undefined) return 'INR 0';
  if (amount >= 10000000) {
    const cr = amount / 10000000;
    return `INR ${cr % 1 === 0 ? cr.toFixed(0) : cr.toFixed(2)} Cr`;
  }
  if (amount >= 100000) {
    const lk = amount / 100000;
    return `INR ${lk % 1 === 0 ? lk.toFixed(0) : lk.toFixed(2)} Lakh`;
  }
  return `INR ${Math.round(amount).toLocaleString('en-IN')}`;
}

function formatPdfINR(amount: number): string {
  if (isNaN(amount) || amount === null || amount === undefined) return 'INR 0';
  return `INR ${Math.round(amount).toLocaleString('en-IN')}`;
}

function monthsToYearsLabel(months: number): string {
  if (!months || months <= 0) return 'Immediate';
  const yrs = Math.floor(months / 12);
  const remainingMonths = months % 12;
  if (yrs === 0) return `${months} months`;
  if (remainingMonths === 0) return `${yrs} Year${yrs > 1 ? 's' : ''}`;
  return `${yrs} Yr ${remainingMonths} Mo (${months} Months)`;
}

function getGoalLabel(goalType: string): string {
  switch (goalType) {
    case 'EmergencyFund':
      return 'Emergency Buffer Fund';
    case 'ShortPurchase':
      return 'Short-Term Purchase / Vacation';
    case 'MediumGoal':
      return 'Medium-Term Goal (3-5 Years)';
    case 'ChildEducationMarriage':
      return 'Child Education / Marriage';
    case 'HousePurchase':
      return 'Home Down Payment';
    case 'Retirement':
      return 'Retirement Corpus Accumulation';
    case 'GeneralWealth':
      return 'Long-Term Safe Wealth Compounding';
    default:
      return goalType;
  }
}

/**
 * Generates and downloads a clean, beautifully formatted vector PDF report of the portfolio
 */
export async function generatePortfolioPdf(result: RecommendationResult): Promise<void> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;

  // 1. Top Decorative Brand Bar
  doc.setFillColor(16, 185, 129); // Emerald-500
  doc.rect(0, 0, pageWidth, 4.5, 'F');

  doc.setFillColor(13, 148, 136); // Teal-600 accent stripe
  doc.rect(0, 4.5, pageWidth, 1.2, 'F');

  // 2. Header & Document Title
  let currentY = 16;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(15, 23, 42); // Slate-900
  doc.text('GOALFINDER', margin, currentY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139); // Slate-500
  doc.text('Safe-First Portfolio Strategy & SIP Allocation Plan', margin, currentY + 5);

  // Metadata block (Right aligned)
  const todayStr = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Generated: ${todayStr}`, pageWidth - margin, currentY, { align: 'right' });
  doc.text(`Rate Baseline: ${result.ratesQuarterTag}`, pageWidth - margin, currentY + 4.5, { align: 'right' });
  doc.text(`Engine: Verified Govt & Sovereign Model`, pageWidth - margin, currentY + 9, { align: 'right' });

  currentY += 14;
  doc.setDrawColor(226, 232, 240); // Slate-200
  doc.setLineWidth(0.4);
  doc.line(margin, currentY, pageWidth - margin, currentY);

  currentY += 5;

  // 3. Executive Summary KPI Card
  doc.setFillColor(248, 250, 252); // Slate-50
  doc.setDrawColor(203, 213, 225); // Slate-300
  doc.roundedRect(margin, currentY, contentWidth, 34, 2.5, 2.5, 'FD');

  // Inner KPI grid: 4 columns
  const isLumpSum = result.investmentType === 'LumpSum' || result.goal.investmentType === 'LumpSum';
  const isBoth = result.investmentType === 'Both' || result.goal.investmentType === 'Both';
  const kpiY = currentY + 7;
  const colWidth = contentWidth / 4;

  // KPI 1: Required Monthly SIP or Direct Lump Sum
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(5, 150, 105); // Emerald-600
  doc.text(isLumpSum ? 'DIRECT LUMP SUM' : 'REQUIRED MONTHLY SIP', margin + 4, kpiY);
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  doc.text(
    isLumpSum
      ? formatPdfINR(result.directLumpSumInvested ?? result.goal.lumpSumAmount ?? 0)
      : formatPdfINR(result.requiredMonthlySip),
    margin + 4,
    kpiY + 6.5
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text(isLumpSum ? 'One-time portfolio investment' : 'Fully funds target corpus', margin + 4, kpiY + 11);

  // KPI 2: Target Corpus / Projected Value
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    isLumpSum
      ? 'PROJECTED VALUE'
      : result.isInflationAdjusted
      ? 'FUTURE TARGET (INF.)'
      : 'TARGET CORPUS',
    margin + colWidth + 4,
    kpiY
  );
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  doc.text(
    formatPdfCurrency(
      isLumpSum
        ? (result.projectedMaturityCorpus ?? result.lumpSumFutureValue ?? result.targetAmount)
        : result.targetAmount
    ),
    margin + colWidth + 4,
    kpiY + 6.5
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text(
    result.isInflationAdjusted && !isLumpSum && result.todaysValueTargetAmount
      ? `Today: ${formatPdfCurrency(result.todaysValueTargetAmount)} @ ${result.inflationRatePercent}% inf.`
      : `In ${monthsToYearsLabel(result.horizonMonths)}`,
    margin + colWidth + 4,
    kpiY + 11
  );

  // KPI 3: Blended Returns
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text('EXPECTED RETURN', margin + colWidth * 2 + 4, kpiY);
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  doc.text(`~${result.blendedAnnualReturn.toFixed(1)}% p.a.`, margin + colWidth * 2 + 4, kpiY + 6.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(5, 150, 105);
  doc.text(`Post-Tax: ~${result.blendedPostTaxReturn.toFixed(1)}% eff.`, margin + colWidth * 2 + 4, kpiY + 11);

  // KPI 4: Asset Allocation
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text('PORTFOLIO SPLIT', margin + colWidth * 3 + 4, kpiY);
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(`${result.totalEquityPercent}% Eq | ${result.totalDebtPercent}% Debt`, margin + colWidth * 3 + 4, kpiY + 6.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text('Safe-first risk anchor', margin + colWidth * 3 + 4, kpiY + 11);

  // Bottom contextual details line inside KPI card
  doc.setDrawColor(226, 232, 240);
  doc.line(margin + 4, currentY + 22, margin + contentWidth - 4, currentY + 22);

  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  const investmentModeText = isLumpSum ? 'Lump Sum Only' : (isBoth ? 'Both (Lump Sum + SIP)' : 'Monthly SIP');
  const goalText = `Goal: ${getGoalLabel(result.goal.goalType)}  |  Mode: ${investmentModeText}  |  Risk: ${result.goal.riskMode}  |  Tax: ${result.goal.userTaxSlabPercent}% Slab`;
  const savingsText = result.currentSavingsLumpSum > 0 && !isLumpSum
    ? `  |  Current Savings Offset: ${formatPdfCurrency(result.currentSavingsLumpSum)} (grows to ${formatPdfCurrency(result.lumpSumFutureValue)})`
    : '';
  doc.text(goalText + savingsText, margin + 4, currentY + 28);

  currentY += 41;

  // 4. Section: Recommended Instrument Allocation Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(
    isLumpSum
      ? '1. Recommended Instrument Allocation & Lump Sum Schedule'
      : '1. Recommended Instrument Allocation & Monthly SIP Schedule',
    margin,
    currentY
  );

  currentY += 2;

  // Prepare table data
  const tableHeaders = [
    '#',
    'Instrument Name & Strategy',
    isLumpSum ? 'Lump Sum' : (isBoth ? 'SIP / Upfront' : 'Monthly SIP'),
    'Split',
    'Gross Rate',
    'Post-Tax',
    'Section 80C',
    'Lock-in / Liquidity',
  ];

  const tableRows = result.recommendations.map((rec) => {
    let amountDisplay = formatPdfINR(rec.monthlySipAmount);
    if (isLumpSum) {
      amountDisplay = formatPdfINR(rec.lumpSumAmount || 0);
    } else if (isBoth) {
      amountDisplay = `${formatPdfINR(rec.monthlySipAmount)}/mo + ${formatPdfINR(rec.lumpSumAmount || 0)}`;
    }

    return [
      `#${rec.rank}`,
      rec.instrument.name,
      amountDisplay,
      `${rec.allocationPercent}%`,
      `${rec.nominalRate.toFixed(2)}%`,
      `${rec.postTaxRate.toFixed(2)}%`,
      rec.instrument.isSection80CEligible ? 'Eligible (80C)' : 'N/A',
      rec.instrument.lockInMonths > 0 ? `${rec.instrument.lockInMonths} Mo Lock-in` : 'Open / High Liquidity',
    ];
  });

  // Append Total Row
  const totalAmountDisplay = isLumpSum
    ? formatPdfINR(result.directLumpSumInvested ?? result.goal.lumpSumAmount ?? 0)
    : formatPdfINR(result.requiredMonthlySip);

  tableRows.push([
    'TOTAL',
    isLumpSum ? 'Consolidated Direct Lump Sum Allocation' : 'Consolidated Portfolio Monthly SIP',
    totalAmountDisplay,
    '100%',
    `${result.blendedAnnualReturn.toFixed(2)}%`,
    `${result.blendedPostTaxReturn.toFixed(2)}%`,
    '-',
    '-',
  ]);

  autoTable(doc, {
    startY: currentY,
    head: [tableHeaders],
    body: tableRows,
    theme: 'grid',
    margin: { left: margin, right: margin },
    headStyles: {
      fillColor: [15, 23, 42], // Slate-900
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 7.5,
      cellPadding: 2.2,
      halign: 'left',
    },
    bodyStyles: {
      fontSize: 7.2,
      textColor: [30, 41, 59],
      cellPadding: 2,
      lineColor: [226, 232, 240],
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center', fontStyle: 'bold' },
      1: { cellWidth: 52 },
      2: { cellWidth: 26, halign: 'right', fontStyle: 'bold' },
      3: { cellWidth: 14, halign: 'center' },
      4: { cellWidth: 18, halign: 'right' },
      5: { cellWidth: 18, halign: 'right' },
      6: { cellWidth: 20, halign: 'center' },
      7: { cellWidth: 24 },
    },
    didParseCell: (data) => {
      // Highlight totals row
      if (data.row.index === tableRows.length - 1) {
        data.cell.styles.fontStyle = 'bold';
        data.cell.styles.fillColor = [236, 253, 245]; // Emerald-50
        data.cell.styles.textColor = [6, 95, 70]; // Emerald-800
      }
    },
  });

  // Get position after table
  const finalTableY = (doc as any).lastAutoTable.finalY + 8;
  currentY = finalTableY;

  // 5. Section: Strategic Rationale & Fit Highlights
  if (currentY + 50 > pageHeight - 20) {
    doc.addPage();
    currentY = 16;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('2. Instrument Selection & Tax-Optimization Rationale', margin, currentY);

  currentY += 5;

  result.recommendations.forEach((rec) => {
    if (currentY + 16 > pageHeight - 20) {
      doc.addPage();
      currentY = 16;
    }

    doc.setFillColor(241, 245, 249);
    doc.roundedRect(margin, currentY, contentWidth, 12, 1.5, 1.5, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(15, 23, 42);
    doc.text(`#${rec.rank}  ${rec.instrument.name} (${rec.allocationPercent}% allocation • ${formatPdfINR(rec.monthlySipAmount)}/mo)`, margin + 3, currentY + 4.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(71, 85, 105);
    const fitText = rec.fitHighlight || rec.scoreBreakdown?.rationale || rec.instrument.description;
    const splitText = doc.splitTextToSize(fitText, contentWidth - 6);
    doc.text(splitText[0] || fitText, margin + 3, currentY + 9);

    currentY += 15;
  });

  // 6. Section: Actionable Implementation Checklist
  if (currentY + 45 > pageHeight - 20) {
    doc.addPage();
    currentY = 16;
  }

  currentY += 2;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('3. Actionable Investor Implementation Checklist', margin, currentY);

  currentY += 5;

  const checklistItems = [
    {
      step: '1. Account Setup',
      desc: 'Open eligible small-savings accounts (Post Office or Bank branches for PPF/SSY) and active Mutual Fund KYC.',
    },
    {
      step: '2. SIP Automation',
      desc: 'Set up standing instructions / NACH mandate for the 1st to 5th of each month to align with compounding cycles.',
    },
    {
      step: '3. Tax Claims (80C)',
      desc: `Save deposit receipts for Section 80C tax deductions under your ${result.goal.taxRegime} Tax Regime filing.`,
    },
    {
      step: '4. Quarterly Review',
      desc: `Monitor sovereign interest rates quarterly (Next review: Q3/Q4 reset following ${result.ratesQuarterTag}).`,
    },
  ];

  checklistItems.forEach((item) => {
    if (currentY + 12 > pageHeight - 20) {
      doc.addPage();
      currentY = 16;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(5, 150, 105); // Emerald-600
    doc.text(item.step, margin, currentY + 3);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(51, 65, 85);
    doc.text(`— ${item.desc}`, margin + 34, currentY + 3);

    currentY += 6.5;
  });

  // 7. Footer & Regulatory Disclaimer on all pages
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);

    // Bottom divider
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.line(margin, pageHeight - 12, pageWidth - margin, pageHeight - 12);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(148, 163, 184); // Slate-400
    doc.text(
      'GoalFinder • Deterministic Safe-First Financial Optimization Engine • Generated for personal planning purposes only.',
      margin,
      pageHeight - 8
    );
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - margin, pageHeight - 8, { align: 'right' });
  }

  // 8. Download the PDF directly
  const safeGoalName = result.goal.goalType.replace(/[^a-zA-Z0-9]/g, '_');
  const fileName = `GoalFinder_Plan_${safeGoalName}_${todayStr.replace(/\s+/g, '_')}.pdf`;
  doc.save(fileName);
}
