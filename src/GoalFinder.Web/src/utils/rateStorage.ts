import type { RateItemUpdate, RatesResponse } from '../types';

export const LOCAL_RATE_OVERRIDES_KEY = 'goalfinder_custom_rates_v1';

export interface LocalRateOverrideEntry {
  ratePercent: number;
  compounding: string;
  source: string;
  originNote?: string;
}

export interface LocalRateOverridesPayload {
  quarterTag?: string;
  freshnessInfo?: string;
  overrides: Record<string, LocalRateOverrideEntry>;
}

/**
 * Loads per-user rate overrides from the browser's localStorage.
 * Returns null when no overrides exist or storage is unavailable.
 */
export function loadLocalRateOverrides(): LocalRateOverridesPayload | null {
  try {
    const raw = localStorage.getItem(LOCAL_RATE_OVERRIDES_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LocalRateOverridesPayload>;
    if (!parsed || typeof parsed !== 'object' || typeof parsed.overrides !== 'object' || parsed.overrides === null) {
      return null;
    }
    return {
      quarterTag: typeof parsed.quarterTag === 'string' ? parsed.quarterTag : undefined,
      freshnessInfo: typeof parsed.freshnessInfo === 'string' ? parsed.freshnessInfo : undefined,
      overrides: parsed.overrides,
    };
  } catch {
    return null;
  }
}

/**
 * Saves custom rate overrides privately in the user's browser without touching server state.
 */
export function saveLocalRateOverrides(payload: LocalRateOverridesPayload): void {
  try {
    const hasOverrides = Object.keys(payload.overrides).length > 0;
    if (!hasOverrides && !payload.quarterTag && !payload.freshnessInfo) {
      localStorage.removeItem(LOCAL_RATE_OVERRIDES_KEY);
      return;
    }
    localStorage.setItem(LOCAL_RATE_OVERRIDES_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private-browsing errors cleanly
  }
}

/**
 * Clears per-user custom rate overrides from the user's browser.
 */
export function clearLocalRateOverrides(): void {
  try {
    localStorage.removeItem(LOCAL_RATE_OVERRIDES_KEY);
  } catch {
    // Ignore storage access errors cleanly
  }
}

/**
 * Overlays browser-local custom rate overrides onto server-provided rates
 * without mutating the incoming server response object.
 */
export function mergeServerRatesWithLocal(serverData: RatesResponse): RatesResponse {
  const local = loadLocalRateOverrides();
  if (!local) return serverData;

  const customCount = Object.keys(local.overrides).length;
  const mergedRates = serverData.rates.map((r) => {
    const ov = local.overrides[r.instrumentId];
    if (!ov) return r;
    return {
      ...r,
      ratePercent: typeof ov.ratePercent === 'number' ? ov.ratePercent : r.ratePercent,
      compounding: ov.compounding || r.compounding,
      source: ov.source || r.source,
      quarterTag: local.quarterTag || r.quarterTag,
      origin: 'Manual' as const,
      lastSyncedAt: null,
      originNote: ov.originNote || 'Saved privately in your browser (localStorage)',
    };
  });

  const baseFreshness = local.freshnessInfo || serverData.freshnessInfo;
  const freshnessInfo =
    customCount > 0 && !baseFreshness.includes('browser-local')
      ? `${baseFreshness} · ${customCount} browser-local custom edit${customCount > 1 ? 's' : ''}`
      : baseFreshness;

  return {
    quarterTag: local.quarterTag || serverData.quarterTag,
    freshnessInfo,
    rates: mergedRates,
  };
}

/**
 * Returns active browser-local overrides shaped for API calculation requests.
 */
export function getLocalCustomRateUpdates(): RateItemUpdate[] {
  const local = loadLocalRateOverrides();
  if (!local) return [];

  return Object.entries(local.overrides).map(([instrumentId, ov]) => ({
    instrumentId,
    ratePercent: ov.ratePercent,
    compounding: ov.compounding || 'Annually',
    source: ov.source || 'Custom User Rate',
    origin: 'Manual',
    originNote: ov.originNote || 'Saved privately in your browser (localStorage)',
  }));
}
