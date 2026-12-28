import type {
  CreateInvestmentRequest,
  GoalType,
  InvestmentCategorySlice,
  InvestmentDashboard,
  InvestmentGoalSlice,
  InvestmentMaturityTimelineItem,
  InvestmentStatus,
  InvestmentUserSlice,
  RateItemDto,
  UpdateInvestmentRequest,
  UserInvestment,
} from '../types';

export const LOCAL_INVESTMENTS_KEY = 'goalfinder_portfolio_ledger_v1';

export interface StoredInvestmentRecord extends CreateInvestmentRequest {
  id: string;
  createdAt: string;
  updatedAt: string;
}

const GOAL_NAME_MAP: Record<GoalType, string> = {
  EmergencyFund: 'Emergency Fund',
  ShortPurchase: 'Short Purchase (< 3 yrs)',
  MediumGoal: 'Medium Goal (3–7 yrs)',
  ChildEducationMarriage: 'Child Education / Marriage',
  HousePurchase: 'House Purchase',
  Retirement: 'Retirement Corpus',
  GeneralWealth: 'General Wealth Creation',
};

const CATEGORY_NAME_MAP: Record<string, string> = {
  GovernmentSavings: 'Government / Small Savings',
  BankDeposits: 'Bank Term Deposits',
  DebtMutualFunds: 'Debt Mutual Funds',
  EquityGrowth: 'Equity Mutual Funds (Index & Large)',
  EquityMidSmallCap: 'Equity Mutual Funds (Mid / Small Cap)',
  HybridFunds: 'Hybrid Mutual Funds',
  Gold: 'Gold & Precious Metals',
  Alternates: 'Alternates & Real Estate',
  Stocks: 'Stocks',
  MutualFunds: 'Mutual Funds',
  PhysicalGold: 'Physical Gold',
};

const FALLBACK_INSTRUMENT_META: Record<string, { name: string; category: string; ratePercent: number }> = {
  PPF: { name: 'Public Provident Fund (PPF)', category: 'GovernmentSavings', ratePercent: 7.1 },
  EPF_VPF: { name: 'EPF / VPF', category: 'GovernmentSavings', ratePercent: 8.25 },
  SukanyaSamriddhi: { name: 'Sukanya Samriddhi Yojana (SSY)', category: 'GovernmentSavings', ratePercent: 8.2 },
  SCSS: { name: 'Senior Citizens Savings Scheme (SCSS)', category: 'GovernmentSavings', ratePercent: 8.2 },
  RBI_FloatingRateBond: { name: 'RBI Floating Rate Savings Bond (7-Yr FRSB)', category: 'GovernmentSavings', ratePercent: 8.05 },
  NPS_Tier1_80CCD2: { name: 'Corporate NPS Tier-I (Sec 80CCD(2))', category: 'HybridFunds', ratePercent: 10.0 },
  BankFD: { name: 'Bank Fixed Deposit (1–5 Yrs)', category: 'BankDeposits', ratePercent: 7.0 },
  LiquidFund: { name: 'Liquid Mutual Fund', category: 'DebtMutualFunds', ratePercent: 6.6 },
  IndexFund_Nifty500: { name: 'Nifty 500 Index Fund', category: 'EquityGrowth', ratePercent: 12.0 },
  PhysicalGold: { name: 'Physical Gold', category: 'PhysicalGold', ratePercent: 9.0 },
};

