// FAMA-55 (D1192): shared helpers for FA-28's core tests — the page's calculation from a wire
// input, its field codes, and amounts as whole cents.
import {
  type AssetGroupImpairmentFigures,
  type AssetGroupImpairmentForm,
  type AssetGroupImpairmentInput,
  assetGroupImpairmentForm,
  calculateAssetGroupImpairment,
} from "@erp/core/application";

export const cents = (amount: string) => BigInt(amount.replace(".", ""));
export const sum = (values: readonly bigint[]) => values.reduce((a, b) => a + b, 0n);

/** The figures of a valid wire input, through the page's form. */
export function figuresOf(input: AssetGroupImpairmentInput): AssetGroupImpairmentFigures {
  const result = calculateAssetGroupImpairment(assetGroupImpairmentForm(input));
  if (result.status !== "calculated") throw new Error(`no figures for ${JSON.stringify(input)}`);
  return result;
}

/** Each field issue as "path code", in Tab order; empty when the form calculates. */
export function codesOf(form: AssetGroupImpairmentForm): string[] {
  const result = calculateAssetGroupImpairment(form);
  return result.status === "fieldIssues"
    ? result.issues.map(({ path, code }) => `${path.join(".")} ${code}`)
    : [];
}

/** The claims as one line: basis, impairment, goodwill, floor (count) and unallocated. */
export const claimLine = ({ claims }: AssetGroupImpairmentFigures) =>
  `${claims.basis} ${claims.impairment} ${claims.goodwill} ${claims.floor}(${claims.cappedCount}) ${claims.unallocated}`;
