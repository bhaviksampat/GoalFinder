export type GoalType =
  | 'EmergencyFund'
  | 'ShortPurchase'
  | 'MediumGoal'
  | 'ChildEducationMarriage'
  | 'HousePurchase'
  | 'Retirement'
  | 'GeneralWealth';

export type RiskTier =
  | 'Tier0_Guaranteed'
  | 'Tier1_Low'
  | 'Tier2_Moderate'
  | 'Tier3_High';

export type RiskMode = 'Safe' | 'Balanced' | 'Growth' | 'SafePlusGrowth';

export type TaxRegime = 'New' | 'Old';

export type InstrumentCategory =
  | 'GovernmentSavings'
  | 'BankDeposits'
  | 'DebtMutualFunds'
  | 'EquityGrowth'
  | 'EquityMidSmallCap'
  | 'HybridFunds'
  | 'Gold'
  | 'Alternates'
  | 'Stocks'
  | 'MutualFunds'
  | 'PhysicalGold';

export interface GoalPreset {
  type: GoalType;
  title: string;
  description: string;
  defaultHorizonMonths: number;
  minHorizonMonths: number;
  maxHorizonMonths: number;
  liquidityNeed: string;
  notes: string;
  allowsGrowth: boolean;
}

export interface Instrument {
  id: string;
  name: string;
  category: InstrumentCategory;
  riskTier: RiskTier;
  lockInMonths: number;
  partialWithdrawalMonths?: number;
  isSection80CEligible: boolean;
  maxMonthlyInvestment?: number;
  minMonthlyInvestment: number;
  description: string;
  taxNotes: string;
  liquidityNotes: string;
  requiresDaughterUnder10: boolean;
  requiresSeniorCitizen: boolean;
  requiresSalaried: boolean;
}

export interface ScoreBreakdown {
  safetyScore: number;
  liquidityScore: number;
  nominalReturn: number;
  postTaxReturn: number;
  returnScore: number;
  goalFitBonus: number;
  finalScore: number;
  weightSafety: number;
  weightLiquidity: number;
  weightReturn: number;
  weightGoalFit: number;
  rationale: string;
  taxRationale: string;
}

export interface InstrumentRecommendation {
  rank: number;
  instrument: Instrument;
  nominalRate: number;
  postTaxRate: number;
  monthlySipAmount: number;
  lumpSumAmount?: number;
  lumpSumFutureValue?: number;
  allocationPercent: number;
  isSelected?: boolean;
  scoreBreakdown: ScoreBreakdown;
  fitHighlight: string;
}

export interface GoalContext {
  goalType: GoalType;
  investmentType?: 'Sip' | 'LumpSum' | 'Both';
  lumpSumAmount?: number;
  targetAmount: number;
  adjustForInflation?: boolean;
  inflationRatePercent?: number;
  horizonMonths: number;
  targetDate?: string;
  riskMode: RiskMode;
  desiredEquityPercent?: number;
  taxRegime: TaxRegime;
  userTaxSlabPercent: number;
  currentSavings: number;
  hasDaughterUnder10: boolean;
  childCurrentAge?: number;
  isSeniorCitizen: boolean;
  isSalaried: boolean;
  hasNoSpecificGoal?: boolean;
  hasEmergencyReserve?: boolean;
  monthlySurplusAmount?: number;
  inferredScenario?: 'conservative' | 'recommended' | 'relaxed';
  selectedInstrumentIds?: string[];
  customRates?: RateItemUpdate[];
}

export interface SurplusProjectionPoint {
  months: number;
  years: number;
  totalContributed: number;
  projectedCorpus: number;
  projectedCorpusPostTax: number;
}


export interface RecommendationResult {
  goal: GoalContext;
  targetAmount: number;
  isSurplusFirstMode?: boolean;
  monthlySurplusInvested?: number;
  surplusProjections?: SurplusProjectionPoint[];
  advisoryNote?: string;
  isInflationAdjusted?: boolean;
  inflationRatePercent?: number;
  todaysValueTargetAmount?: number;
  inflationImpactAmount?: number;
  horizonMonths: number;
  investmentType?: 'Sip' | 'LumpSum' | 'Both';
  directLumpSumInvested?: number;
  projectedMaturityCorpus?: number;
  currentSavingsLumpSum: number;
  lumpSumFutureValue: number;
  netTargetAmount: number;
  requiredMonthlySip: number;
  blendedAnnualReturn: number;
  blendedPostTaxReturn: number;
  totalEquityPercent: number;
  totalDebtPercent: number;
  recommendations: InstrumentRecommendation[];
  rankedPool?: InstrumentRecommendation[];
  ratesQuarterTag: string;
  ratesLastVerified: string;
  disclaimer: string;
}

export type RateOrigin = 'Default' | 'Live' | 'Manual';

export interface RateItemDto {
  instrumentId: string;
  name: string;
  category: string;
  ratePercent: number;
  compounding: string;
  source: string;
  quarterTag: string;
  lockInMonths: number;
  is80CEligible: boolean;
  riskTier: string;
  taxTreatment: string;
  origin?: RateOrigin;
  lastSyncedAt?: string | null;
  originNote?: string | null;
}

export interface RatesResponse {
  quarterTag: string;
  freshnessInfo: string;
  rates: RateItemDto[];
}

export interface RateItemUpdate {
  instrumentId: string;
  ratePercent: number;
  compounding: string;
  source: string;
  origin?: RateOrigin;
  lastSyncedAt?: string | null;
  originNote?: string | null;
}

export interface SaveRatesConfigurationRequest {
  quarterTag: string;
  freshnessInfo: string;
  rates: RateItemUpdate[];
}