function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function loadLocalInvestmentRecords(): StoredInvestmentRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_INVESTMENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalInvestmentRecords(records: StoredInvestmentRecord[]): void {
  try {
    localStorage.setItem(LOCAL_INVESTMENTS_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota or private-mode restriction cleanly
  }
}

export function createLocalInvestment(req: CreateInvestmentRequest): StoredInvestmentRecord {
  const now = new Date().toISOString();
  const next: StoredInvestmentRecord = {
    ...req,
    userName: req.userName.trim(),
    platform: (req.platform || '').trim(),
    notes: (req.notes || '').trim(),
    status: req.status || 'Active',
    id: generateUuid(),
    createdAt: now,
    updatedAt: now,
  };
  const all = loadLocalInvestmentRecords();
  all.unshift(next);
  saveLocalInvestmentRecords(all);
  return next;
}

export function updateLocalInvestment(id: string, req: UpdateInvestmentRequest): StoredInvestmentRecord | null {
  const all = loadLocalInvestmentRecords();
  const idx = all.findIndex((r) => r.id === id);
  if (idx === -1) return null;

  const updated: StoredInvestmentRecord = {
    ...all[idx],
    ...req,
    userName: req.userName.trim(),
    platform: (req.platform || '').trim(),
    notes: (req.notes || '').trim(),
    id,
    updatedAt: new Date().toISOString(),
  };
  all[idx] = updated;
  saveLocalInvestmentRecords(all);
  return updated;
}

export function deleteLocalInvestment(id: string): void {
  const filtered = loadLocalInvestmentRecords().filter((r) => r.id !== id);
  saveLocalInvestmentRecords(filtered);
}

export function loadSampleDemoInvestments(): StoredInvestmentRecord[] {
  const now = new Date().toISOString();
  const yearAgo = new Date(Date.now() - 400 * 86400000).toISOString().slice(0, 10);
  const twoYearsOut = new Date(Date.now() + 300 * 86400000).toISOString().slice(0, 10);
  const sample: StoredInvestmentRecord[] = [
    {
      id: generateUuid(),
      userName: 'Self',
      instrumentType: 'BankFD',
      platform: 'HDFC Bank',
      investedAmount: 300000,
      startDate: yearAgo,
      maturityDate: twoYearsOut,
      goalTag: 'EmergencyFund',
      notes: 'Sample emergency FD',
      status: 'Active',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: generateUuid(),
      userName: 'Self',
      instrumentType: 'LiquidFund',
      platform: 'Kuvera / Direct AMC',
      investedAmount: 150000,
      startDate: yearAgo,
      goalTag: 'EmergencyFund',
      notes: 'Sample instant liquid buffer',
      status: 'Active',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: generateUuid(),
      userName: 'Self',
      instrumentType: 'PPF',
      platform: 'Post Office / SBI',
      investedAmount: 450000,
      startDate: '2021-04-01',
      maturityDate: '2036-04-01',
      goalTag: 'Retirement',
      notes: 'Do not break — long-term EEE core',
      status: 'Active',
      createdAt: now,
      updatedAt: now,
    },
  ];
  saveLocalInvestmentRecords(sample);
  return sample;
}

export function exportInvestmentsJson(): string {
  return JSON.stringify(loadLocalInvestmentRecords(), null, 2);
}

export function importInvestmentsJson(jsonText: string): number {
  const parsed = JSON.parse(jsonText);
  if (!Array.isArray(parsed)) {
    throw new Error('Backup JSON must be an array of investment holdings.');
  }
  const normalized: StoredInvestmentRecord[] = parsed
    .filter((item) => item && typeof item === 'object' && item.userName && item.instrumentType)
    .map((item) => ({
      id: typeof item.id === 'string' && item.id ? item.id : generateUuid(),
      userName: String(item.userName).trim(),
      instrumentType: String(item.instrumentType),
      platform: String(item.platform || ''),
      investedAmount: Number(item.investedAmount) || 0,
      monthlySipAmount: item.monthlySipAmount != null ? Number(item.monthlySipAmount) : null,
      quantityInGrams: item.quantityInGrams != null ? Number(item.quantityInGrams) : null,
      currentPricePerGram: item.currentPricePerGram != null ? Number(item.currentPricePerGram) : null,
      startDate: String(item.startDate || new Date().toISOString().slice(0, 10)),
      maturityDate: item.maturityDate ? String(item.maturityDate) : null,
      goalTag: (item.goalTag as GoalType) || 'GeneralWealth',
      notes: String(item.notes || ''),
      status: (item.status as InvestmentStatus) || 'Active',
      createdAt: String(item.createdAt || new Date().toISOString()),
      updatedAt: String(item.updatedAt || new Date().toISOString()),
    }));

  saveLocalInvestmentRecords(normalized);
  return normalized.length;
}

function mapRecordToUserInvestment(
  rec: StoredInvestmentRecord,
  ratesMap: Map<string, RateItemDto>
): UserInvestment {
  const rateInfo = ratesMap.get(rec.instrumentType);
  const fallback = FALLBACK_INSTRUMENT_META[rec.instrumentType];
  const ratePercent = rateInfo?.ratePercent ?? fallback?.ratePercent ?? 7.0;
  const instrumentName = rateInfo?.name ?? fallback?.name ?? rec.instrumentType;
  const category = rateInfo?.category ?? fallback?.category ?? 'GovernmentSavings';
  const categoryName = CATEGORY_NAME_MAP[category] || category;

  let daysUntilMaturity: number | null = null;
  let urgency: UserInvestment['maturityUrgency'] = 'NoMaturityDate';

  if (rec.status === 'Matured') {
    urgency = 'Matured';
  } else if (rec.status === 'Broken') {
    urgency = 'Broken';
  } else if (rec.maturityDate) {
    const matDate = new Date(rec.maturityDate);
    const today = new Date();
    matDate.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);
    daysUntilMaturity = Math.round((matDate.getTime() - today.getTime()) / 86400000);
    if (daysUntilMaturity <= 0) urgency = 'Matured';
    else if (daysUntilMaturity <= 365) urgency = 'UrgentUnder1Year';
    else if (daysUntilMaturity <= 365 * 3) urgency = 'MediumTerm';
    else urgency = 'LongTerm';
  }

  let estimatedCurrentValue = rec.investedAmount;
  if (
    rec.instrumentType === 'PhysicalGold' &&
    rec.quantityInGrams &&
    rec.quantityInGrams > 0 &&
    rec.currentPricePerGram &&
    rec.currentPricePerGram > 0
  ) {
    estimatedCurrentValue = Math.round(rec.quantityInGrams * rec.currentPricePerGram);
  } else {
    const startMs = new Date(rec.startDate).getTime();
    const daysElapsed = Math.max(0, (Date.now() - startMs) / 86400000);
    const yearsElapsed = daysElapsed / 365.25;
    if (yearsElapsed > 0.05 && ratePercent > 0) {
      if (rec.monthlySipAmount && rec.monthlySipAmount > 0) {
        const monthsElapsed = Math.round(yearsElapsed * 12);
        if (monthsElapsed > 0) {
          const r = ratePercent / 100 / 12;
          const factor = ((Math.pow(1 + r, monthsElapsed) - 1) / r) * (1 + r);
          estimatedCurrentValue = Math.round(rec.monthlySipAmount * factor);
        }
      } else {
        estimatedCurrentValue = Math.round(
          rec.investedAmount * Math.pow(1 + ratePercent / 100, yearsElapsed)
        );
      }
    }
  }

  return {
    id: rec.id,
    userName: rec.userName,
    instrumentType: rec.instrumentType,
    instrumentName,
    category,
    categoryName,
    platform: rec.platform || '',
    investedAmount: rec.investedAmount,
    monthlySipAmount: rec.monthlySipAmount ?? null,
    quantityInGrams: rec.quantityInGrams ?? null,
    currentPricePerGram: rec.currentPricePerGram ?? null,
    startDate: rec.startDate,
    maturityDate: rec.maturityDate ?? null,
    goalTag: rec.goalTag,
    goalName: GOAL_NAME_MAP[rec.goalTag] || rec.goalTag,
    notes: rec.notes || '',
    status: rec.status || 'Active',
    createdAt: rec.createdAt,
    updatedAt: rec.updatedAt,
    daysUntilMaturity,
    maturityUrgency: urgency,
    estimatedCurrentValue,
    estimatedGainLoss: estimatedCurrentValue - rec.investedAmount,
    estimatedRatePercent: ratePercent,
  };
}

