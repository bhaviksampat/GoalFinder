import type { GoalContext, GoalPreset, RatesResponse, RecommendationResult } from '../types';
import { getLocalCustomRateUpdates } from '../utils/rateStorage';

const API_BASE = '/api';

export async function fetchGoalPresets(): Promise<GoalPreset[]> {
  const res = await fetch(`${API_BASE}/goals/presets`);
  if (!res.ok) {
    throw new Error(`Failed to load goal presets: ${res.statusText}`);
  }
  return res.json();
}

export async function fetchRates(): Promise<RatesResponse> {
  const res = await fetch(`${API_BASE}/rates`);
  if (!res.ok) {
    throw new Error(`Failed to load rates: ${res.statusText}`);
  }
  return res.json();
}

export async function updateRate(instrumentId: string, newRatePercent: number): Promise<void> {
  const res = await fetch(`${API_BASE}/rates`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ instrumentId, newRatePercent }),
  });
  if (!res.ok) {
    throw new Error(`Failed to update rate: ${res.statusText}`);
  }
}

export async function saveRatesConfiguration(payload: import('../types').SaveRatesConfigurationRequest): Promise<void> {
  const res = await fetch(`${API_BASE}/rates/save`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(`Failed to save rate configuration: ${res.statusText}`);
  }
}

export async function resetRatesConfiguration(): Promise<void> {
  const res = await fetch(`${API_BASE}/rates/reset`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`Failed to reset rates: ${res.statusText}`);
  }
}

export async function syncLiveRates(): Promise<import('../types').SyncLiveRatesResponse> {
  const res = await fetch(`${API_BASE}/rates/sync-live`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`Failed to sync live rates: ${res.statusText}`);
  }
  return res.json();
}

export async function fetchLiveGoldPrices(): Promise<import('../types').LiveGoldPriceResponse> {
  const res = await fetch(`${API_BASE}/rates/live-gold`);
  if (!res.ok) {
    throw new Error(`Failed to fetch live gold prices: ${res.statusText}`);
  }
  return res.json();
}

export async function getRecommendations(context: GoalContext): Promise<RecommendationResult> {
  const customRates = context.customRates ?? getLocalCustomRateUpdates();
  const payload = {
    ...context,
    targetDate: context.targetDate && context.targetDate.trim() ? context.targetDate.trim() : undefined,
    ...(customRates.length > 0 ? { customRates } : {}),
  };
  const res = await fetch(`${API_BASE}/recommendations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Calculation error: ${text || res.statusText}`);
  }
  return res.json();
}

export async function fetchHorizonScenarios(
  request: import('../types').ScenarioRequest
): Promise<import('../types').ScenarioComparisonResponse> {
  const customRates = request.customRates ?? getLocalCustomRateUpdates();
  const payload = {
    ...request,
    ...(customRates.length > 0 ? { customRates } : {}),
  };
  const res = await fetch(`${API_BASE}/recommendations/scenarios`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Failed to calculate scenarios: ${text || res.statusText}`);
  }
  return res.json();
}

// ======================== PORTFOLIO TRACKER APIS ========================

export async function fetchFeatureFlags(): Promise<import('../types').FeatureFlags> {
  try {
    const res = await fetch(`${API_BASE}/features`);
    if (!res.ok) {
      return { enablePortfolioTracker: true };
    }
    return res.json();
  } catch (e) {
    console.warn('Could not fetch feature flags, defaulting to enabled:', e);
    return { enablePortfolioTracker: true };
  }
}

export async function fetchInvestments(filter?: {
  user?: string;
  goal?: string;
  status?: string;
}): Promise<import('../types').UserInvestment[]> {
  const params = new URLSearchParams();
  if (filter?.user && filter.user !== 'All') params.append('user', filter.user);
  if (filter?.goal && filter.goal !== 'All') params.append('goal', filter.goal);
  if (filter?.status && filter.status !== 'All') params.append('status', filter.status);

  const query = params.toString() ? `?${params.toString()}` : '';
  const res = await fetch(`${API_BASE}/investments${query}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch investments: ${res.statusText}`);
  }
  return res.json();
}

export async function fetchInvestmentDashboard(): Promise<import('../types').InvestmentDashboard> {
  const res = await fetch(`${API_BASE}/investments/dashboard`);
  if (!res.ok) {
    throw new Error(`Failed to fetch investment dashboard: ${res.statusText}`);
  }
  return res.json();
}

export async function createInvestment(
  req: import('../types').CreateInvestmentRequest
): Promise<import('../types').UserInvestment> {
  const res = await fetch(`${API_BASE}/investments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Failed to create investment: ${text || res.statusText}`);
  }
  return res.json();
}

export async function updateInvestment(
  id: string,
  req: import('../types').UpdateInvestmentRequest
): Promise<import('../types').UserInvestment> {
  const res = await fetch(`${API_BASE}/investments/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Failed to update investment: ${text || res.statusText}`);
  }
  return res.json();
}

export async function deleteInvestment(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/investments/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) {
    throw new Error(`Failed to delete investment: ${res.statusText}`);
  }
}

export async function fetchBreakAdvisorPlan(
  req: import('../types').BreakAdvisorRequest
): Promise<import('../types').BreakAdvisorResponse> {
  const res = await fetch(`${API_BASE}/investments/break-advisor`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Failed to analyze liquidation order: ${text || res.statusText}`);
  }
  return res.json();
}


