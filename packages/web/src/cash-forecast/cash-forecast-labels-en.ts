// FG27-A (D1185): the cash forecast page's English text, downloaded with its lazy chunk. The
// Chinese text is cash-forecast-labels.ts; the entry adds only `shell.cashForecast`.
export const cashForecastEn = {
  "cf.title": "Cash forecast",
  "cf.description":
    "Spreads today's open receivables and payables over the coming weeks by their due dates and your assumptions. Read-only: nothing is posted or saved.",
  "cf.note":
    "A forecast is neither actual cash nor a cash flow statement: it reads only today's open items and cash account balances and spreads them over the coming weeks by your assumptions; no journal is created and nothing is saved.",
  "cf.cutoff":
    "Forecast from the books at the end of {cutoff}; receipts and payments posted after it are not included.",
  "cf.fx":
    "Foreign-currency items count at their accounting-currency balance; no rates are forecast.",
  "cf.teachingTitle": "Teaching tip",
  "cf.teaching":
    "A short-term cash budget shows the weeks in which payments outrun receipts, so that a shortfall can be planned for in time. Change the assumptions and the conclusion changes with them.",
  "cf.assumptions": "Assumptions",
  "cf.month": "Start month",
  "cf.weeks": "Weeks",
  "cf.arDelay": "Receipt delay, days (AR)",
  "cf.apDelay": "Payment delay, days (AP)",
  "cf.overdue": "Overdue items",
  "cf.overdue.firstWeek": "Count in week 1",
  "cf.overdue.exclude": "Leave out, shown apart",
  "cf.issue.required": "Required.",
  "cf.issue.month": "Use YYYY-MM.",
  "cf.issue.monthRange": "Month out of range.",
  "cf.issue.integer": "Enter a whole number.",
  "cf.issue.range": "Must be between {min} and {max}.",
  "cf.refresh": "Refresh",
  "cf.generatedAt": "Read at {time}",
  "cf.snapshot": "Snapshot {fingerprint}",
  "cf.updated": "The data has been updated",
  "cf.result": "Forecast",
  "cf.explain": "Interpret the cash forecast",
  "cf.pending": "Interpreting.",
  "cf.fixFields": "Correct the assumptions first",
  "cf.calculating": "Calculating",
  "cf.noResult": "No forecast to interpret",
  "cf.staleAnswer": "The assumptions or data have changed; interpret again",
  "cf.staleBooks": "The books have changed; refresh before interpreting",
  "cf.amountRange":
    "An amount is beyond what can be shown (±999,999,999,999.99), so no forecast is shown.",
  "cf.period": "The month before the start month is not one of the company's periods.",
  "cf.empty": "No open items to schedule",
  "cf.opening": "Opening cash",
  "cf.weeksTable": "Forecast by week",
  "cf.week": "Week {n}",
  "cf.col.week": "Week",
  "cf.col.dates": "Dates",
  "cf.col.inflow": "Inflow",
  "cf.col.outflow": "Outflow",
  "cf.col.net": "Net",
  "cf.col.balance": "Closing balance",
  "cf.belowZero": "below zero",
  "cf.outsideTable": "Amounts not in any week",
  "cf.unscheduled": "Unscheduled (credits, advances)",
  "cf.excluded": "Overdue, left out",
  "cf.beyond": "Beyond the horizon",
  "cf.lowest": "Lowest balance: week {week}, {balance}.",
  "cf.gap.some":
    "On the current assumptions the balance at the end of week {week} is forecast at {balance}, below zero; {count} week(s) in all are below zero.",
  "cf.gap.none":
    "On the current assumptions no week ends below zero; the lowest is {balance} in week {week}.",
  "cf.omitted":
    "Further overdue, beyond-horizon or unscheduled amounts are not in any week; see the table below.",
} as const;

export type CashForecastKey = keyof typeof cashForecastEn;
