// FAMA-80 (D1316): the sustainable-growth page's English text, downloaded with its lazy chunk. The
// Chinese text is sustainable-growth-labels.ts; the entry adds only `shell.sustainableGrowth`.
export const sustainableGrowthEn = {
  "sg.title": "Sustainable growth rate",
  "sg.description":
    "Work out the growth rate a company can sustain without new shares, on closing balances, and compare it with the planned growth. Check every figure by hand.",
  "sg.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "sg.privacy":
    "Sent to AI: the net profit margin, asset turnover, equity multiplier, retention ratio and planned growth, and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "sg.teachingTitle": "Teaching tip",
  "sg.teachingSummary":
    "Return on equity times retention is how fast equity grows from retained profit; with the four ratios unchanged and no new shares, sales and assets can grow only that fast.",
  "sg.inputs": "Inputs",
  "sg.assume.scope":
    "This page works out the sustainable growth rate on closing balances and compares it with the planned growth.",
  "sg.assume.units":
    "Enter the margin, retention and planned growth as percentages (“40%” is 40), and the turnover and equity multiplier as times.",
  "sg.profitMargin": "Net profit margin (%)",
  "sg.assetTurnover": "Asset turnover (closing)",
  "sg.equityMultiplier": "Equity multiplier (closing)",
  "sg.retentionRatio": "Retention ratio (%)",
  "sg.plannedGrowth": "Planned growth (%)",
  "sg.sample": "Load teaching sample MA-36",
  "sg.explain": "Interpret the sustainable growth rate",
  "sg.pending": "Interpreting.",
  "sg.outOfScope": "Outside this page; change the inputs first",
  "sg.fixField": "Fix “{field}” first.",
  "sg.missingField": "“{field}” is missing; fill in every input to see the result.",
  "sg.stale": "Inputs changed; interpret again",
  "sg.issue.required": "Enter a value.",
  "sg.issue.invalid": "Enter a number with at most 2 decimal places and 20 characters.",
  "sg.issue.range": "Must be between {min} and {max}.",
  "sg.rule.retained_roe_not_below_one":
    "Return on equity × retention is at least 100%; change the inputs",
  "sg.results": "Results",
  "sg.item": "Item",
  "sg.value": "Value",
  "sg.capacity": "Growth capacity",
  "sg.row.returnOnEquity": "Return on equity (%)",
  "sg.row.sustainableGrowth": "Sustainable growth rate (%)",
  "sg.row.requiredRetention": "Required retention ratio (%)",
  "sg.simplified": "Teaching simplifications:",
  "sg.simplified.assumptions":
    "Sustainable growth assumes no new shares and no buybacks, and an unchanged net profit margin, asset turnover, equity multiplier (financial policy) and retention ratio.",
  "sg.simplified.closing": "Asset turnover and the equity multiplier both use closing balances.",
  "sg.simplified.required":
    "The required retention ratio changes retention only; the other three ratios stay as they are.",
  "sg.simplified.rounding":
    "Each value is worked out exactly and rounded on its own to 2 places; the comparison uses exact values, so planned growth may count as above the sustainable growth rate even when both show the same.",
  "sg.simplified.small":
    "A very small return on equity may show 0.00%, while its exact value is still above 0.",
} as const;

export type SustainableGrowthKey = keyof typeof sustainableGrowthEn;
