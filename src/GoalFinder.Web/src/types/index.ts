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
  | 'Alternates';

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
  allocationPercent: number;
  scoreBreakdown: ScoreBreakdown;
  fitHighlight: string;
}

export interface GoalContext {
  goalType: GoalType;
  targetAmount: number;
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
  inferredScenario?: 'conservative' | 'recommended' | 'relaxed';
}


export interface RecommendationResult {
  goal: GoalContext;
  targetAmount: number;
  horizonMonths: number;
  currentSavingsLumpSum: number;
  lumpSumFutureValue: number;
  netTargetAmount: number;
  requiredMonthlySip: number;
  blendedAnnualReturn: number;
  blendedPostTaxReturn: number;
  totalEquityPercent: number;
  totalDebtPercent: number;
  recommendations: InstrumentRecommendation[];
  ratesQuarterTag: string;
  ratesLastVerified: string;
  disclaimer: string;
}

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
}

export interface SaveRatesConfigurationRequest {
  quarterTag: string;
  freshnessInfo: string;
  rates: RateItemUpdate[];
}

export interface ScenarioRequest {
  goalType: GoalType;
  targetAmount: number;
  taxRegime: TaxRegime;
  userTaxSlabPercent: number;
  currentSavings?: number;
  hasDaughterUnder10?: boolean;
  childCurrentAge?: number;
  isSeniorCitizen?: boolean;
  isSalaried?: boolean;
}

export interface ScenarioResult {
  scenarioKey: 'conservative' | 'recommended' | 'relaxed';
  label: string;
  description: string;
  horizonMonths: number;
  riskMode: RiskMode;
  requiredMonthlySip: number;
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

