// FAMA-62 (D1240): the non-monetary asset exchange page's English text, downloaded with its lazy
// chunk. The Chinese text is nonmonetary-exchange-labels.ts; the entry adds only
// `shell.nonmonetaryExchange`.
export const nonmonetaryExchangeEn = {
  "ne.title": "Non-monetary asset exchange",
  "ne.results": "Results",
  "ne.description":
    "One fixed or intangible asset exchanged for one asset, with or without boot (CAS 7, 2019): the boot ratio, the cost of the asset received and the disposal gain or loss at fair value and at carrying amount, side by side; check every figure by hand.",
  "ne.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "ne.privacy":
    "Sent to AI: the basis you chose, the carrying amount and fair value given up, the boot's direction and amount, the related taxes, and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "ne.teachingTitle": "Teaching tip",
  "ne.teachingSummary":
    "Measured at fair value, the asset given up is in effect sold: its fair value less its carrying amount is a disposal gain or loss. Measured at carrying amount, nothing is recognised and the cost simply carries the old amount forward. Boot paid adds to the cost; boot received reduces it.",
  "ne.inputs": "Inputs",
  "ne.assume.scope":
    "One fixed or intangible asset given up for one asset from one counterparty; the difference goes to asset disposal gains and losses. Inventory, long-term equity investments and exchanges of several assets are not covered.",
  "ne.assume.basis":
    "No means the exchange lacks commercial substance or the fair value cannot be measured reliably; the page still judges the boot ratio by the fair value entered.",
  "ne.assume.ratio":
    "The boot ratio is cut down to whole basis points; whether it is below 25% is judged exactly, not from the shown figure.",
  "ne.assume.disposal":
    "In practice a fixed asset passes through fixed assets in disposal; the preview shows it as one line, asset given up (carrying amount).",
  "ne.assume.vat": "VAT excluded.",
  "ne.basis": "Commercial substance and a reliably measurable fair value",
  "ne.basis.yes": "Yes",
  "ne.basis.no": "No",
  "ne.direction": "Boot",
  "ne.direction.none": "No boot",
  "ne.direction.paid": "Boot paid",
  "ne.direction.received": "Boot received",
  "ne.carryingAmount": "Carrying amount given up C",
  "ne.fairValue": "Fair value given up F",
  "ne.boot.paid": "Boot paid P",
  "ne.boot.received": "Boot received R",
  "ne.fees": "Related taxes T",
  "ne.sample": "Load teaching sample FA-31",
  "ne.explain": "Interpret the non-monetary asset exchange",
  "ne.pending": "Interpreting.",
  "ne.fixFields": "Fix the inputs first",
  "ne.outOfScope": "Outside this page; change the inputs first",
  "ne.incomplete": "Fill in every input to see the result.",
  "ne.stale": "Inputs changed; interpret again",
  "ne.issue.required": "Enter a value.",
  "ne.issue.invalid": "Enter a number with at most 2 decimal places and 20 characters.",
  "ne.issue.range": "Must be between {min} and {max}.",
  "ne.rule.boot_ratio_at_least_25":
    "The boot ratio is 25% or more: not a non-monetary asset exchange, outside this page.",
  "ne.rule.carrying_cost_not_positive":
    "At carrying amount the cost of the asset received would not be positive: outside this page.",
  "ne.measure": "Cost of the asset received and gain or loss",
  "ne.item": "Item",
  "ne.column.fairValue": "At fair value",
  "ne.column.carryingAmount": "At carrying amount",
  "ne.chosen": "This case",
  "ne.compared": "Comparison",
  "ne.cost": "Cost of the asset received",
  "ne.gain": "Gain or loss on the asset given up (gain positive)",
  "ne.notApplicable": "Not applicable",
  "ne.loss": " (loss)",
  "ne.entries": "Entry (preview)",
  "ne.side": "Dr / Cr",
  "ne.account": "Account",
  "ne.amount": "Amount",
  "ne.debit": "Dr",
  "ne.credit": "Cr",
  "ne.total": "Total",
  "ne.account.assetReceived": "Asset received",
  "ne.account.bankBootReceived": "Bank deposits (boot received)",
  "ne.account.assetGivenUp": "Asset given up (carrying amount)",
  "ne.account.bankBootPaid": "Bank deposits (boot paid)",
  "ne.account.bankFees": "Bank deposits (related taxes)",
  "ne.account.disposalGainLoss": "Asset disposal gains and losses",
  "ne.previewOnly": "The entry is a preview only; no journal is created.",
} as const;

export type NonmonetaryExchangeKey = keyof typeof nonmonetaryExchangeEn;
