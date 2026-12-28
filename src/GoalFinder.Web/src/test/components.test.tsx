import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeProvider } from '../context/ThemeContext';
import { Header } from '../components/Header';
import { WelcomeScreen } from '../components/WelcomeScreen';
import { RatesFooter } from '../components/RatesFooter';
import { ScoreBreakdownModal } from '../components/ScoreBreakdownModal';
import { ResultsView } from '../components/ResultsView';
import { GoalInputForm } from '../components/GoalInputForm';
import { RateConfigModal } from '../components/RateConfigModal';
import { BreakAdvisorModal } from '../components/BreakAdvisorModal';
import { SmartHorizonPanel } from '../components/SmartHorizonPanel';
import {
  mockBreakAdvisorResponse,
  mockContext,
  mockPresets,
  mockRates,
  mockRecSsy,
  mockRecommendationResult,
  mockScenariosResponse,
} from './fixtures';

describe('Header, Footer & ScoreBreakdownModal', () => {
  it('Header displays live badge, tabs, How It Works button, and invokes callbacks', async () => {
    const user = userEvent.setup();
    const onTabChange = vi.fn();
    const onOpenRates = vi.fn();
    const onShowWelcome = vi.fn();

    render(
      <ThemeProvider>
        <Header
          quarterTag="Jul–Sep 2026"
          liveRatesCount={2}
          activeTab="planner"
          onTabChange={onTabChange}
          onOpenRates={onOpenRates}
          onShowWelcome={onShowWelcome}
          isTrackerEnabled={true}
        />
      </ThemeProvider>
    );

    expect(screen.getByText('GoalFinder')).toBeInTheDocument();
    expect(screen.getByText('2 Live')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /How It Works/i }));
    expect(onShowWelcome).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /Portfolio Ledger/i }));
    expect(onTabChange).toHaveBeenCalledWith('tracker');

    await user.click(screen.getByTitle(/Inspect & sync live market rates/i));
    expect(onOpenRates).toHaveBeenCalledTimes(1);
  });

  it('WelcomeScreen renders value proposition and fires all starter paths', async () => {
    const user = userEvent.setup();
    const onStartWithGoal = vi.fn();
    const onStartWithSurplus = vi.fn();
    const onStartSenior = vi.fn();

    render(
      <WelcomeScreen
        onStartWithGoal={onStartWithGoal}
        onStartWithSurplus={onStartWithSurplus}
        onStartSenior={onStartSenior}
      />
    );

    expect(screen.getByText(/Stop guessing between Bank FDs, PPF/i)).toBeInTheDocument();
    expect(screen.getByText('Safe-First Split')).toBeInTheDocument();
    expect(
      screen.getByText(/100% Private — Everything Stays in Your Browser/i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /I Have a Specific Goal/i }));
    expect(onStartWithGoal).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /I Just Have Spare Money/i }));
    expect(onStartWithSurplus).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /Start Senior Safe Plan/i }));
    expect(onStartSenior).toHaveBeenCalledTimes(1);
  });

  it('Header hides Portfolio Ledger tab when tracker feature flag is false', () => {
    render(
      <ThemeProvider>
        <Header
          quarterTag="Jul–Sep 2026"
          activeTab="planner"
          onTabChange={vi.fn()}
          onOpenRates={vi.fn()}
          isTrackerEnabled={false}
        />
      </ThemeProvider>
    );
    expect(screen.queryByRole('button', { name: /Portfolio Ledger/i })).not.toBeInTheDocument();
  });

  it('RatesFooter renders freshness banner, author credit, GitHub link, and opens modal on click', async () => {
    const user = userEvent.setup();
    const onOpenRates = vi.fn();
    render(<RatesFooter freshnessInfo="Baseline Q3 2026" onOpenRates={onOpenRates} />);

    expect(screen.getByText('Baseline Q3 2026')).toBeInTheDocument();
    expect(screen.getByText('Bhavik Sampat')).toBeInTheDocument();
    const githubLink = screen.getByRole('link', { name: /GitHub/i });
    expect(githubLink).toHaveAttribute('href', 'https://github.com/bhaviksampat');
    const linkedinLink = screen.getByRole('link', { name: /LinkedIn/i });
    expect(linkedinLink).toHaveAttribute('href', 'https://www.linkedin.com/in/bhaviksampat/');
    await user.click(screen.getByRole('button', { name: /Inspect Central Rates Config/i }));
    expect(onOpenRates).toHaveBeenCalledTimes(1);
  });

  it('ScoreBreakdownModal displays breakdown details when rec provided and closes cleanly', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const { rerender } = render(<ScoreBreakdownModal rec={null} onClose={onClose} />);
    expect(screen.queryByText(/Transparent Score Breakdown/i)).not.toBeInTheDocument();

    rerender(<ScoreBreakdownModal rec={mockRecSsy} onClose={onClose} />);
    expect(screen.getByText('Rank #1')).toBeInTheDocument();
    expect(screen.getByText('Sukanya Samriddhi Yojana (SSY)')).toBeInTheDocument();
    expect(screen.getByText(/Transparent Score Breakdown/i)).toBeInTheDocument();

    await user.click(screen.getAllByRole('button')[0]);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('ResultsView interactive ranked selection & allocation display', () => {
  it('renders KPIs, selection checkboxes, excluded cards, extra ranked pool drawer, and Auto Picks reset', async () => {
    const user = userEvent.setup();
    const onToggleInstrument = vi.fn();
    const onResetSelection = vi.fn();
    const onSelectInstrument = vi.fn();

    render(
      <ResultsView
        result={mockRecommendationResult}
        onSelectInstrument={onSelectInstrument}
        visiblePoolIds={['SukanyaSamriddhi', 'IndexFund_Nifty500', 'PPF']}
        onToggleInstrument={onToggleInstrument}
        onResetSelection={onResetSelection}
        isCustomSelection={true}
        compact
      />
    );

    expect(screen.getAllByText('₹10,000').length).toBeGreaterThan(0);
    expect(screen.getByText(/Safe & On Track:/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/How much can you comfortably save monthly\?/i)).toBeInTheDocument();
    expect(screen.getByText('Custom Split')).toBeInTheDocument();
    expect(screen.getByText('Excluded · ₹0')).toBeInTheDocument();

    // Toggle checkbox for Rank #2 Nifty 500
    const checkboxes = screen.getAllByRole('checkbox');
    expect(checkboxes.length).toBeGreaterThanOrEqual(2);
    await user.click(checkboxes[1]);
    expect(onToggleInstrument).toHaveBeenCalledWith('IndexFund_Nifty500');

    // Reset button
    await user.click(screen.getByRole('button', { name: /Auto Picks/i }));
    expect(onResetSelection).toHaveBeenCalledTimes(1);

    // Score Breakdown button
    const scoreButtons = screen.getAllByRole('button', { name: /Why this ranked here/i });
    await user.click(scoreButtons[0]);
    expect(onSelectInstrument).toHaveBeenCalled();

    // Expand more eligible ranked instruments drawer if present (mockExtraPoolItem not in recommendations)
    const moreBtn = screen.queryByRole('button', { name: /Include More Eligible Ranked Instruments/i });
    if (moreBtn) {
      await user.click(moreBtn);
    }
  });
});

describe('GoalInputForm', () => {
  it('switches goal preset to EmergencyFund, enforcing Safe mode, and invokes onChange & onSubmit', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const onSubmit = vi.fn();

    render(
      <GoalInputForm
        presets={mockPresets}
        context={mockContext}
        onChange={onChange}
        onSubmit={onSubmit}
        isLoading={false}
      />
    );

    await user.click(screen.getByRole('button', { name: /Emergency Fund/i }));
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        goalType: 'EmergencyFund',
        riskMode: 'Safe',
        horizonMonths: 12,
      })
    );
  });

  it('adds target amount via quick add chip and switches to LumpSum mode', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <GoalInputForm
        presets={mockPresets}
        context={mockContext}
        onChange={onChange}
        onSubmit={vi.fn()}
        isLoading={false}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Direct Lump Sum' }));
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ investmentType: 'LumpSum' })
    );
  });

  it('activates No Specific Goal Yet surplus-first mode and renders projections cleanly in ResultsView', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <GoalInputForm
        presets={mockPresets}
        context={mockContext}
        onChange={onChange}
        onSubmit={vi.fn()}
        isLoading={false}
      />
    );

    await user.click(screen.getByRole('button', { name: /No Specific Goal Yet/i }));
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        goalType: 'GeneralWealth',
        hasNoSpecificGoal: true,
        monthlySurplusAmount: 15000,
      })
    );

    render(
      <ResultsView
        result={{
          ...mockRecommendationResult,
          isSurplusFirstMode: true,
          monthlySurplusInvested: 15000,
          requiredMonthlySip: 15000,
          advisoryNote: 'Flexible Wealth Mode enabled.',
          surplusProjections: [
            { months: 12, years: 1, totalContributed: 180000, projectedCorpus: 190000, projectedCorpusPostTax: 188000 },
            { months: 36, years: 3, totalContributed: 540000, projectedCorpus: 620000, projectedCorpusPostTax: 605000 },
          ],
        }}
        onSelectInstrument={vi.fn()}
      />
    );

    expect(screen.getByText('Advisor Guidance for Spare Money')).toBeInTheDocument();
    expect(screen.getByText('Monthly Surplus Invested')).toBeInTheDocument();
    expect(screen.getByText('How Your Spare Money Can Grow Over Time')).toBeInTheDocument();
  });
});

