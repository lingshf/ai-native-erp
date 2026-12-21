// FAMA-51 (D1166): the high-low page's English text, downloaded with its lazy chunk. The Chinese
// text is high-low-labels.ts; the entry adds only `shell.highLow`.
export const highLowEn = {
  "hl.title": "High-low method",
  "hl.results": "Results",
  "hl.description":
    "Split a mixed cost into y = a + b·x from the periods of highest and lowest activity: b is the variable cost per unit and a the fixed cost; optionally forecast the cost at an activity, and check every figure by hand.",
  "hl.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "hl.privacy":
    "Sent to AI: your periods' activity and cost, the forecast activity, and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "hl.teachingTitle": "Teaching tip",
  "hl.teachingSummary":
    "The high and low points are chosen by activity, not by cost. b = (y high − y low) / (x high − x low) and a = y high − b·x high; the forecast y0 = a + b·x0 uses the unrounded a and b and is rounded once. A forecast outside the observed range is extrapolation; b ≤ 0 or a < 0 means the two periods cannot represent cost behaviour.",
  "hl.inputs": "Inputs",
  "hl.assume.periods":
    "Each row is one period's activity x (a whole number, e.g. machine hours) and its total mixed cost y in yuan; all periods share one relevant range and cost structure.",
  "hl.assume.points":
    "Only the periods of highest and lowest activity are used; the others only show whether those are also the cost extremes and set the forecast's range.",
  "hl.assume.rounding":
    "b shows four decimal places, a and the forecast cost two, each rounded half away from zero.",
  "hl.periods": "Periods",
  "hl.period": "Period {n}",
  "hl.activity": "Activity x",
  "hl.cost": "Total cost y",
  "hl.add": "Add a period",
  "hl.remove": "Remove period {n}",
  "hl.forecastGroup": "Forecast",
  "hl.forecast": "Forecast activity x0",
  "hl.forecastNote": "Leave blank for no forecast.",
  "hl.sample": "Load teaching sample MA-21",
  "hl.explain": "Interpret the high-low method",
  "hl.pending": "Interpreting.",
  "hl.fixFields": "Fix the inputs first",
  "hl.incomplete": "Fill in every input to see the result.",
  "hl.stale": "Inputs changed; interpret again",
  "hl.issue.whole": "Enter a whole number.",
  "hl.issue.amount": "Enter a number with at most 2 decimal places.",
  "hl.issue.range": "Must be between {min} and {max}.",
  "hl.tieHighest": "Periods {rows} share the highest activity.",
  "hl.tieLowest": "Periods {rows} share the lowest activity.",
  "hl.tieNote": "The high and the low point must each be a single period, so there is no result.",
  "hl.points": "High and low points",
  "hl.high": "High point",
  "hl.low": "Low point",
  "hl.figure.period": "Period",
  "hl.breakdown": "Cost breakdown",
  "hl.figure.variableRate": "Variable cost per unit b",
  "hl.figure.fixedCost": "Fixed cost a",
  "hl.figure.forecastCost": "Forecast cost y0",
} as const;

export type HighLowKey = keyof typeof highLowEn;
