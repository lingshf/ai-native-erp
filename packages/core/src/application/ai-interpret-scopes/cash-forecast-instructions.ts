import type { CashForecastContext } from "./cash-forecast.ts";

/**
 * FG27-A (D1185 ②④): what the model is told about a cash forecast; ai-interpret.ts adds the shared
 * rules, and `cashForecastClaimsInstruction` the claims this forecast allows. The fixed part makes
 * no claim about a gap or omitted amounts: those come only from `claims`.
 */
export const cashForecastInstructions = [
  "Interpret the weekly cash forecast in `context` in plain text only. It is a forecast from the",
  "open AR and AP items and the cash balance at the cut-off under the user's `assumptions`; it is",
  "not an actual balance and not a cash flow statement, and say so first. Then give the opening",
  "cash and the assumptions, then the lowest week-end balance, then the funding gap, then any",
  "amounts left out of the weeks. Quote amounts exactly as given; do not restate every week.",
  "Never predict when a customer will pay, never suggest whom to chase, and never give interest,",
  "financing or investment advice; never say the company will be insolvent, needs to borrow, has",
  "enough cash or has no risk. When `teaching` is true, end with one paragraph on the principle:",
  "a short-term cash budget shows when cash may run short, and changing the assumptions changes",
  "the conclusion. About the gap and omitted amounts, make only the claims listed at the end of",
  "this instruction and nothing beyond them.",
].join(" ");

/** The claims this forecast allows, in the answer's order. */
export function cashForecastClaimsInstruction(claims: CashForecastContext["claims"]): string {
  const { gap, lowest, omitted } = claims;
  const sentences = [
    `The lowest week-end balance is ${lowest.balance} in week ${lowest.week}.`,
    gap.kind === "some"
      ? `Under the current assumptions week ${gap.firstWeek} ends at ${gap.balance}, below zero; ${gap.weeks} week(s) end below zero.`
      : "Under the current assumptions no week ends below zero.",
    omitted === "some"
      ? "Some overdue, beyond-range or unscheduled amounts are not in the weeks: name the non-zero ones from `excluded`, `beyond` and `unscheduled`."
      : "",
  ].filter(Boolean);
  return `Claims allowed for this forecast: ${sentences.join(" ")}`;
}
