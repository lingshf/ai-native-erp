// MA-18 (FAMA-44, D1130): the joint products sample shape. Decimal strings, two places; units are
// whole numbers. The textbook layer cannot import contracts, so these mirror
// contracts/joint-products.ts and -calc.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** One joint product as typed; `further` is null when it is sold at split-off. */
export interface JointProductSample {
  readonly quantity: string;
  readonly splitPrice: string;
  readonly further: { readonly cost: string; readonly finalPrice: string } | null;
}
export interface JointProductsSampleInputs {
  readonly jointCost: string;
  readonly products: readonly JointProductSample[];
}
export interface JointProductExpectation {
  readonly seq: number;
  readonly quantity: string;
  readonly splitPrice: string;
  readonly salesValue: string;
  readonly further: { readonly cost: string; readonly finalPrice: string } | null;
  readonly nrv: string;
}
export interface JointDecisionExpectation {
  readonly seq: number;
  readonly increment: string;
  readonly choice: "process" | "sell" | "indifferent";
}
/** Exactly the keys of the result, in order (D1130 ⑤ plus the page's per-unit costs). */
export interface JointProductsExpectation {
  readonly status: "ok";
  readonly jointCost: string;
  readonly products: readonly JointProductExpectation[];
  readonly physical: readonly string[];
  readonly salesValue: readonly string[];
  readonly netRealisable: readonly string[];
  readonly same: {
    readonly physicalSales: boolean;
    readonly salesNrv: boolean;
    readonly physicalNrv: boolean;
  };
  readonly decisions: readonly JointDecisionExpectation[];
  readonly unitCosts: {
    readonly physical: readonly string[];
    readonly salesValue: readonly string[];
    readonly netRealisable: readonly string[];
  };
}
export interface JointProductsContrast {
  readonly inputs: JointProductsSampleInputs;
  readonly expected: JointProductsExpectation;
}
export interface JointProductsScenario extends JointProductsContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
  /** The page's product names in Chinese and English; never sent (D1130 ⑤). */
  readonly names: { readonly zh: readonly string[]; readonly en: readonly string[] };
}
