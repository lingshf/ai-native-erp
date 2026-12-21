// FAMA-56 (D1195): the cost of capital page's English text, downloaded with its lazy chunk. The
// Chinese text is cost-of-capital-labels.ts; the entry adds only `shell.costOfCapital`.
export const costOfCapitalEn = {
  "coc.title": "Weighted average cost of capital",
  "coc.results": "Results",
  "coc.description":
    "Two estimates of the cost of equity, the CAPM and the dividend growth model, the after-tax cost of debt, and the WACC on each estimate with market-value weights; check every figure by hand.",
  "coc.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "coc.privacy":
    "Sent to AI: your risk-free rate, beta, market return, dividend, share price, growth rate, pre-tax cost of debt, tax rate, the market values of debt and equity, and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "coc.teachingTitle": "Teaching tip",
  "coc.teachingSummary":
    "Each estimate and the after-tax cost of debt is rounded once to 0.01%; each WACC uses the exact market-value weights and is rounded once. The tax shield is the exact debt weight × (rd − after-tax rd), so it may differ from what the shown figures give.",
  "coc.inputs": "Inputs",
  "coc.assume.sources":
    "Debt and common equity are the only sources of capital, no preferred stock; the weights use the market values you enter.",
  "coc.assume.debtRate":
    "Enter the pre-tax cost of debt directly (usually the yield to maturity); this page does not compute it.",
  "coc.assume.dividend":
    "D1 is next period's expected dividend per share; from D0, the dividend just paid, convert with D1 = D0 × (1 + g) first; this page does not convert.",
  "coc.assume.rounding":
    "Before rounding the dividend growth estimate always exceeds g; rounded to 0.01 percentage point it may show equal to g, which is only display precision.",
  "coc.capm": "Cost of equity: CAPM",
  "coc.ddm": "Cost of equity: dividend growth model",
  "coc.debt": "Debt and capital structure",
  "coc.riskFree": "Risk-free rate Rf (%)",
  "coc.beta": "Beta β",
  "coc.marketReturn": "Market return Rm (%)",
  "coc.dividend": "Next period's expected dividend per share D1",
  "coc.price": "Price per share P0",
  "coc.growth": "Dividend growth rate g (%)",
  "coc.debtRate": "Pre-tax cost of debt rd (%)",
  "coc.taxRate": "Tax rate T (%)",
  "coc.debtValue": "Market value of debt D",
  "coc.equityValue": "Market value of equity E",
  "coc.sample": "Load teaching sample MA-23",
  "coc.explain": "Interpret the weighted average cost of capital",
  "coc.pending": "Interpreting.",
  "coc.fixFields": "Fix the inputs first",
  "coc.incomplete": "Fill in every input to see the result.",
  "coc.stale": "Inputs changed; interpret again",
  "coc.issue.required": "Enter a value.",
  "coc.issue.invalid": "Enter a number with at most 2 decimal places.",
  "coc.issue.range": "Must be between {min} and {max}.",
  "coc.issue.belowRiskFree": "The market return cannot be below the risk-free rate.",
  "coc.estimate": "Estimate",
  "coc.equityCost": "Cost of equity",
  "coc.wacc": "WACC",
  "coc.capmRow": "CAPM",
  "coc.ddmRow": "Dividend growth model",
  "coc.afterTaxDebt": "After-tax cost of debt",
  "coc.debtWeight": "Debt weight",
  "coc.equityWeight": "Equity weight",
  "coc.taxShield": "Tax shield (percentage points)",
} as const;

export type CostOfCapitalKey = keyof typeof costOfCapitalEn;
