import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  fetchGoalPresets,
  fetchRates,
  updateRate,
  saveRatesConfiguration,
  resetRatesConfiguration,
  syncLiveRates,
  fetchLiveGoldPrices,
  getRecommendations,
  fetchHorizonScenarios,
  fetchFeatureFlags,
  fetchInvestments,
  fetchInvestmentDashboard,
  createInvestment,
  updateInvestment,
  deleteInvestment,
  fetchBreakAdvisorPlan,
} from '../services/api';
import type { GoalContext } from '../types';

function mockFetchOk(data: unknown) {
  return vi.fn().mockResolvedValue({
    ok: true,
    statusText: 'OK',
    json: async () => data,
    text: async () => JSON.stringify(data),
  });
}

function mockFetchFail(statusText: string, bodyText = '') {
  return vi.fn().mockResolvedValue({
    ok: false,
    statusText,
    text: async () => bodyText,
  });
}

describe('api service layer', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('fetchGoalPresets and fetchRates fetch expected endpoints', async () => {
    globalThis.fetch = mockFetchOk([{ type: 'EmergencyFund' }]);
    const presets = await fetchGoalPresets();
    expect(presets).toHaveLength(1);
    expect(globalThis.fetch).toHaveBeenCalledWith('/api/goals/presets');

    globalThis.fetch = mockFetchOk({ quarterTag: 'Jul–Sep 2026', freshnessInfo: 'Ok', rates: [] });
    const rates = await fetchRates();
    expect(rates.quarterTag).toBe('Jul–Sep 2026');
    expect(globalThis.fetch).toHaveBeenCalledWith('/api/rates');
  });

  it('rate mutation endpoints send proper HTTP methods and payloads', async () => {
    globalThis.fetch = mockFetchOk({});
    await updateRate('PPF', 7.5);
    expect(globalThis.fetch).toHaveBeenCalledWith('/api/rates', expect.objectContaining({ method: 'PUT' }));

    await saveRatesConfiguration({ quarterTag: 'Q4', freshnessInfo: 'Test', rates: [] });
    expect(globalThis.fetch).toHaveBeenCalledWith('/api/rates/save', expect.objectContaining({ method: 'POST' }));

    await resetRatesConfiguration();
    expect(globalThis.fetch).toHaveBeenCalledWith('/api/rates/reset', expect.objectContaining({ method: 'POST' }));

    globalThis.fetch = mockFetchOk({ liveCount: 18, rates: [] });
    const sync = await syncLiveRates();
    expect(sync.liveCount).toBe(18);
    expect(globalThis.fetch).toHaveBeenCalledWith('/api/rates/sync-live', expect.objectContaining({ method: 'POST' }));

    globalThis.fetch = mockFetchOk({ isLive: true, price24KPerGram: 8000 });
    const gold = await fetchLiveGoldPrices();
    expect(gold.isLive).toBe(true);
    expect(globalThis.fetch).toHaveBeenCalledWith('/api/rates/live-gold');
  });

  it('getRecommendations trims empty targetDate to undefined and preserves selectedInstrumentIds', async () => {
    globalThis.fetch = mockFetchOk({ requiredMonthlySip: 10000, recommendations: [] });
    const ctx: GoalContext = {
      goalType: 'GeneralWealth',
      targetAmount: 1000000,
      horizonMonths: 60,
      targetDate: '   ',
      riskMode: 'Balanced',
      taxRegime: 'New',
      userTaxSlabPercent: 20,
      currentSavings: 0,
      hasDaughterUnder10: false,
      isSeniorCitizen: false,
      isSalaried: true,
      selectedInstrumentIds: ['IndexFund_Nifty500'],
    };

    await getRecommendations(ctx);
    const [, init] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
    const parsed = JSON.parse(init.body as string);
    expect(parsed.targetDate).toBeUndefined();
    expect(parsed.selectedInstrumentIds).toEqual(['IndexFund_Nifty500']);
    expect(parsed.customRates).toBeUndefined();
  });

  it('getRecommendations sends browser-local customRates from localStorage when saved', async () => {
    localStorage.setItem(
      'goalfinder_custom_rates_v1',
      JSON.stringify({
        overrides: {
          PPF: { ratePercent: 8.5, compounding: 'Annually', source: 'Local Test' },
        },
      })
    );
    globalThis.fetch = mockFetchOk({ requiredMonthlySip: 9500, recommendations: [] });
    await getRecommendations({
      goalType: 'GeneralWealth',
      targetAmount: 1000000,
      horizonMonths: 60,
      riskMode: 'Safe',
      taxRegime: 'New',
      userTaxSlabPercent: 10,
      currentSavings: 0,
      hasDaughterUnder10: false,
      isSeniorCitizen: false,
      isSalaried: true,
    });
    const [, init] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
    const parsed = JSON.parse(init.body as string);
    expect(parsed.customRates).toEqual([
      expect.objectContaining({ instrumentId: 'PPF', ratePercent: 8.5, origin: 'Manual' }),
    ]);
  });

  it('fetchHorizonScenarios posts to /api/recommendations/scenarios', async () => {
    globalThis.fetch = mockFetchOk({ scenarios: [] });
    await fetchHorizonScenarios({
      goalType: 'Retirement',
      targetAmount: 5000000,
      taxRegime: 'New',
      userTaxSlabPercent: 30,
    });
    expect(globalThis.fetch).toHaveBeenCalledWith(
      '/api/recommendations/scenarios',
      expect.objectContaining({ method: 'POST' })
    );
  });

  it('fetchFeatureFlags falls back to enabled when endpoint errors or network rejects', async () => {
    globalThis.fetch = mockFetchFail('Server Error');
    expect(await fetchFeatureFlags()).toEqual({ enablePortfolioTracker: true });

    globalThis.fetch = vi.fn().mockRejectedValue(new Error('Offline'));
    expect(await fetchFeatureFlags()).toEqual({ enablePortfolioTracker: true });
  });

  it('portfolio CRUD and Break Advisor endpoints encode filters and propagate errors', async () => {
    globalThis.fetch = mockFetchOk([]);
    await fetchInvestments({ user: 'Bhavik', goal: 'All', status: 'Active' });
    expect(globalThis.fetch).toHaveBeenCalledWith('/api/investments?user=Bhavik&status=Active');

    globalThis.fetch = mockFetchOk({ totalInvested: 100000 });
    const dash = await fetchInvestmentDashboard();
    expect(dash.totalInvested).toBe(100000);

    globalThis.fetch = mockFetchOk({ id: 'inv-1' });
    await createInvestment({
      userName: 'Bhavik',
      instrumentType: 'BankFD',
      platform: 'HDFC',
      investedAmount: 50000,
      startDate: '2025-01-01',
      goalTag: 'EmergencyFund',
    });
    expect(globalThis.fetch).toHaveBeenCalledWith('/api/investments', expect.objectContaining({ method: 'POST' }));

    await updateInvestment('inv-1', {
      userName: 'Bhavik',
      instrumentType: 'BankFD',
      platform: 'HDFC',
      investedAmount: 60000,
      startDate: '2025-01-01',
      goalTag: 'EmergencyFund',
    });
    expect(globalThis.fetch).toHaveBeenCalledWith('/api/investments/inv-1', expect.objectContaining({ method: 'PUT' }));

    await deleteInvestment('inv-1');
    expect(globalThis.fetch).toHaveBeenCalledWith('/api/investments/inv-1', expect.objectContaining({ method: 'DELETE' }));

    globalThis.fetch = mockFetchOk({ rankedHoldings: [] });
    await fetchBreakAdvisorPlan({ amountNeeded: 200000, userName: 'Bhavik' });
    expect(globalThis.fetch).toHaveBeenCalledWith(
      '/api/investments/break-advisor',
      expect.objectContaining({ method: 'POST' })
    );

    globalThis.fetch = mockFetchFail('Bad Request', 'AmountNeeded invalid');
    await expect(fetchBreakAdvisorPlan({ amountNeeded: 0 })).rejects.toThrow(/AmountNeeded invalid/);
  });
});
