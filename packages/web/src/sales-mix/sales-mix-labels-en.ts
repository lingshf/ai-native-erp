// FAMA-53 (D1174): the sales-mix page's English text, downloaded with its lazy chunk. The Chinese
// text is sales-mix-labels.ts; the entry adds only `shell.salesMix`.
export const salesMixEn = {
  "sm.title": "Sales mix break-even",
  "sm.results": "Results",
  "sm.description":
    "Treat several products sold in a fixed mix as one mix unit: its contribution W and price S give the break-even mix units, each product's units and the revenue, and those for a target profit; check every figure by hand.",
  "sm.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "sm.privacy":
    "Sent to AI: your products' prices, variable costs and mix counts, the fixed costs, the target profit, and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "sm.teachingTitle": "Teaching tip",
  "sm.teachingSummary":
    "W = Σ m × (p − v) and S = Σ m × p. When W > 0, break-even is F / W mix units, m times that for each product, and revenue F × S / W, rounded once rather than from the shown units. Break-even depends on the mix: a different mix moves it. When W ≤ 0 these formulas do not apply: profit is at most −F (at every volume when W = 0, by selling nothing when W < 0), so with F > 0 nothing breaks even.",
  "sm.inputs": "Inputs",
  "sm.assume.products":
    "Each row is one product: its unit price p, unit variable cost v (yuan) and its mix count m, the units of it in one mix unit (a whole number). All products share one fixed cost F and the mix stays fixed.",
  "sm.assume.rounding":
    "Units show two decimal places (not rounded to whole units), amounts two and the ratio two as a percentage, each rounded half away from zero.",
  "sm.products": "Products",
  "sm.product": "Product {n}",
  "sm.price": "Unit price p",
  "sm.variableCost": "Unit variable cost v",
  "sm.mix": "Mix count m",
  "sm.add": "Add a product",
  "sm.remove": "Remove product {n}",
  "sm.costs": "Fixed costs and target",
  "sm.fixedCosts": "Fixed costs F",
  "sm.targetProfit": "Target profit T",
  "sm.targetNote": "Leave the target blank for break-even only.",
  "sm.sample": "Load teaching sample MA-22",
  "sm.explain": "Interpret the sales mix",
  "sm.pending": "Interpreting.",
  "sm.fixFields": "Fix the inputs first",
  "sm.incomplete": "Fill in every input to see the result.",
  "sm.stale": "Inputs changed; interpret again",
  "sm.issue.whole": "Enter a whole number.",
  "sm.issue.amount": "Enter a number with at most 2 decimal places.",
  "sm.issue.range": "Must be between {min} and {max}.",
  "sm.byProduct": "By product",
  "sm.figure.margin": "Unit contribution cm",
  "sm.figure.breakEvenUnits": "Break-even units",
  "sm.figure.targetUnits": "Target units",
  "sm.mixUnit": "Mix unit",
  "sm.figure.compositeMargin": "Mix unit contribution W",
  "sm.figure.compositePrice": "Mix unit price S",
  "sm.figure.ratio": "Weighted contribution margin ratio",
  "sm.figure.breakEvenComposite": "Break-even mix units",
  "sm.figure.breakEvenRevenue": "Break-even revenue",
  "sm.figure.targetComposite": "Target mix units",
  "sm.figure.targetRevenue": "Target revenue",
} as const;

export type SalesMixKey = keyof typeof salesMixEn;
