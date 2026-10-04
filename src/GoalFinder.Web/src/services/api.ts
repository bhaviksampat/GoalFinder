import type { GoalContext, GoalPreset, RatesResponse, RecommendationResult } from '../types';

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

export async function getRecommendations(context: GoalContext): Promise<RecommendationResult> {
  const res = await fetch(`${API_BASE}/recommendations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(context),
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
  const res = await fetch(`${API_BASE}/recommendations/scenarios`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Failed to calculate scenarios: ${text || res.statusText}`);
  }
  return res.json();
}