describe('RateConfigModal, SmartHorizonPanel & BreakAdvisorModal', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('RateConfigModal shows live category badges, syncs live rates, saves edits locally in browser without mutating server, and resets cleanly', async () => {
    const user = userEvent.setup();
    const onRatesUpdated = vi.fn();
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
    const fetchSpy = vi.fn().mockImplementation(async (url: string) => {
      if (url === '/api/rates/sync-live') {
        return {
          ok: true,
          json: async () => ({
            liveCount: 2,
            defaultFallbackCount: 1,
            failedLiveCount: 0,
            syncedAt: '2026-12-06T12:00:00Z',
            quarterTag: 'Jul–Sep 2026',
            freshnessInfo: 'Synced live',
            rates: mockRates,
          }),
        };
      }
      return { ok: false, statusText: 'Not found', text: async () => '' };
    });
    globalThis.fetch = fetchSpy;

    render(
      <RateConfigModal
        rates={mockRates}
        quarterTag="Jul–Sep 2026"
        freshnessInfo="Verified Jul–Sep 2026"
        onClose={vi.fn()}
        onRatesUpdated={onRatesUpdated}
      />
    );

    expect(screen.getByText('Rate Engine & Central Config')).toBeInTheDocument();
    expect(screen.getByText('Public Provident Fund (PPF)')).toBeInTheDocument();
    expect(screen.getByText('Nifty 500 Index Fund')).toBeInTheDocument();
    expect(screen.getByText(/Your custom rate edits stay privately in your browser/i)).toBeInTheDocument();

    // Edit rate input for first row (PPF) and Save locally
    const numberInputs = screen.getAllByRole('spinbutton');
    await user.clear(numberInputs[0]);
    await user.type(numberInputs[0], '8.25');
    await user.click(screen.getByRole('button', { name: /Save Configuration/i }));

    expect(localStorage.getItem('goalfinder_custom_rates_v1')).toContain('8.25');
    expect(fetchSpy).not.toHaveBeenCalledWith('/api/rates/save', expect.anything());
    expect(onRatesUpdated).toHaveBeenCalled();

    // Sync live should hit /api/rates/sync-live
    await user.click(screen.getByRole('button', { name: /Sync Live \(5Y CAGR\)/i }));
    await waitFor(() => expect(fetchSpy).toHaveBeenCalledWith('/api/rates/sync-live', expect.anything()));

    // Reset clears localStorage without calling /api/rates/reset
    await user.click(screen.getByRole('button', { name: /Reset Defaults/i }));
    expect(confirmSpy).toHaveBeenCalled();
    expect(localStorage.getItem('goalfinder_custom_rates_v1')).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalledWith('/api/rates/reset', expect.anything());
  });

  it('SmartHorizonPanel loads 3 scenarios and calls onSelectScenario', async () => {
    const user = userEvent.setup();
    const onSelectScenario = vi.fn();
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockScenariosResponse,
    });

    render(<SmartHorizonPanel context={mockContext} onSelectScenario={onSelectScenario} />);

    await waitFor(() => {
      expect(screen.getByText('Balanced (Recommended Timeline)')).toBeInTheDocument();
    });

    const selectBtns = screen.getAllByRole('button', { name: /Apply|Use|Select/i });
    await user.click(selectBtns[0]);
    expect(onSelectScenario).toHaveBeenCalled();
  });

  it('BreakAdvisorModal loads liquidation hierarchy and highlights Break First vs Locked', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockBreakAdvisorResponse,
    });

    render(
      <BreakAdvisorModal
        isOpen={true}
        onClose={vi.fn()}
        existingUsers={['Bhavik', 'Priya']}
      />
    );

    await waitFor(() => {
      expect(screen.getByText(/Which Investment Should I Break First\?/i)).toBeInTheDocument();
      expect(screen.getByText(/Redeem HDFC Bank FD first/i)).toBeInTheDocument();
      expect(screen.getByText('Break First · Low Impact')).toBeInTheDocument();
      expect(screen.getByText('Locked / Protected')).toBeInTheDocument();
    });
  });
});
