import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeProvider } from '../context/ThemeContext';
import { App } from '../App';
import {
  mockBreakAdvisorResponse,
  mockDashboard,
  mockInvestments,
  mockPresets,
  mockRatesResponse,
  mockRecSsy,
  mockRecommendationResult,
} from './fixtures';

describe('App full frontend integration flows', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('boots workbench, supports interactive ranked instrument toggling + Auto Picks reset, opens Rate Modal, and switches to Portfolio Ledger + Break Advisor', async () => {
    const user = userEvent.setup();
    const recCalls: Array<{ selectedInstrumentIds?: string[]; goalType: string }> = [];

    globalThis.fetch = vi.fn().mockImplementation(async (url: string, init?: RequestInit) => {
      if (url === '/api/goals/presets') {
        return { ok: true, json: async () => mockPresets };
      }
      if (url === '/api/rates') {
        return { ok: true, json: async () => mockRatesResponse };
      }
      if (url === '/api/features') {
        return { ok: true, json: async () => ({ enablePortfolioTracker: true }) };
      }
      if (url === '/api/recommendations') {
        const body = JSON.parse((init?.body as string) || '{}');
        recCalls.push(body);

        if (body.selectedInstrumentIds?.length === 1 && body.selectedInstrumentIds[0] === 'SukanyaSamriddhi') {
          return {
            ok: true,
            json: async () => ({
              ...mockRecommendationResult,
              requiredMonthlySip: 12000,
              totalEquityPercent: 0,
              totalDebtPercent: 100,
              recommendations: [{ ...mockRecSsy, monthlySipAmount: 12000, allocationPercent: 100 }],
              rankedPool: [
                { ...mockRecSsy, monthlySipAmount: 12000, allocationPercent: 100, isSelected: true },
                {
                  ...mockRecommendationResult.rankedPool![1],
                  monthlySipAmount: 0,
                  allocationPercent: 0,
                  isSelected: false,
                },
                mockRecommendationResult.rankedPool![2],
              ],
            }),
          };
        }

        return { ok: true, json: async () => mockRecommendationResult };
      }
      if (url.startsWith('/api/investments/dashboard')) {
        return { ok: true, json: async () => mockDashboard };
      }
      if (url.startsWith('/api/investments/break-advisor')) {
        return { ok: true, json: async () => mockBreakAdvisorResponse };
      }
      if (url.startsWith('/api/investments')) {
        return { ok: true, json: async () => mockInvestments };
      }
      return { ok: false, statusText: 'Unhandled mock URL', text: async () => url };
    });

    render(
      <ThemeProvider>
        <App />
      </ThemeProvider>
    );

    // 1. Initial boot renders WelcomeScreen (suppressing premature Live Estimate Ready) + 2 Live header badge
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /I Have a Specific Goal/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /I Just Have Spare Money/i })).toBeInTheDocument();
      expect(screen.getByText('2 Live')).toBeInTheDocument();
      expect(screen.queryByText('Live Estimate Ready')).not.toBeInTheDocument();
    });

    // Click "I Have a Specific Goal" to enter Step 1
    await user.click(screen.getByRole('button', { name: /I Have a Specific Goal/i }));
    await waitFor(() => {
      expect(screen.getByText('What are you saving for?')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /How It Works/i })).toBeInTheDocument();
      expect(screen.getByText('Live Estimate Ready')).toBeInTheDocument();
    });

    // Advance from Step 1 -> Step 2, verify Fine-tune drawer is collapsed by default, then See My Simple Plan -> Step 3
    await user.click(screen.getByRole('button', { name: /Continue: Amount & Timeline/i }));
    expect(screen.getByText('How much, when, and how safe?')).toBeInTheDocument();
    expect(screen.queryByText('Adjust for rising prices (Inflation)')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /See My Simple Plan/i }));
    await waitFor(() => {
      expect(screen.getByText('Live Portfolio Plan')).toBeInTheDocument();
      expect(screen.getAllByText('₹10,000').length).toBeGreaterThan(0);
    });

    // 2. Interactive ranked instrument toggle (uncheck Rank #2 Nifty 500 Index Fund)
    const rankedCheckboxes = screen.getAllByTitle('Uncheck to exclude from allocation');
    await user.click(rankedCheckboxes[1]);

    await waitFor(() => {
      expect(recCalls.some((c) => c.selectedInstrumentIds?.length === 1 && c.selectedInstrumentIds[0] === 'SukanyaSamriddhi')).toBe(true);
      expect(screen.getAllByText('₹12,000').length).toBeGreaterThan(0);
      expect(screen.getByText('Custom Split')).toBeInTheDocument();
      expect(screen.getByText('Excluded · ₹0')).toBeInTheDocument();
    });

    // 3. Reset back via Auto Picks button
    await user.click(screen.getByRole('button', { name: /Auto Picks/i }));
    await waitFor(() => {
      expect(screen.getAllByText('₹10,000').length).toBeGreaterThan(0);
      expect(screen.queryByText('Custom Split')).not.toBeInTheDocument();
    });

    // 4. Open Rate Config Modal from Header and close it
    await user.click(screen.getByTitle(/Inspect & sync live market rates/i));
    expect(screen.getByText('Rate Engine & Central Config')).toBeInTheDocument();
    await user.click(screen.getByTitle('Close modal'));
    expect(screen.queryByText('Rate Engine & Central Config')).not.toBeInTheDocument();

    // 5. Switch to Portfolio Ledger tab & verify browser-local ledger + sample load + Break Advisor
    await user.click(screen.getByRole('button', { name: /Portfolio Ledger/i }));
    await waitFor(() => {
      expect(screen.getByText('Existing Investment & Purpose Ledger')).toBeInTheDocument();
      expect(screen.getByText(/Private Browser Ledger \(localStorage\)/i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Load Sample Demo/i }));
    await waitFor(() => {
      expect(screen.getByText('HDFC Bank')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Which to Break First\?/i }));
    await waitFor(() => {
      expect(screen.getByText(/Redeem HDFC Bank FD first/i)).toBeInTheDocument();
    });
  });

  it('navigates directly to Spare Money surplus flow with emergency reserve guardrail from WelcomeScreen', async () => {
    const user = userEvent.setup();
    const recPayloads: Array<{ hasNoSpecificGoal?: boolean; monthlySurplusAmount?: number }> = [];

    globalThis.fetch = vi.fn().mockImplementation(async (url: string, init?: RequestInit) => {
      if (url === '/api/goals/presets') {
        return { ok: true, json: async () => mockPresets };
      }
      if (url === '/api/rates') {
        return { ok: true, json: async () => mockRatesResponse };
      }
      if (url === '/api/features') {
        return { ok: true, json: async () => ({ enablePortfolioTracker: true }) };
      }
      if (url === '/api/recommendations') {
        recPayloads.push(JSON.parse((init?.body as string) || '{}'));
        return { ok: true, json: async () => mockRecommendationResult };
      }
      return { ok: false, statusText: 'Not found', text: async () => '' };
    });

    render(
      <ThemeProvider>
        <App />
      </ThemeProvider>
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /I Just Have Spare Money/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /I Just Have Spare Money/i }));

    await waitFor(() => {
      expect(screen.getByText(/How much spare money can you invest each month\?/i)).toBeInTheDocument();
      expect(screen.getByText('I already have 6 months of emergency expenses saved')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Back to Start/i })).toBeInTheDocument();
    });

    expect(recPayloads.some((p) => p.hasNoSpecificGoal === true)).toBe(true);

    // Returning via Back to Start goes cleanly back to WelcomeScreen
    await user.click(screen.getByRole('button', { name: /Back to Start/i }));
    expect(screen.getByRole('button', { name: /I Have a Specific Goal/i })).toBeInTheDocument();
  });
});
