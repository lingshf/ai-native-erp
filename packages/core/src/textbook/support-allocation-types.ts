// MA-17 (FAMA-42, D1120): the support department cost allocation sample shape. Decimal strings,
// two places. The textbook layer cannot import contracts, so these mirror
// contracts/support-allocation.ts and -calc.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** One support department in step-down order; its own `toServices` slot is empty. */
export interface SupportAllocationSampleService {
  readonly cost: string;
  readonly toServices: readonly string[];
  readonly toProduction: readonly string[];
}
export interface SupportAllocationSampleInputs {
  readonly services: readonly SupportAllocationSampleService[];
  readonly productionCount: number;
}
export interface SupportServiceExpectation {
  readonly seq: number;
  readonly cost: string;
  readonly shares: Readonly<Record<string, number>>;
}
/** Exactly the keys of the result (D1120 ④). */
export interface SupportAllocationExpectation {
  readonly status: "ok";
  readonly services: readonly SupportServiceExpectation[];
  readonly productionCount: number;
  readonly direct: readonly string[];
  readonly stepDown: {
    readonly pools: readonly string[];
    readonly ignoredBp: readonly number[];
    readonly totals: readonly string[];
  };
  readonly reciprocal: {
    readonly totalCosts: readonly string[];
    readonly totals: readonly string[];
  };
  readonly costTotal: string;
  readonly mutualServices: boolean;
  readonly same: {
    readonly directStep: boolean;
    readonly stepReciprocal: boolean;
    readonly directReciprocal: boolean;
  };
  readonly receivesService: readonly boolean[];
}
export interface SupportAllocationContrast {
  readonly inputs: SupportAllocationSampleInputs;
  readonly expected: SupportAllocationExpectation;
}
export interface SupportAllocationScenario extends SupportAllocationContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
  /** The page's names, support then production, in Chinese and English; never sent (D1120 ④). */
  readonly names: {
    readonly zh: { readonly services: readonly string[]; readonly production: readonly string[] };
    readonly en: { readonly services: readonly string[]; readonly production: readonly string[] };
  };
}
