// FAMA-78 (D1312): the option-valuation page's English text, downloaded with its lazy chunk. The
// Chinese text is option-valuation-labels.ts; the entry adds only `shell.optionValuation`.
export const optionValuationEn = {
  "ov.title": "Option valuation",
  "ov.description":
    "Value a European call on a stock with a one-period binomial tree, by replication and by risk neutrality, and the put with the same strike by put-call parity. Check every figure by hand.",
  "ov.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "ov.privacy":
    "Sent to AI: the current stock price, up move, down move, strike price and risk-free rate per period, and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "ov.teachingTitle": "Teaching tip",
  "ov.teachingSummary":
    "Buying H shares and borrowing B gives the same payoff as the call, so the call is worth what that portfolio costs; risk-neutral probabilities give the same value.",
  "ov.inputs": "Inputs",
  "ov.assume.scope":
    "This page values one European call with a one-period binomial tree, and the European put with the same strike and expiry by put-call parity.",
  "ov.assume.moves":
    "Enter the down move as a positive number (“falls 20%” is 20). The risk-free rate is for one period, not a year, and must be below the up move.",
  "ov.stockPrice": "Current stock price",
  "ov.upMove": "Up move (%)",
  "ov.downMove": "Down move (%)",
  "ov.strikePrice": "Strike price",
  "ov.riskFreeRate": "Risk-free rate per period (%)",
  "ov.sample": "Load teaching sample MA-35",
  "ov.explain": "Interpret the option valuation",
  "ov.pending": "Interpreting.",
  "ov.outOfScope": "Outside this page; change the inputs first",
  "ov.fixField": "Fix “{field}” first.",
  "ov.missingField": "“{field}” is missing; fill in every input to see the result.",
  "ov.stale": "Inputs changed; interpret again",
  "ov.issue.required": "Enter a value.",
  "ov.issue.invalid": "Enter a number with at most 2 decimal places and 20 characters.",
  "ov.issue.range": "Must be between {min} and {max}.",
  "ov.rule.rate_not_below_up_move":
    "The risk-free rate is not below the up move; change the inputs",
  "ov.results": "Results",
  "ov.item": "Item",
  "ov.value": "Value",
  "ov.payoffs": "Prices and payoffs at expiry",
  "ov.replication": "Replicating portfolio",
  "ov.riskNeutral": "Risk neutrality and the put",
  "ov.row.upPrice": "Up price",
  "ov.row.downPrice": "Down price",
  "ov.row.upPayoff": "Call payoff if up",
  "ov.row.downPayoff": "Call payoff if down",
  "ov.row.hedgeRatio": "Hedge ratio (shares)",
  "ov.row.borrowing": "Borrowing",
  "ov.row.callValue": "Call value (hedge ratio × price − borrowing)",
  "ov.row.upProbability": "Risk-neutral up probability",
  "ov.row.putValue": "Put value",
  "ov.row.intrinsicValue": "Call intrinsic value",
  "ov.row.timeValue": "Call time value",
  "ov.simplified": "Teaching simplifications:",
  "ov.simplified.period":
    "One period only: at expiry the stock has either risen by u% or fallen by d%.",
  "ov.simplified.frictions": "No dividends during the period, and no transaction costs or taxes.",
  "ov.simplified.rate":
    "The risk-free rate r is the rate for one period (not a yearly rate), at which one can borrow or lend.",
  "ov.simplified.european": "The options can be exercised only at expiry (European).",
  "ov.simplified.rounding":
    "Each value is worked out exactly and rounded on its own to 2 places (H and p to 4); multiplying and subtracting the rounded figures in the tables may differ by a few cents.",
  "ov.simplified.probability":
    "The up probability shows 4 decimal places; when it is very small it shows 0.0000, while its exact value is still above 0.",
} as const;

export type OptionValuationKey = keyof typeof optionValuationEn;
