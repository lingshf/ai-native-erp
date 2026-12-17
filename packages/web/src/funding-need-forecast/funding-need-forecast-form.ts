import {
  calculateFundingNeedForecast,
  type FundingNeedForecastField,
  type FundingNeedForecastFieldCode,
  type FundingNeedForecastInput,
  fundingNeedForecastFieldIssues,
  fundingNeedForecastFieldText,
  fundingNeedForecastFields,
} from "@erp/core/contracts/funding-need-forecast";

// FAMA-70 (D1278): MA-29's form and what the page derives from it without React: the business key
// and the issues by field. The form is the core's input itself: the seven numbers as typed, trimmed.

export type FundingNeedForecastForm = FundingNeedForecastInput;

/** A new page: every field empty. */
export const emptyForm = Object.fromEntries(
  fundingNeedForecastFields.map((field) => [field, ""]),
) as FundingNeedForecastForm;

/** Teaching sample MA-29 (FAMA-70), the same values as `@erp/core/textbook` `ma29Inputs`. */
export const ma29Form: FundingNeedForecastForm = {
  baseSales: "10000000.00",
  forecastSales: "12000000.00",
  operatingAssets: "6000000.00",
  operatingLiabilities: "2000000.00",
  netProfitMargin: "5.00",
  payoutRatio: "40.00",
  financialAssets: "100000.00",
};

/**
 * One field as the stale rule sees it (D1278 a′): whether the core accepts it on its own and its
 * normalised value. Text the format rule refuses stays as typed, so "6000000.001" differs from
 * "6000000" while "6000000.0" and "06000000" are one value, as are "0" and "-0".
 */
function fieldState(value: string, code?: FundingNeedForecastFieldCode) {
  if (code === "required" || code === "invalid") return [false, value] as const;
  return [code === undefined, fundingNeedForecastFieldText(value)] as const;
}

/**
 * The business key: the company and each field's state, so an answer is stale if and only if a
 * field's validity or normalised value changes. It never calls the calculation; the whole-set
 * rule follows from the normalised values.
 */
export function businessKey(company: string, input: FundingNeedForecastInput): string {
  const codes = new Map(
    fundingNeedForecastFieldIssues(input).map(({ field, code }) => [field, code]),
  );
  const states = fundingNeedForecastFields.map((field) =>
    fieldState(input[field] ?? "", codes.get(field)),
  );
  return `${company} ${JSON.stringify(states)}`;
}

/**
 * The core's result — computed here once per render, claims included (S63 rule 30) — and each
 * field's problem. An empty field is not marked, it only keeps the result hidden.
 */
export function issuesByField(form: FundingNeedForecastForm) {
  const calculated = calculateFundingNeedForecast(form);
  const issues = new Map<FundingNeedForecastField, FundingNeedForecastFieldCode>();
  if (calculated.status !== "fieldIssues") return { calculated, issues };
  for (const { field, code } of calculated.issues) {
    if (code !== "required") issues.set(field, code);
  }
  return { calculated, issues };
}
