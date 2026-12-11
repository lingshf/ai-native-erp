// FAMA-26 (D1007): the investment-centre page's English text, downloaded with its lazy chunk.
// The Chinese text is investment-center-labels.ts; the entry adds only `shell.investmentCenter`.
export const investmentCenterEn = {
  "center.title": "Investment centre performance: ROI and residual income",
  "center.description":
    "ROI looks at a rate, residual income at an amount; for the same project the two can give opposite decisions.",
  "center.noJournal":
    "This page only calculates; it reads nothing from the books and creates no journal.",
  "center.teachingTitle": "Teaching note",
  "center.teaching":
    "ROI = operating income ÷ average operating assets = margin × turnover. Residual income = operating income − average operating assets × the required rate.",
  "center.inputs": "Inputs",
  "center.assumptions":
    "Assumptions: operating income and average operating assets belong to the same centre and period; the project's investment all adds to average operating assets and its profit all to operating income; the company sets one required rate for existing assets and the project.",
  "center.block.centre": "This centre",
  "center.block.project": "Proposed project (optional)",
  "center.field.sales": "Sales",
  "center.field.operatingIncome": "Operating income (negative for a loss)",
  "center.field.averageAssets": "Average operating assets",
  "center.field.requiredRate": "Required rate of return (%)",
  "center.field.projectInvestment": "Project investment",
  "center.field.projectIncome": "Project operating income",
  "center.hint.sales": "The centre's sales for the period",
  "center.hint.operatingIncome": "Before interest and tax, for the same period",
  "center.hint.averageAssets": "The average of opening and closing operating assets",
  "center.hint.requiredRate": "Set by the company, the same for the project",
  "center.hint.projectInvestment":
    "All added to average operating assets; leave both empty for none",
  "center.hint.projectIncome": "All added to operating income; may be negative",
  "center.sample": "Load teaching sample MA-13",
  "center.issue.invalid_decimal": "Enter a number with at most 2 decimal places.",
  "center.issue.invalid_percent": "Enter a percentage from 0 to 100 with at most 2 decimal places.",
  "center.issue.too_large": "Above the limit (at most 1,000,000,000,000).",
  "center.issue.too_large_percent": "At most 100%.",
  "center.issue.too_small": "Must be above 0.",
  "center.issue.too_small_signed": "Below the limit (at least −1,000,000,000,000).",
  "center.issue.too_small_percent": "At least 0%.",
  "center.issue.project_incomplete": "Fill in both project fields, or leave both empty.",
  "center.incomplete": "Fill in the four centre fields and the results appear.",
  "center.explain": "Ask AI to explain this evaluation",
  "center.explainBlocked": "Correct the inputs before asking AI.",
  "center.results": "Evaluation",
  "center.table": "The centre now, the project, after accepting it, and the change",
  "center.column.item": "Item",
  "center.column.current": "Now",
  "center.column.project": "Project",
  "center.column.after": "After accepting",
  "center.column.change": "Change",
  "center.row.margin": "Margin",
  "center.row.turnover": "Asset turnover",
  "center.row.operatingIncome": "Operating income",
  "center.row.averageAssets": "Average operating assets",
  "center.row.roi": "Return on investment",
  "center.row.requiredReturn": "Required return",
  "center.row.residualIncome": "Residual income",
  "center.percent": "{value}%",
  "center.times": "{value} times",
  "center.none": "Not applicable",
  "center.noProject": "No project entered: only the centre as it is now is shown.",
  "center.accept": "accept",
  "center.reject": "reject",
  "center.byRoi": "By ROI: ",
  "center.byRoiBasis": " (after accepting {after} {sign} now {now})",
  "center.byRoiBasisTied":
    " (after accepting and now both round to {now}; unrounded, after is slightly lower)",
  "center.byResidualIncome": "By residual income: ",
  "center.byResidualIncomeBasis": " (project residual income {income} {sign} 0)",
  "center.byResidualIncomeBasisTied":
    " (project residual income rounds to {income}; unrounded, it is slightly below 0)",
  "center.conflict": "Goal incongruence",
  "center.measuresDisagree": "The measures disagree",
  "center.conflictTied": " Returns that round to the same figure are compared unrounded.",
  "center.conflictGain":
    "The two measures give opposite decisions: the project's return of {project} is above the company's required {required}, so it is good for the company; but it is below this centre's current {now}, so a manager judged by ROI would reject it.",
  "center.conflictEven":
    "The two measures give opposite decisions: the project's return of {project} just meets the company's required {required}, so the residual income rule accepts it; but it is below this centre's current {now}, so a manager judged by ROI would reject it.",
  "center.conflictReverse":
    "The two measures give opposite decisions: the project's return of {project} is below the company's required {required}, so it is bad for the company; but it is not below this centre's current {now}, so a manager judged by ROI would accept it.",
  "center.principlesTitle": "Accounting principles",
  "center.principlesRoi":
    "ROI = margin × asset turnover: the first two factors of FA-5's DuPont analysis, taken for one investment centre.",
  "center.principlesRi":
    "Residual income is what the centre earns above the company's required return. Any project above the required rate raises it, so a manager judged by it chooses as the company would.",
  "center.principlesLimit":
    "Its limit: it is an amount, so a larger centre tends to show more; do not compare centres of different sizes by it.",
} as const;

export type InvestmentCenterKey = keyof typeof investmentCenterEn;
