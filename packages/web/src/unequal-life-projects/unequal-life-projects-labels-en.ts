// FAMA-97 (D1362): the unequal-life projects page's English text, downloaded with its lazy chunk.
// The Chinese text is unequal-life-projects-labels.ts; the entry adds only
// `shell.unequalLifeProjects`.
export const unequalLifeProjectsEn = {
  "ulp.title": "Mutually exclusive projects with unequal lives",
  "ulp.description":
    "Compare two mutually exclusive projects with unequal lives: find each one's net present value and equivalent annuity, then repeat both over a common period and find the net present value again; the two methods rank the projects the same way.",
  "ulp.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "ulp.privacy":
    "Sent to AI: both projects' investment, annual cash flow and life, the cost of capital, and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "ulp.teachingTitle": "Teaching tip",
  "ulp.inputs": "Inputs",
  "ulp.assume.units":
    "Enter both lives as whole years and every other value with at most 2 decimal places; no sign.",
  "ulp.projectA": "Project A",
  "ulp.projectB": "Project B",
  "ulp.discounting": "Discounting",
  "ulp.investmentA": "Project A investment",
  "ulp.annualCashFlowA": "Project A annual cash flow",
  "ulp.lifeA": "Project A life (years)",
  "ulp.investmentB": "Project B investment",
  "ulp.annualCashFlowB": "Project B annual cash flow",
  "ulp.lifeB": "Project B life (years)",
  "ulp.discountRate": "Cost of capital (%)",
  "ulp.sample": "Load teaching sample MA-45",
  "ulp.explain": "Interpret unequal-life projects",
  "ulp.pending": "Interpreting.",
  "ulp.outOfScope": "Outside this page; change the inputs first",
  "ulp.fixField": "Fix “{field}” first.",
  "ulp.missingField": "“{field}” is missing; fill in every input to see the result.",
  "ulp.stale": "Inputs changed; interpret again",
  "ulp.issue.required": "Enter a value.",
  "ulp.issue.invalid": "Enter a number with at most 2 decimal places and 20 characters.",
  "ulp.issue.whole": "Enter a whole number of at most 20 characters.",
  "ulp.issue.range": "Must be between {min} and {max}.",
  "ulp.rule.same_life":
    "Both lives are equal, so compare net present values directly; outside this page, change the inputs",
  "ulp.results": "Results",
  "ulp.commonLife": "Common period: {years} years",
  "ulp.table": "Equivalent annuity and common period",
  "ulp.col.item": "Item",
  "ulp.col.projectA": "Project A",
  "ulp.col.projectB": "Project B",
  "ulp.row.annuityFactor": "Annuity factor",
  "ulp.row.netPresentValue": "Net present value",
  "ulp.row.equivalentAnnuity": "Equivalent annuity",
  "ulp.row.timesInvested": "Times invested over the common period",
  "ulp.row.commonPeriodValue": "NPV over the common period",
  "ulp.rounding":
    "Each value is rounded once from its exact value; judgments use exact values, so a net present value shown as 0.00 may be slightly above or below zero, and annuities that look equal may still differ.",
  "ulp.simplified": "Teaching simplifications:",
  "ulp.simplified.exclusive": "The two projects are mutually exclusive: only one can be chosen.",
  "ulp.simplified.cashFlow":
    "Each project's investment is paid once at the start, its net cash flow is the same at the end of every year, and nothing is left at the end of its life.",
  "ulp.simplified.rate": "Both projects are discounted at the same cost of capital.",
  "ulp.simplified.commonLife":
    "The common period is the least common multiple of the two lives; each project is assumed to be repeated unchanged, with the same cash flows.",
  "ulp.simplified.reject":
    "When both net present values are below zero, neither project is acceptable; mutually exclusive projects with equal lives compare net present values directly and are outside this page.",
  "ulp.simplified.journal": "This page creates no journal.",
  "ulp.simplified.exact":
    "Each value is rounded once from its exact value; every judgment uses exact values.",
} as const;

export type UnequalLifeProjectsKey = keyof typeof unequalLifeProjectsEn;