export interface SyncLiveRatesResponse {
  liveCount: number;
  defaultFallbackCount: number;
  failedLiveCount: number;
  syncedAt: string;
  quarterTag: string;
  freshnessInfo: string;
  rates: RateItemDto[];
}

export interface LiveGoldPriceResponse {
  isLive: boolean;
  origin: 'Live' | 'Default';
  price24KPerGram: number;
  price22KPerGram: number;
  price18KPerGram: number;
  spotUsdPerOunce?: number | null;
  usdToInrRate?: number | null;
  source: string;
  originNote: string;
  fetchedAt?: string | null;
}

export interface ScenarioRequest {
  goalType: GoalType;
  targetAmount: number;
  adjustForInflation?: boolean;
  inflationRatePercent?: number;
  taxRegime: TaxRegime;
  userTaxSlabPercent: number;
  currentSavings?: number;
  hasDaughterUnder10?: boolean;
  childCurrentAge?: number;
  isSeniorCitizen?: boolean;
  isSalaried?: boolean;
  customRates?: RateItemUpdate[];
}

export interface ScenarioResult {
  scenarioKey: 'conservative' | 'recommended' | 'relaxed';
  label: string;
  description: string;
  horizonMonths: number;
  riskMode: RiskMode;
  requiredMonthlySip: number;
  todaysValueTargetAmount?: number;
  effectiveFutureTargetAmount?: number;
  blendedAnnualReturn: number;
  blendedPostTaxReturn: number;
  totalEquityPercent: number;
  totalDebtPercent: number;
  topInstruments: string[];
}

export interface ScenarioComparisonResponse {
  scenarios: ScenarioResult[];
  inferredGoalGuidance: string;
  targetAmount: number;
  goalType: GoalType;
}

export type InvestmentStatus = 'Active' | 'Matured' | 'Broken' | 'Paused';

export interface UserInvestment {
  id: string;
  userName: string;
  instrumentType: string;
  instrumentName: string;
  category: string;
  categoryName: string;
  platform: string;
  investedAmount: number;
  monthlySipAmount?: number | null;
  quantityInGrams?: number | null;
  currentPricePerGram?: number | null;
  startDate: string;
  maturityDate?: string | null;
  goalTag: GoalType;
  goalName: string;
  notes: string;
  status: InvestmentStatus;
  createdAt: string;
  updatedAt: string;
  daysUntilMaturity?: number | null;
  maturityUrgency: 'UrgentUnder1Year' | 'MediumTerm' | 'LongTerm' | 'Matured' | 'Broken' | 'NoMaturityDate';
  estimatedCurrentValue: number;
  estimatedGainLoss: number;
  estimatedRatePercent: number;
}

export interface CreateInvestmentRequest {
  userName: string;
  instrumentType: string;
  platform: string;
  investedAmount: number;
  monthlySipAmount?: number | null;
  quantityInGrams?: number | null;
  currentPricePerGram?: number | null;
  startDate: string;
  maturityDate?: string | null;
  goalTag: GoalType;
  notes?: string;
  status?: InvestmentStatus;
}

export interface UpdateInvestmentRequest {
  userName: string;
  instrumentType: string;
  platform: string;
  investedAmount: number;
  monthlySipAmount?: number | null;
  quantityInGrams?: number | null;
  currentPricePerGram?: number | null;
  startDate: string;
  maturityDate?: string | null;
  goalTag: GoalType;
  notes?: string;
  status?: InvestmentStatus;
}

export interface InvestmentGoalSlice {
  goalTag: GoalType;
  goalName: string;
  totalInvested: number;
  percentage: number;
  count: number;
}

export interface InvestmentCategorySlice {
  category: string;
  categoryName: string;
  totalInvested: number;
  percentage: number;
  count: number;
}

export interface InvestmentUserSlice {
  userName: string;
  totalInvested: number;
  totalEstimatedValue: number;
  investmentCount: number;
  topGoalName: string;
}

export interface InvestmentMaturityTimelineItem {
  id: string;
  userName: string;
  instrumentName: string;
  platform: string;
  goalName: string;
  investedAmount: number;
  quantityInGrams?: number | null;
  currentPricePerGram?: number | null;
  startDate: string;
  maturityDate?: string | null;
  daysRemaining?: number | null;
  urgency: 'UrgentUnder1Year' | 'MediumTerm' | 'LongTerm' | 'Matured' | 'Broken' | 'NoMaturityDate';
  notes: string;
}

export interface InvestmentDashboard {
  totalInvested: number;
  totalEstimatedValue: number;
  totalMonthlySip: number;
  totalActiveInvestments: number;
  maturingWithin1YearCount: number;
  uniqueUsersCount: number;
  byGoal: InvestmentGoalSlice[];
  byCategory: InvestmentCategorySlice[];
  byUser: InvestmentUserSlice[];
  maturityTimeline: InvestmentMaturityTimelineItem[];
}

export interface FeatureFlags {
  enablePortfolioTracker: boolean;
}

export interface BreakAdvisorRequest {
  amountNeeded: number;
  userName?: string;
  holdings?: CreateInvestmentRequest[];
}

export type BreakAdvisorTier =
  | 'BreakFirst'
  | 'SecondaryOption'
  | 'BreakWithCaution'
  | 'LockedOrProtected';

export interface BreakAdvisorItem {
  investment: UserInvestment;
  rank: number;
  breakScore: number;
  tier: BreakAdvisorTier;
  isStatutorilyLocked: boolean;
  protectedByUserNote: boolean;
  suggestedWithdrawalAmount: number;
  penaltyAndTaxImpact: string;
  reasons: string[];
}

export interface BreakAdvisorResponse {
  amountNeeded: number;
  totalSafelyAvailable: number;
  shortfallAmount: number;
  suggestedPlanSummary: string;
  rankedHoldings: BreakAdvisorItem[];
}


