// FAMA-66 (D1261): shared helpers for FA-34's core tests — the page's calculation of a wire input,
// its field issues as "field code", the D990 branch (the two claims) and the claim sentences with
// digits grouped as the page shows them.
import {
  calculateSubsequentEvents,
  type SubsequentEventsFigures,
  type SubsequentEventsInput,
  subsequentEventsClaimFigures,
  subsequentEventsClaimText,
} from "@erp/core/application";

/** The figures of a valid input. */
export function figuresOf(input: SubsequentEventsInput): SubsequentEventsFigures {
  const result = calculateSubsequentEvents(input);
  if (result.status !== "calculated") throw new Error(`no figures for ${JSON.stringify(input)}`);
  return result;
}

/** Each field issue as "field code", in Tab order; empty when the fields are valid. */
export function codesOf(input: SubsequentEventsInput): string[] {
  const result = calculateSubsequentEvents(input);
  return result.status === "fieldIssues"
    ? result.issues.map(({ field, code }) => `${field} ${code}`)
    : [];
}

/** The result's two claims, as one line. */
export const branchOf = (input: SubsequentEventsInput) => {
  const { classification, effect } = figuresOf(input).claims;
  return `${classification} ${effect}`;
};

/** The four reachable D990 branches (D1261 ④). */
export const everyBranch = [
  "adjusting loss_increase",
  "adjusting loss_decrease",
  "adjusting none",
  "non_adjusting none",
];

/** The two branches a non-adjusting event can never reach: its D is always 0. */
export const unreachableBranches = ["non_adjusting loss_increase", "non_adjusting loss_decrease"];

/** "-50000.00" → "-50,000.00", as the page groups digits. */
export const grouped = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/gu, ",");

export type Language = "zh" | "en";

/** The claim sentences of a valid input, the amount grouped. */
export function claimText(language: Language, input: SubsequentEventsInput) {
  const figures = figuresOf(input);
  return subsequentEventsClaimText(
    language,
    figures.claims,
    subsequentEventsClaimFigures(figures, grouped),
  );
}
