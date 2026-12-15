// FAMA-58 (D1217): shared helpers for FA-29's core tests — the page's calculation of a wire input
// and its field issues as "field code" (a year row's path joins as "left.1").
import {
  calculateShareBasedPayment,
  type ShareBasedPaymentFigures,
  type ShareBasedPaymentInput,
} from "@erp/core/application";

/** The figures of a valid input. */
export function figuresOf(input: ShareBasedPaymentInput): ShareBasedPaymentFigures {
  const result = calculateShareBasedPayment(input);
  if (result.status !== "calculated") throw new Error(`no figures for ${JSON.stringify(input)}`);
  return result;
}

/** Each field issue as "field code", in Tab order; empty when the input calculates. */
export function codesOf(input: ShareBasedPaymentInput): string[] {
  const result = calculateShareBasedPayment(input);
  return result.status === "fieldIssues"
    ? result.issues.map(({ path, code }) => `${path.join(".")} ${code}`)
    : [];
}

/** The claims as one line, "reversal exercise". */
export const claimLine = ({ claims }: ShareBasedPaymentFigures) =>
  `${claims.reversal} ${claims.exercise}`;

/** Every claim combination, reversal by exercise (D1217: all six are reachable). */
export const everyCombination = ["none", "some"].flatMap((reversal) =>
  ["none", "partial", "full"].map((exercise) => `${reversal} ${exercise}`),
);
