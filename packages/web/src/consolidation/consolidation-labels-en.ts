// FAMA-31 (D1046): the consolidation worksheet page's English text, downloaded with its lazy chunk.
// The Chinese text is consolidation-labels.ts; the entry adds only `shell.consolidationElimination`.
export const consolidationEn = {
  "consolidation.title": "Consolidation eliminations (worksheet)",
  "consolidation.description":
    "Consolidated statements are not the two companies' statements added together: on the worksheet the parent's cost method is first adjusted to the equity method, then the parent's investment is eliminated against the subsidiary's equity, investment income against the subsidiary's distributions, and the group's internal sales.",
  "consolidation.noJournal":
    "Calculated in the browser only: it reads nothing from the company's books and creates no journal.",
  "consolidation.teachingTitle": "Teaching note",
  "consolidation.teaching":
    "The non-controlling figures are always the total less the parent's share, so they add up exactly. Downstream unrealized profit is borne in full by the parent.",
  "consolidation.inputs": "Inputs",
  "consolidation.assumptionsTitle": "Assumptions:",
  "consolidation.assumption.control":
    "At the start of the year the parent buys control of the subsidiary for cash (not under common control), holding 50.01 %–100.00 %; this page does not judge whether there is control.",
  "consolidation.assumption.fairValue":
    "On acquisition the subsidiary's identifiable assets and liabilities are at fair value equal to book value; the non-controlling interest is measured at its share of net assets.",
  "consolidation.assumption.costMethod":
    "The parent's own books use the cost method: declared cash dividends are investment income.",
  "consolidation.assumption.intraGroup":
    "One downstream inventory sale only (parent to subsidiary), part still held at year end; no unrealized profit from earlier years and no income tax effect.",
  "consolidation.assumption.equity":
    "The subsidiary's equity is one line on the worksheet (share capital, reserves and retained earnings together).",
  "consolidation.block.acquisition": "Acquisition",
  "consolidation.block.year": "Subsidiary this year",
  "consolidation.block.group": "Within the group",
  "consolidation.field.cost": "Parent's cost of the investment (cost of the combination)",
  "consolidation.field.ownershipPercent": "Ownership (%)",
  "consolidation.field.subsidiaryOpeningEquity":
    "Subsidiary's equity on acquisition (= identifiable net assets at fair value)",
  "consolidation.field.subsidiaryNetIncome":
    "Subsidiary's net income this year (negative for a loss)",
  "consolidation.field.subsidiaryDividends": "Cash dividends the subsidiary declared this year",
  "consolidation.field.parentOwnIncome":
    "Parent's own net income (without income from the subsidiary; negative for a loss)",
  "consolidation.field.intraSales": "Parent's sale to the subsidiary",
  "consolidation.field.intraCost": "Parent's cost of those goods",
  "consolidation.field.unsoldPercent": "Share still held by the subsidiary at year end (%)",
  "consolidation.sample": "Fill in teaching sample FA-13",
  "consolidation.issue.invalid_decimal": "Enter a number with at most 2 decimal places.",
  "consolidation.issue.too_small": "Must be at least {min}.",
  "consolidation.issue.too_large": "Must be at most {max}.",
  "consolidation.rule.bargain_purchase":
    "The cost is below the parent's share of net assets: a bargain purchase is not covered on this page (see FA-12).",
  "consolidation.rule.intra_sale_at_loss":
    "The intra-group sale is below its cost: a sale at a loss is not covered on this page.",
  "consolidation.rule.negative_subsidiary_equity":
    "The subsidiary's ending equity (equity on acquisition + net income − dividends) is below zero.",
  "consolidation.rulesTitle": "These inputs are outside this page's scope:",
  "consolidation.incomplete": "Fill in every input to see the results.",
  "consolidation.explain": "Explain this worksheet",
  "consolidation.explainBlocked": "AI explains only a complete result.",
  "consolidation.explainOutOfRange": "These inputs have no result to explain.",
  "consolidation.results": "Results",
  "consolidation.initial": "Initial measurement",
  "consolidation.share": "Parent's share of net assets (S)",
  "consolidation.goodwill": "Goodwill (cost − S)",
  "consolidation.nciAtAcquisition": "Non-controlling interest on acquisition",
  "consolidation.methodsTable": "Cost method to equity method",
  "consolidation.column.item": "Item",
  "consolidation.column.costMethod": "Cost method (parent's books)",
  "consolidation.column.equityMethod": "Equity method (worksheet)",
  "consolidation.method.income": "Investment income",
  "consolidation.method.investment": "Long-term equity investment",
  "consolidation.methodsNote":
    "Equity method: the share of net income {income}, less the dividend share {dividend} already taken as income under the cost method.",
  "consolidation.equity": "Subsidiary's equity and the non-controlling interest",
  "consolidation.subsidiaryEndingEquity": "Subsidiary's ending equity",
  "consolidation.nciEnding": "Ending non-controlling interest",
  "consolidation.nciIncome": "Non-controlling interest in net income",
  "consolidation.unrealizedProfit": "Unrealized profit in the subsidiary's inventory",
  "consolidation.income": "Consolidated net income and its split",
  "consolidation.consolidatedNetIncome": "Consolidated net income",
  "consolidation.attributableToParent": "Attributable to the parent",
  "consolidation.attributableToNci": "Attributable to non-controlling interests",
  "consolidation.journal": "Adjustments and eliminations",
  "consolidation.journalTable": "Worksheet entries (not posted)",
  "consolidation.column.account": "Account",
  "consolidation.column.debit": "Debit",
  "consolidation.column.credit": "Credit",
  "consolidation.side.debit": "Dr",
  "consolidation.side.credit": "Cr",
  "consolidation.total": "Total",
  "consolidation.step.equityAdjustment": "1. Share of net income",
  "consolidation.step.dividendAdjustment": "2. Dividend share",
  "consolidation.step.investmentElimination": "3. Investment against equity",
  "consolidation.step.incomeElimination": "4. Investment income against distributions",
  "consolidation.step.intraSales": "5. Intra-group sale",
  "consolidation.step.unrealizedProfit": "6. Unrealized profit",
  "consolidation.why.equityAdjustment":
    "Adjusts the cost method to the equity method: the parent's share of the subsidiary's net income.",
  "consolidation.why.dividendAdjustment":
    "Takes back the dividend booked as income under the cost method; under the equity method it reduces the investment.",
  "consolidation.why.investmentElimination":
    "Eliminates the parent's investment against the subsidiary's equity; the rest is goodwill and the non-controlling interest.",
  "consolidation.why.incomeElimination":
    "Eliminates the investment income and the non-controlling interest's income against the subsidiary's distributions and the year's retained earnings.",
  "consolidation.why.intraSales":
    "Eliminates the intra-group sale: to the group the goods only moved.",
  "consolidation.why.unrealizedProfit":
    "Eliminates the profit in the goods still held by the subsidiary.",
  "consolidation.account.investment": "Long-term equity investment",
  "consolidation.account.investmentIncome": "Investment income",
  "consolidation.account.subsidiaryEquity": "Subsidiary's equity",
  "consolidation.account.goodwill": "Goodwill",
  "consolidation.account.nci": "Non-controlling interest",
  "consolidation.account.nciIncome": "Non-controlling interest in net income",
  "consolidation.account.distributions": "Distributions to owners",
  "consolidation.account.retainedEarnings": "Retained earnings — this year",
  "consolidation.account.revenue": "Revenue",
  "consolidation.account.costOfSales": "Cost of sales",
  "consolidation.account.inventory": "Inventory",
  "consolidation.previewOnly":
    "Preview only, not posted; zero lines and zero entries are left out, a negative amount moves to the other side.",
  "consolidation.principlesTitle": "Accounting principles",
  "consolidation.principlesControl":
    "A parent that controls a subsidiary brings it into the consolidation scope.",
  "consolidation.principlesEquity":
    "The parent's own books use the cost method; the worksheet first adjusts to the equity method (as in FA-12) so the investment matches the subsidiary's equity and can be eliminated.",
  "consolidation.principlesNci":
    "The non-controlling interest is the part of the subsidiary's net assets the parent does not own; its income is the matching part of net income. Both are the total less the parent's share.",
  "consolidation.principlesUnrealized":
    "Downstream unrealized profit cannot be recognised until the goods leave the group; the parent bears all of it.",
  "consolidation.principlesScope":
    "Consolidation across several entities' books is not on this page.",
} as const;

export type ConsolidationKey = keyof typeof consolidationEn;
