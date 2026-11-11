# GoalFinder — Goal-Based Safe Investment & SIP Planner

[![.NET](https://img.shields.io/badge/.NET-10.0-512BD4?logo=dotnet&logoColor=white)](https://dotnet.microsoft.com/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-4.x-38B2AC?logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Tests](https://img.shields.io/badge/Tests-14%20Passing-brightgreen)](#automated-tests)

A full-stack, deterministic financial planning application built on **Clean Architecture (.NET 10)** and **React 19 + TypeScript + Tailwind CSS**. 

Given a financial goal, target corpus, timeline, tax regime, and risk preferences, GoalFinder computes an optimized, tax-efficient portfolio split across **Government Small-Savings Schemes, Bank Deposits, Debt Mutual Funds, Equity Mutual Funds, and Hybrids**, along with the required monthly SIP contribution.

---

## Key Features

- **7 Preset Indian Financial Goals**:
  - **Emergency Fund** (0–1 yr): strictly 0% equity, instant redemption liquidity (Liquid Fund, Savings, Short Debt).
  - **Short Purchase** (1–3 yrs): gadget, bike, vacation; capital protection priority.
  - **Medium Goal** (3–7 yrs): wedding, car, down payment; debt-first with Balanced Advantage Funds.
  - **Child’s Education / Marriage** (7–20 yrs): unlocks **Sukanya Samriddhi Yojana (SSY)** for a daughter under 10.
  - **House Purchase** (5–15 yrs): multi-asset corpus building.
  - **Retirement** (15–35 yrs): equity-dominated compounding.
  - **General Wealth Creation**: fully customizable timeline and risk appetite.

- **Triple Horizon Mode (Duration, Target Date, or Smart Inference)**:
  - Choose by **Duration** (months/years slider) or by **Target Date** (e.g., *"March 2038"* when a child turns 18).
  - **"Help Me Decide" Smart Horizon Inference**: Don't know the exact timeline? The app infers 3 scenarios (**Aggressive/Shorter, Recommended/Balanced, Relaxed/Longer**) directly from your purpose and target amount, comparing required monthly SIP, risk, and asset split side-by-side.

- **Multi-User Investment Ledger & Purpose Tracker (Feature-Flagged)**:
  - Manage multiple family members' existing investments across platforms (SBI, Zerodha, Groww, Post Office).
  - Clearly records **where invested, which instrument type, what amount, for what purpose, and till what date it should be broken**.
  - **Decision-Support Visualizations**: Interactive Donut chart for Goal allocation, Category distribution bar chart, and Gantt-style Maturity Timeline with color-coded urgency badges (🔴 Maturing &lt; 1 yr, 🟡 1–3 yrs, 🟢 3+ yrs).
  - **Full In-UI CRUD**: Insert, update, and delete investments with instant recalculation of compounded growth.
  - **Thread-Safe JSON Storage**: Persisted to `investments.json` with file locking.
  - **Feature Flag**: Configurable via `Features:EnablePortfolioTracker` in `appsettings.json` and API `/api/features`.



- **3 Risk & Asset Allocation Profiles + Custom Equity Slider**:
  - **Safe (0% Equity)**: 100% sovereign small-savings (PPF, SSY, SCSS), bank deposits, and short debt.
  - **Balanced (30%–50% Equity & Hybrids)**: Unlocks **Balanced Advantage Funds (BAFs)**, **Aggressive Hybrid Funds**, and **Nifty 50 Bluechip Index** starting from 3+ years.
  - **Growth (50%–75% Equity Mutual Funds)**: Multi-fund equity basket (**Flexi-Cap + Mid-Cap + Small-Cap + Broad Index + ELSS**) with sovereign anchors.
  - **Custom Equity Slider**: Directly dial your exact target equity exposure (0% to 80%).

- **Comprehensive SEBI Instrument Universe**:
  - **Sovereign / Small Savings**: PPF (7.1% EEE), SSY (8.2% EEE), SCSS (8.2%), NSC (7.7%), PO Time Deposit (7.5%), POMIS (7.4%), KVP (7.5%), G-Secs via RBI Retail Direct (7.15%).
  - **Bank Term Deposits**: Fixed Deposits (7.0%), 5-Yr Tax-Saver FD (6.8%), Recurring Deposits (6.8%), High-Yield Savings (3.5%).
  - **Debt Mutual Funds**: Liquid Funds (6.6%), Short-Duration Debt Funds (7.2%), AAA Corporate Bond Funds (7.4%).
  - **Equity Mutual Funds**: Nifty 50 Index (11.8%), Nifty 500 Broad Market Index (12.0%), Flexi-Cap Funds (12.8%), Large & Mid-Cap Funds (13.2%), Mid-Cap Funds (14.5%), Small-Cap Funds (16.0%), ELSS Tax Saver (12.8%).
  - **Hybrid Mutual Funds**: Balanced Advantage Funds / BAF (10.2%), Aggressive Hybrid (11.2%), Multi-Asset Allocation (10.5%).
  - **Gold & Alternates**: Gold ETF (9.0%), Gold Mutual Fund (8.8%), REITs/InvITs (8.0%).

- **Budget 2025/2026 & Income-tax Act, 2025 Rules**:
  - **New Tax Regime**: Sec 87A rebate makes income up to ₹12.75L salaried tax-free; 80C deductions do not apply; Equity LTCG taxed at 12.5% above ₹1.25L exemption.
  - **Old Tax Regime**: Retains Sec 80C deduction up to ₹1.5L/yr (PPF, SSY, ELSS, 5-yr FD) plus NPS 80CCD(1B) ₹50,000; accounts for NSC reinvested interest tax shielding.

- **Data-Driven & Versioned Rates (`Jul–Sep 2026` quarter)**:
  - Rates are stored in a versioned configuration (`rates-config.json`) and never hardcoded in source code.
  - Tracks quarterly small-savings review dates (30 Sept, 31 Dec, 31 Mar, 30 Jun).
  - Built-in rate simulator modal allows testing rate sensitivity on the fly.

- **SIP Annuity Math & Earmarked Lump-Sum Offsetting**:
  - Standard monthly annuity due formula:
    $$P = \frac{FV_{net}}{\left[\frac{(1+r)^n - 1}{r}\right] \times (1+r)}$$
  - Grows existing earmarked savings at compound interest ($FV_{lump} = L \times (1+r)^n$) and subtracts it from the target corpus before solving for required monthly SIP.
  - Enforces statutory caps (PPF/SSY $\le$ ₹12,500/month) and practical minimum floors (₹500/month).

- **Transparent Score Breakdown ("Why It Ranked Here")**:
  - Displays component scores for **Capital Safety**, **Liquidity & Lock-In Fit**, **Post-Tax Return Yield**, and **Goal-Specific Fit Bonus**.
  - Plain-English tax education explaining how the user's selected tax slab and regime affect their returns.

---

## Architecture Overview

```
GoalFinder/
├── src/
│   ├── GoalFinder.Domain/              # Financial modeling, enums, entities, and services
│   │   ├── Entities/                   # Instrument, EffectiveRate, TaxRule
│   │   ├── Enums/                      # GoalType, RiskTier, RiskMode, TaxRegime, InstrumentCategory, InstrumentId
│   │   ├── Models/                     # GoalContext, RecommendationResult, ScoreBreakdown, GoalPreset
│   │   └── Services/                   # RecommendationEngine, SipCalculator, TaxCalculator
│   ├── GoalFinder.Application/         # Interfaces, DTOs, PresetsCatalog, RecommendationService
│   ├── GoalFinder.Infrastructure/      # JsonRateRepository, InstrumentCatalog, TaxRulesCatalog
│   │   └── Configuration/              # rates-config.json (Jul–Sep 2026 versioned seeds)
│   ├── GoalFinder.Api/                 # ASP.NET Core Web API controllers, CORS, OpenAPI
│   │   └── Controllers/                # RecommendationsController, RatesController, GoalsController
│   └── GoalFinder.Web/                 # React 19 + TypeScript + Vite + Tailwind CSS UI
│       └── src/
│           ├── components/             # GoalInputForm, ResultsView, AllocationChart, ScoreBreakdownModal, RateConfigModal, Header, RatesFooter
│           ├── services/               # api.ts (REST client)
│           ├── types/                  # TypeScript domain interfaces
│           └── utils/                  # formatters.ts (INR Lakhs/Crores, duration labels)
└── tests/
    └── GoalFinder.Tests/               # xUnit test suite (14 unit tests)
```

---

## Getting Started

### Prerequisites
- [.NET 10 SDK](https://dotnet.microsoft.com/download) (or .NET 8+)
- [Node.js](https://nodejs.org/) (v20+ recommended) & npm

---

### 1. Run the Backend API

From the project root:

```bash
dotnet restore
dotnet run --project src/GoalFinder.Api/GoalFinder.Api.csproj --urls "http://localhost:5050"
```

The API will start at `http://localhost:5050`. OpenAPI docs are available at `http://localhost:5050/openapi/v1.json`.

---

### 2. Run the Frontend App

In a separate terminal:

```bash
cd src/GoalFinder.Web
npm install
npm run dev
```

Open your browser at **`http://localhost:5173`**. The Vite dev server proxies `/api` requests to `http://localhost:5050`.

---

### 3. Run Automated Tests

To run the xUnit test suite covering the annuity formulas, lump sum growth offset, tax calculators, worked examples, and mutual fund portfolio allocation:

```bash
dotnet test
```

Expected output:
```
Passed!  - Failed: 0, Passed: 14, Skipped: 0, Total: 14, Duration: ~145 ms - GoalFinder.Tests.dll
```

---

## API Endpoints Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/recommendations` | Computes ranked instruments, score breakdown, and monthly SIP split |
| `POST` | `/api/recommendations/scenarios` | Generates 3 smart tenure scenarios (Conservative, Recommended, Relaxed) when timeline is unknown |
| `GET` | `/api/rates` | Returns all active instrument rates, compounding, source citations, and tax rules |
| `PUT` | `/api/rates` | Simulates / updates a single instrument rate in memory |
| `POST` | `/api/rates/save` | Batch-saves and permanently persists custom rates, compounding, sources, and quarter metadata to `rates-config.json` |
| `POST` | `/api/rates/reset` | Resets all rates, compounding, sources, and metadata back to official government circular defaults |
| `GET` | `/api/goals/presets` | Returns the 7 financial goal presets with default horizons and guidance notes |
| `GET` | `/api/features` | Returns active feature flags (`enablePortfolioTracker`) |
| `GET` | `/api/investments` | Returns all investments with optional `?user=`, `?goal=`, `?status=` filters |
| `GET` | `/api/investments/dashboard` | Returns aggregated metrics, goal donut slices, category bars, and maturity timeline |
| `GET` | `/api/investments/{id}` | Returns a single investment record by GUID |
| `POST` | `/api/investments` | Creates a new user investment entry in `investments.json` |
| `PUT` | `/api/investments/{id}` | Updates an existing investment entry |
| `DELETE` | `/api/investments/{id}` | Deletes an investment entry |



### Sample Recommendation Request

```json
POST /api/recommendations
Content-Type: application/json

{
  "goalType": "ChildEducationMarriage",
  "targetAmount": 2500000,
  "horizonMonths": 144,
  "riskMode": "Growth",
  "desiredEquityPercent": 65,
  "taxRegime": "Old",
  "userTaxSlabPercent": 20,
  "hasDaughterUnder10": true,
  "currentSavings": 0
}
```

---

## In-UI Rate Configuration & Quarterly Resets

- Small-savings rates (PPF, SSY, SCSS, NSC, Post Office TD/MIS, KVP) are notified quarterly by the Ministry of Finance around:
  - **30 September**, **31 December**, **31 March**, **30 June**.
- **Configurable directly from the UI**:
  - Click **"View / Edit Rate Configuration"** in the top navigation or bottom footer.
  - Search or filter instruments by category (**Govt / Sovereign, Bank Deposits, Debt Funds, Equity Funds, Hybrid, Gold & Others**).
  - Modify annual interest rates / expected returns (`% p.a.`), compounding frequencies (`Annually`, `Quarterly`, `Monthly`, `At Maturity`, `None`), and official circular citations.
  - Update the active **Quarter Tag** (e.g. `Q4-2026 (Oct–Dec)`) and freshness notes.
  - Click **"Save All Changes"** to immediately persist changes to `rates-config.json` on the server and trigger an instantaneous recalculation of your active portfolio.
  - Click **"Reset Defaults"** at any time to restore the built-in official Ministry of Finance circular benchmarks.

---

## Disclaimer

**GoalFinder is an educational and mathematical planning tool, not SEBI-registered financial advisory.**
All returns, risk scores, tax calculations, and asset allocation percentages are illustrative and based on published government notifications and historical market benchmarks for the Jul–Sep 2026 quarter. For large sums or complex personal tax situations, consult a qualified Chartered Accountant (CA) or a SEBI-registered Investment Adviser (RIA).
