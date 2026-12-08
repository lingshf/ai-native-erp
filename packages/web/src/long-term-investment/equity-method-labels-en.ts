// FAMA-30 (D1042): the equity-method page's English text, downloaded with its lazy chunk. The
// Chinese text is equity-method-labels.ts; the entry adds only `shell.equityMethod`.
export const equityMethodEn = {
  "equityMethod.title": "Equity method investment",
  "equityMethod.description":
    "Under the equity method the investment's carrying amount follows the investee's net assets: the investor recognises its share of the investee's profit or loss and other comprehensive income, and a cash dividend reduces the carrying amount rather than being income.",
  "equityMethod.noJournal":
    "Calculated in the browser only: it reads nothing from the company's books and creates no journal.",
  "equityMethod.teachingTitle": "Teaching note",
  "equityMethod.teaching":
    "A cost below the share of the investee's fair net assets is a bargain gain in non-operating income; a cost above it is goodwill kept inside the cost. After that the investment moves with the investee: share of OCI, less dividends, plus the share of profit or loss.",
  "equityMethod.inputs": "Inputs",
  "equityMethod.assumptionsTitle": "Assumptions:",
  "equityMethod.assumption.influence":
    "The investor has significant influence or joint control, holding 20 %–50 % (this page does not judge whether it has significant influence).",
  "equityMethod.assumption.fairValue":
    "On acquisition the investee's identifiable assets and liabilities are at fair value equal to book value (no fair value adjustments, no adjustment of net income).",
  "equityMethod.assumption.scope":
    "No transactions between the two (no unrealised profit eliminated); no impairment; no further investment, disposal or change of method.",
  "equityMethod.assumption.order":
    "One financial year: acquisition first, then other comprehensive income → cash dividends → profit or loss.",
  "equityMethod.assumption.loss":
    "A net loss is recognised only down to a zero carrying amount; there are no other long-term interests in the investee, and the excess is kept in a memorandum.",
  "equityMethod.block.acquisition": "Acquisition",
  "equityMethod.block.year": "This year at the investee",
  "equityMethod.field.cost": "Initial investment cost (price paid)",
  "equityMethod.field.investeeFairNetAssets": "Investee's identifiable net assets at fair value",
  "equityMethod.field.ownershipPercent": "Ownership (%)",
  "equityMethod.field.investeeNetIncome": "Investee's net income (loss negative)",
  "equityMethod.field.investeeOci": "Investee's other comprehensive income (decrease negative)",
  "equityMethod.field.investeeDividends": "Cash dividends declared by the investee",
  "equityMethod.sample": "Fill in teaching sample FA-12",
  "equityMethod.issue.invalid_decimal": "Enter a number with at most 2 decimal places.",
  "equityMethod.issue.too_small": "Must be at least {min}.",
  "equityMethod.issue.too_large": "Must be at most {max}.",
  "equityMethod.incomplete": "The results show once every input is filled in.",
  "equityMethod.outOfRange":
    "The shares of cash dividends and other comprehensive income exceed the investment's carrying amount, which is outside this page's scope.",
  "equityMethod.explain": "Explain this investment",
  "equityMethod.explainBlocked": "AI explains complete results only.",
  "equityMethod.explainOutOfRange":
    "The carrying amount would fall below zero; nothing to explain.",
  "equityMethod.results": "Results",
  "equityMethod.initial": "Initial measurement",
  "equityMethod.share": "Share of the investee's fair net assets (fair value × ownership)",
  "equityMethod.compare": "Cost {cost} against the share {share}",
  "equityMethod.effect.bargain":
    "Bargain gain {amount}: in non-operating income, cost raised to the share",
  "equityMethod.effect.implicit": "Goodwill {amount}: kept inside the cost, not adjusted",
  "equityMethod.effect.none": "Cost equals the share: neither goodwill nor a bargain gain",
  "equityMethod.initialCarrying": "Initial carrying amount",
  "equityMethod.rollTable": "Carrying amount roll-forward",
  "equityMethod.column.step": "Step",
  "equityMethod.column.share": "Share",
  "equityMethod.column.carrying": "Carrying amount",
  "equityMethod.roll.initial": "Initial",
  "equityMethod.roll.oci": "Share of other comprehensive income",
  "equityMethod.roll.dividends": "Less: share of cash dividends",
  "equityMethod.roll.netIncome": "Share of profit or loss recognised",
  "equityMethod.roll.ending": "Ending",
  "equityMethod.memorandum": "Memorandum only {amount}",
  "equityMethod.excessLoss":
    "The loss share {share} is recognised only down to zero; the excess {amount} is not booked.",
  "equityMethod.componentsTable": "Ending carrying amount by component",
  "equityMethod.component.cost": "Investment cost",
  "equityMethod.component.incomeAdjustment": "Profit or loss adjustment",
  "equityMethod.component.oci": "Other comprehensive income",
  "equityMethod.column.amount": "Amount",
  "equityMethod.profitImpact": "This year's profit impact (bargain gain + investment income)",
  "equityMethod.costMethod": "Cost method, for contrast",
  "equityMethod.costMethodCarrying": "Carrying amount (= cost)",
  "equityMethod.costMethodIncome": "Investment income (= dividend share)",
  "equityMethod.costMethodNote":
    "The cost method is for investments in subsidiaries (control); FA-13's consolidation adjusts it to the equity method on the worksheet.",
  "equityMethod.journal": "Journal preview",
  "equityMethod.journalTable": "Equity method entries (not posted)",
  "equityMethod.column.account": "Account",
  "equityMethod.column.debit": "Debit account",
  "equityMethod.column.credit": "Credit account",
  "equityMethod.step.acquisition": "Acquisition",
  "equityMethod.step.bargainGain": "Bargain gain",
  "equityMethod.step.oci": "Other comprehensive income",
  "equityMethod.step.dividends": "Cash dividends",
  "equityMethod.step.netIncome": "Profit or loss",
  "equityMethod.account.ltiCost": "Long-term equity investment — cost",
  "equityMethod.account.bank": "Bank",
  "equityMethod.account.nonOperatingIncome": "Non-operating income",
  "equityMethod.account.ltiOci": "Long-term equity investment — other comprehensive income",
  "equityMethod.account.oci": "Other comprehensive income",
  "equityMethod.account.dividendsReceivable": "Dividends receivable",
  "equityMethod.account.ltiIncomeAdjustment":
    "Long-term equity investment — profit or loss adjustment",
  "equityMethod.account.investmentIncome": "Investment income",
  "equityMethod.previewOnly": "Preview only, not posted; an entry of zero is not listed.",
  "equityMethod.principlesTitle": "Accounting principles",
  "equityMethod.principlesInfluence":
    "Significant influence — usually 20 %–50 % — means taking part in the investee's policy decisions without controlling them, so the investment follows the investee's net assets.",
  "equityMethod.principlesDividends":
    "The share of profit is already income when the investee earns it; a dividend only returns part of it, so it reduces the carrying amount.",
  "equityMethod.principlesExcessLoss":
    "Losses beyond a zero carrying amount stay in a memorandum and are offset by later profits before any further income is recognised.",
} as const;

export type EquityMethodKey = keyof typeof equityMethodEn;
