// FAMA-91 (D1341): shared helpers for MA-42's core tests — the task book's sample and its
// variants, the page's calculation of a wire input, its field issues as "field code" (or the broken
// whole-set rule), and an oracle written from the task book's formulas, independent of the
// calculation's code: amounts in cents, each ratio as the exact fraction (S − LA) ÷ C rounded once.
import {
  calculateWorkingCapitalFinancing,
  type WorkingCapitalFinancingFigures,
  type WorkingCapitalFinancingInput,
} from "@erp/core/contracts/working-capital-financing";

/** The task book's sample MA-42, in yuan. */
export const sample: WorkingCapitalFinancingInput = {
  longTermAssets: "5000000",
  stableCurrentAssets: "2000000",
  volatileCurrentAssets: "3000000",
  equity: "4000000",
  longTermDebt: "2500000",
  operatingCurrentLiabilities: "1000000",
};

/** The sample with only the given fields changed, as the task book's contrasts are written. */
export const variant = (changes: Partial<WorkingCapitalFinancingInput>) => ({
  ...sample,
  ...changes,
});

/** The figures of a valid input that keeps both whole-set rules. */
export function figuresOf(input: WorkingCapitalFinancingInput): WorkingCapitalFinancingFigures {
  const result = calculateWorkingCapitalFinancing(input);
  if (result.status !== "calculated") throw new Error(`no figures for ${JSON.stringify(input)}`);
  return result;
}

/** Each field issue as "field code", or each broken whole-set rule; empty when valid. */
export function codesOf(input: Partial<WorkingCapitalFinancingInput>): string[] {
  const result = calculateWorkingCapitalFinancing(input as WorkingCapitalFinancingInput);
  if (result.status === "fieldIssues")
    return result.issues.map(({ field, code }) => `${field} ${code}`);
  return result.status === "invalid" ? result.issues.map(({ code }) => code) : [];
}

/** "7500000.00" → "7,500,000.00", as the answers group. */
export const grouped = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/gu, ",");

/** Cents as a two-place decimal string. */
const shown = (cents: bigint) => `${cents / 100n}.${String(cents % 100n).padStart(2, "0")}`;

/** numerator ÷ denominator × 100, rounded half up (both are never negative here), in hundredths. */
const ratio = (numerator: bigint, denominator: bigint) =>
  shown((2n * numerator * 100n + denominator) / (2n * denominator));

/** A text with up to two places in cents. */
const centsOf = (text: string) => {
  const [whole = "0", places = ""] = text.trim().split(".");
  return BigInt(whole + places.padEnd(2, "0"));
};

/** What the task book says the page shows, or the first whole-set rule broken. */
export function oracleOf(input: WorkingCapitalFinancingInput) {
  const [LA, SCA, VCA, EQ, LD, OCL] = [
    input.longTermAssets,
    input.stableCurrentAssets,
    input.volatileCurrentAssets,
    input.equity,
    input.longTermDebt,
    input.operatingCurrentLiabilities,
  ].map(centsOf) as [bigint, bigint, bigint, bigint, bigint, bigint];
  const S = EQ + LD + OCL;
  const invalid = (code: string) => ({ status: "invalid", issues: [{ path: [], code }] });
  if (S < LA) return invalid("long_term_assets_not_covered");
  if (S - LA > 100n * SCA) return invalid("ratio_over_hundred");
  const point = (C: bigint) => {
    const total = LA + C;
    return {
      operatingCurrentAssets: shown(C),
      totalAssets: shown(total),
      temporaryDebt: shown(total > S ? total - S : 0n),
      idleFunds: shown(S > total ? S - total : 0n),
      ratio: ratio(S - LA, C),
    };
  };
  const free = S - LA;
  return {
    status: "calculated",
    longTermSources: shown(S),
    trough: point(SCA),
    peak: point(SCA + VCA),
    claims: {
      strategy: free === SCA ? "matching" : free > SCA ? "conservative" : "aggressive",
      peakBorrowing: LA + SCA + VCA > S ? "some" : "none",
    },
  };
}
