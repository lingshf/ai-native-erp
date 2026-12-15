// FAMA-48 (D1141): the provisions page's English text, downloaded with its lazy chunk. The Chinese
// text is provisions-labels.ts; the entry adds only `shell.provisions`.
export const provisionsEn = {
  "prov.title": "Provisions and contingent liabilities",
  "prov.description":
    "Classify an obligation by the likelihood of an outflow, measure its best estimate as the most likely outcome, an expected value or a range's midpoint, discount it and recognise any virtually certain reimbursement as a separate asset; check every figure by hand.",
  "prov.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "prov.privacy":
    "Sent to AI: the measurement basis, outcomes or range, likelihood, discounting and reimbursement data you typed, and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "prov.teachingTitle": "Teaching tip",
  "prov.teachingSummary":
    "Whether to recognise depends on the likelihood of an outflow for the whole obligation, typed on its own: above 50% recognise a provision, above 5% up to 50% only disclose a contingent liability, 5% or less do neither. A reimbursement is recognised only when virtually certain (above 95%), as a separate asset no larger than the provision; it is never deducted from it.",
  "prov.assumption":
    "Assumed, not decided here: a past event has created a present obligation and its amount can be measured reliably (IAS 37 ¶14 (a)(c); CAS 13 article 4). If either fails, do not use this page.",
  "prov.inputs": "Inputs",
  "prov.mode": "Measurement basis",
  "prov.mode.single": "Single obligation (most likely outcome)",
  "prov.mode.population": "Large population (expected value)",
  "prov.mode.range": "Continuous range (midpoint)",
  "prov.modeNote.single":
    "Each row is a possible settlement if there is an outflow, with its relative probability. The most likely outcome is taken as it is: a simplification that does not adjust it as IAS 37 ¶40 asks when other outcomes are mostly higher or lower.",
  "prov.modeNote.population":
    "Each row is the unconditional outcome of every item, including nothing to pay (amount 0); the probabilities add up to 100. Multiply each unit cost by the number of items first.",
  "prov.modeNote.range":
    "Use a range only when every point in it is as likely as any other (IAS 37 ¶39); otherwise use a single obligation or a population.",
  "prov.outcomes": "Possible outcomes",
  "prov.amountHeader.population": "Amount = unit cost × all items (before the probability)",
  "prov.amountHeader.single": "Settlement amount",
  "prov.outcome": "Outcome {n}",
  "prov.field.probability": "Probability %",
  "prov.add": "Add outcome",
  "prov.remove": "Remove outcome {n}",
  "prov.range": "Range",
  "prov.low": "Low end",
  "prov.high": "High end",
  "prov.likelihood": "Likelihood of an outflow %",
  "prov.years": "Years until payment",
  "prov.rate": "Discount rate %",
  "prov.reimbursement": "Expected reimbursement",
  "prov.reimbursementCertainty": "Certainty of reimbursement %",
  "prov.sample": "Load teaching sample FA-24",
  "prov.results": "Provision",
  "prov.explain": "Interpret provision",
  "prov.pending": "Interpreting.",
  "prov.fixFields": "Fix the inputs first",
  "prov.incomplete": "Fill in every input to see the result.",
  "prov.stale": "Inputs changed; interpret again",
  "prov.tie":
    "The most likely outcome is not unique: change the probabilities or use a population.",
  "prov.issue.required": "Required.",
  "prov.issue.invalid": "Enter a number with at most 2 decimal places.",
  "prov.issue.wholeRange": "Must be a whole number from {min} to {max}.",
  "prov.issue.range": "Must be between {min} and {max}.",
  "prov.issue.sum": "The probabilities must add up to exactly 100.",
  "prov.issue.order": "The high end cannot be below the low end.",
  "prov.tier.recognise":
    "The likelihood of an outflow, {p}%, is above 50%: probable, so a provision is recognised.",
  "prov.tier.disclose":
    "The likelihood, {p}%, is above 5% and at most 50%: not recognised, disclosed as a contingent liability.",
  "prov.tier.none":
    "The likelihood, {p}%, is at most 5%: remote, neither recognised nor disclosed.",
  "prov.estimate": "Best estimate",
  "prov.basis": "Basis",
  "prov.basis.mostLikely":
    "The most likely outcome (a simplification, not adjusted under IAS 37 ¶40)",
  "prov.basis.expectedValue": "The expected value",
  "prov.basis.midpoint": "The range's midpoint (every point in it equally likely)",
  "prov.basis.degenerate": "Range ends equal (the amount is certain)",
  "prov.figure.bestEstimate": "Best estimate",
  "prov.figure.disclosed": "Estimated financial effect disclosed",
  "prov.figure.none": "Best estimate (not recognised, not disclosed)",
  "prov.discounting": "Discounting",
  "prov.figure.carrying": "Carrying amount (present value)",
  "prov.figure.firstYearInterest": "First year's interest",
  "prov.reimbursementTable": "Reimbursement",
  "prov.figure.reimbursementAsset": "Reimbursement asset",
  "prov.notApplicable": "Not applicable",
  "prov.undiscounted": "Not applicable (not discounted)",
  "prov.note.discounted":
    "Measured at present value: the carrying amount {carrying} is below the best estimate, and {interest} of interest is recognised in the first year.",
  "prov.note.undiscounted": "Paid now: not discounted, so there is no interest to recognise.",
  "prov.note.discountNoEffect":
    "Measured at present value, but discounting does not change the amount at cent precision: the carrying amount is {carrying}, the same as the best estimate; the first year's interest is {interest}.",
  "prov.note.asset":
    "The reimbursement is virtually certain: recognised as a separate asset of {asset}, not deducted from the provision.",
  "prov.note.capped": "The reimbursement asset is capped at the provision's carrying amount.",
} as const;

export type ProvisionsKey = keyof typeof provisionsEn;
