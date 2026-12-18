// FAMA-70 (D1278): shared helpers for MA-29's core tests — the page's calculation of a wire input,
// its field issues as "field code", its whole-set rule codes, the D990 branch (the three claims)
// and the claim sentences with digits grouped and F normalised as the page shows them.
import {
  calculateFundingNeedForecast,
  type FundingNeedForecastFigures,
  type FundingNeedForecastInput,
  fundingNeedForecastClaimFigures,
  fundingNeedForecastClaimText,
  fundingNeedForecastFieldText,
} from "@erp/core/application";

/** The figures of a valid input that meets the whole-set rule. */
export function figuresOf(input: FundingNeedForecastInput): FundingNeedForecastFigures {
  const result = calculateFundingNeedForecast(input);
  if (result.status !== "calculated") throw new Error(`no figures for ${JSON.stringify(input)}`);
  return result;
}

/** Each field issue as "field code", in Tab order; empty when the fields are valid. */
export function codesOf(input: FundingNeedForecastInput): string[] {
  const result = calculateFundingNeedForecast(input);
  return result.status === "fieldIssues"
    ? result.issues.map(({ field, code }) => `${field} ${code}`)
    : [];
}

/** The whole-set rule codes in order; empty when the input calculates or a field is wrong. */
export function ruleCodesOf(input: FundingNeedForecastInput): string[] {
  const result = calculateFundingNeedForecast(input);
  return result.status === "invalid" ? result.issues.map(({ code }) => code) : [];
}

/** The result's three claims, as one line. */
export const branchOf = (input: FundingNeedForecastInput) => {
  const { sales, financing, offsets } = figuresOf(input).claims;
  return `${sales} ${financing} ${offsets}`;
};

/**
 * The fourteen reachable D990 branches (D1278 ④, D1288): unchanged sales leave E = −F − RE ≤ 0,
 * so `unchanged need`, `unchanged surplus absent` and `unchanged none present` cannot happen.
 */
export const everyBranch = [
  ...["increase", "decrease"].flatMap((sales) =>
    ["need", "surplus", "none"].flatMap((financing) =>
      ["present", "absent"].map((offsets) => `${sales} ${financing} ${offsets}`),
    ),
  ),
  "unchanged surplus present",
  "unchanged none absent",
];

/** The one reachable branch no fixed contrast witnesses; only random inputs reach it (D1288). */
export const randomOnlyBranch = "decrease none present";

/** "-20000.00" → "-20,000.00", as the page groups digits. */
export const grouped = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/gu, ",");

export type Language = "zh" | "en";

/** The claim sentences of a valid input, amounts grouped and F as the page echoes it. */
export function claimText(language: Language, input: FundingNeedForecastInput) {
  const figures = figuresOf(input);
  return fundingNeedForecastClaimText(
    language,
    figures.claims,
    fundingNeedForecastClaimFigures(
      figures,
      fundingNeedForecastFieldText(input.financialAssets),
      grouped,
    ),
  );
}
