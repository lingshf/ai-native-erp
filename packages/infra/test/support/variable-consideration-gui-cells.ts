// FAMA-90 (D1340): FA-44's result tables, claim sentences and the answer's estimates sentence as
// the GUI tests expect them, each amount and probability written by `money()` (D1228). Shared by
// variable-consideration-gui (the page) and the teaching-sample E2E and FA walk through it.
import {
  variableConsiderationClaimFigures,
  variableConsiderationClaimText,
  variableConsiderationFieldText,
} from "@erp/core/contracts/variable-consideration";
import type {
  VariableConsiderationContrast,
  VariableConsiderationSampleInputs,
} from "@erp/core/textbook";
import type { Language } from "../../../web/src/ui/index.ts";
import { money } from "./textbook-walkthrough.ts";

/** A table's label key, in the order the page shows them. */
export type TableKey = "vc.outcomes" | "vc.price";
export const TABLES = ["vc.outcomes", "vc.price"] as const satisfies readonly TableKey[];

type NumberField = Exclude<keyof VariableConsiderationSampleInputs, "method">;
/** A typed value to the cent, as the page echoes an input. */
const typed = (inputs: VariableConsiderationSampleInputs, name: NumberField) =>
  money(variableConsiderationFieldText(inputs[name]));

/** The two claim sentences, amounts by `money()`. */
export function claimSentences(
  language: Language,
  { inputs, expected }: VariableConsiderationContrast,
) {
  const source = {
    ...expected,
    constraintAmount: variableConsiderationFieldText(inputs.constraintAmount),
  };
  return variableConsiderationClaimText(
    language,
    expected.claims,
    variableConsiderationClaimFigures(source, money),
  );
}

/** The answer's estimates sentence (D1340 方法句): E, M and the chosen estimate. */
export function estimatesSentence(language: Language, { expected }: VariableConsiderationContrast) {
  const [e, m, x] = [expected.expectedValue, expected.mostLikely, expected.estimate].map(money);
  return language === "zh"
    ? `期望值 ${e}，最可能发生金额 ${m}，按所选方法估计的可变对价为 ${x}。`
    : `Expected value ${e}; most likely amount ${m}; the chosen method estimates ${x}.`;
}

/**
 * Each table's figure cells, top to bottom, left to right: the outcomes' amount, probability and
 * weighted amount, then E (the total row leaves its amount and probability empty, not figures);
 * then the eight rows of the transaction price.
 */
export function tableCells({ inputs, expected: e }: VariableConsiderationContrast): string[][] {
  const outcomes = ([1, 2, 3] as const).flatMap((n) => [
    typed(inputs, `amount${n}`),
    typed(inputs, `probability${n}`),
    money(e.weighted[`outcome${n}`]),
  ]);
  const price = [
    money(e.expectedValue),
    money(e.mostLikely),
    money(e.estimate),
    typed(inputs, "constraintAmount"),
    money(e.constrained),
    money(e.included),
    typed(inputs, "fixedConsideration"),
    money(e.transactionPrice),
  ];
  return [[...outcomes, money(e.expectedValue)], price];
}