export function queryLocalInvestmentsAndDashboard(
  rates: RateItemDto[],
  filter?: { user?: string; goal?: string; status?: string }
): { investments: UserInvestment[]; dashboard: InvestmentDashboard } {
  const ratesMap = new Map<string, RateItemDto>();
  for (const r of rates) {
    ratesMap.set(r.instrumentId, r);
  }

  const allMapped = loadLocalInvestmentRecords().map((r) => mapRecordToUserInvestment(r, ratesMap));

  // Dashboard aggregates over Active holdings
  const active = allMapped.filter((i) => i.status === 'Active');
  const totalInvested = active.reduce((s, x) => s + x.investedAmount, 0);
  const totalEstimatedValue = active.reduce((s, x) => s + x.estimatedCurrentValue, 0);
  const totalMonthlySip = active.reduce((s, x) => s + (x.monthlySipAmount || 0), 0);
  const maturingWithin1YearCount = active.filter((i) => i.maturityUrgency === 'UrgentUnder1Year').length;
  const uniqueUsersCount = new Set(active.map((i) => i.userName.trim().toLowerCase())).size;

  const byGoalMap = new Map<GoalType, UserInvestment[]>();
  const byCategoryMap = new Map<string, UserInvestment[]>();
  const byUserMap = new Map<string, UserInvestment[]>();

  for (const item of active) {
    byGoalMap.set(item.goalTag, [...(byGoalMap.get(item.goalTag) || []), item]);
    byCategoryMap.set(item.category, [...(byCategoryMap.get(item.category) || []), item]);
    const userKey = item.userName.trim();
    byUserMap.set(userKey, [...(byUserMap.get(userKey) || []), item]);
  }

  const byGoal: InvestmentGoalSlice[] = Array.from(byGoalMap.entries())
    .map(([goalTag, items]) => {
      const sum = items.reduce((s, x) => s + x.investedAmount, 0);
      return {
        goalTag,
        goalName: GOAL_NAME_MAP[goalTag] || goalTag,
        totalInvested: sum,
        percentage: totalInvested > 0 ? Math.round((sum / totalInvested) * 1000) / 10 : 0,
        count: items.length,
      };
    })
    .sort((a, b) => b.totalInvested - a.totalInvested);

  const byCategory: InvestmentCategorySlice[] = Array.from(byCategoryMap.entries())
    .map(([category, items]) => {
      const sum = items.reduce((s, x) => s + x.investedAmount, 0);
      return {
        category,
        categoryName: CATEGORY_NAME_MAP[category] || category,
        totalInvested: sum,
        percentage: totalInvested > 0 ? Math.round((sum / totalInvested) * 1000) / 10 : 0,
        count: items.length,
      };
    })
    .sort((a, b) => b.totalInvested - a.totalInvested);

  const byUser: InvestmentUserSlice[] = Array.from(byUserMap.entries()).map(([userName, items]) => {
    const goalSums = new Map<GoalType, number>();
    for (const it of items) {
      goalSums.set(it.goalTag, (goalSums.get(it.goalTag) || 0) + it.investedAmount);
    }
    const topGoal = Array.from(goalSums.entries()).sort((a, b) => b[1] - a[1])[0]?.[0];
    return {
      userName,
      totalInvested: items.reduce((s, x) => s + x.investedAmount, 0),
      totalEstimatedValue: items.reduce((s, x) => s + x.estimatedCurrentValue, 0),
      investmentCount: items.length,
      topGoalName: topGoal ? GOAL_NAME_MAP[topGoal] || topGoal : 'General Wealth',
    };
  });

  const maturityTimeline: InvestmentMaturityTimelineItem[] = active
    .filter((i) => i.maturityDate)
    .sort((a, b) => (a.daysUntilMaturity ?? 99999) - (b.daysUntilMaturity ?? 99999))
    .map((i) => ({
      id: i.id,
      userName: i.userName,
      instrumentName: i.instrumentName,
      platform: i.platform,
      goalName: i.goalName,
      investedAmount: i.investedAmount,
      quantityInGrams: i.quantityInGrams,
      currentPricePerGram: i.currentPricePerGram,
      startDate: i.startDate,
      maturityDate: i.maturityDate,
      daysRemaining: i.daysUntilMaturity,
      urgency: i.maturityUrgency,
      notes: i.notes,
    }));

  const filtered = allMapped
    .filter((i) => !filter?.user || filter.user === 'All' || i.userName.toLowerCase() === filter.user.toLowerCase())
    .filter((i) => !filter?.goal || filter.goal === 'All' || i.goalTag === filter.goal)
    .filter((i) => !filter?.status || filter.status === 'All' || i.status === filter.status)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return {
    investments: filtered,
    dashboard: {
      totalInvested,
      totalEstimatedValue,
      totalMonthlySip,
      totalActiveInvestments: active.length,
      maturingWithin1YearCount,
      uniqueUsersCount,
      byGoal,
      byCategory,
      byUser,
      maturityTimeline,
    },
  };
}

export function getBreakAdvisorHoldingsPayload(): CreateInvestmentRequest[] {
  return loadLocalInvestmentRecords().map(({ id: _id, createdAt: _c, updatedAt: _u, ...rest }) => rest);
}
