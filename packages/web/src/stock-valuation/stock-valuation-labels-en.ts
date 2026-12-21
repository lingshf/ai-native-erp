// FAMA-72 (D1290): the stock-valuation page's English text, downloaded with its lazy chunk. The
// Chinese text is stock-valuation-labels.ts; the entry adds only `shell.stockValuation`.
export const stockValuationEn = {
  "sv.title": "Stock valuation",
  "sv.results": "Results",
  "sv.description":
    "Value a share whose dividend does not grow or grows at a constant rate: divide next year's dividend by the required return less the growth rate, then compare the value with the market price. Check every figure by hand.",
  "sv.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "sv.privacy":
    "Sent to AI: the latest dividend, growth rate, required return and market price, and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "sv.teachingTitle": "Teaching tip",
  "sv.teachingSummary":
    "A share is worth the present value of its future dividends. With zero or constant growth that is next year's dividend divided by the required return less the growth rate; whether to buy compares the value with the market price.",
  "sv.inputs": "Inputs",
  "sv.assume.scope":
    "Only ordinary shares held indefinitely whose dividend does not grow or grows at a constant yearly rate, valued just after the latest dividend is paid.",
  "sv.assume.value":
    "Value V = D1 ÷ (rs − g) with D1 = D0 × (1 + g) when the dividend grows at g and rs > g; with g = 0, V = D0 ÷ rs (zero growth, a special case of the same formula).",
  "sv.assume.decision":
    "The required return rs is the return the investor requires; whether to buy compares V with the market price P.",
  "sv.assume.excluded":
    "Transaction costs and taxes are ignored; the expected return is not calculated; negative and two-stage growth are not handled.",
  "sv.group.market": "Dividends and market",
  "sv.dividend": "Latest dividend per share",
  "sv.growthRate": "Dividend growth rate (%)",
  "sv.requiredReturn": "Required return (%)",
  "sv.price": "Market price",
  "sv.sample": "Load teaching sample MA-31",
  "sv.explain": "Interpret the stock valuation",
  "sv.pending": "Interpreting.",
  "sv.outOfScope": "Outside this page; change the inputs first",
  "sv.fixField": "Fix “{field}” first.",
  "sv.missingField": "“{field}” is missing; fill in every input to see the result.",
  "sv.stale": "Inputs changed; interpret again",
  "sv.issue.required": "Enter a value.",
  "sv.issue.invalid": "Enter a number with at most 2 decimal places and 20 characters.",
  "sv.issue.range": "Must be between {min} and {max}.",
  "sv.rule.growth_not_below_return":
    "The growth rate is not below the required return, so the constant-growth model does not apply",
  "sv.valuationTable": "Valuation details",
  "sv.item": "Item",
  "sv.amount": "Amount",
  "sv.signNote": "Negative: the value is below the price.",
  "sv.row.nextDividend": "Expected dividend next year",
  "sv.row.shareValue": "Value per share",
  "sv.row.price": "Less: market price",
  "sv.row.valueLessPrice": "Value less price",
  "sv.exact":
    "The value per share uses the exact next-year dividend; recomputing from the rounded dividend in the table may differ.",
} as const;

export type StockValuationKey = keyof typeof stockValuationEn;
