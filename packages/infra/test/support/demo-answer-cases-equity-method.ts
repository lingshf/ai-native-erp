import { type AiInterpretContext, calculateEquityMethod } from "@erp/core/application";
import {
  fa12Contrasts,
  fa12EquityMethod,
  fa12OutOfRange,
  fa12Widest,
  type EquityMethodSampleInputs,
} from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-30 (D1042, D990): the `equityMethod` scope's cases for the demo answer length guard: the
// sample, every contrast and the task book's longest context ("五笔大额"), all five entries with
// the most digits. Field-by-field widening is not used: the whole-set rule refuses most of it.
const samples: readonly (readonly [string, EquityMethodSampleInputs])[] = [
  ["FA-12", fa12EquityMethod.inputs],
  ...Object.entries(fa12Contrasts).map(([name, { inputs }]) => [`FA-12 ${name}`, inputs] as const),
  ["FA-12 out of range", fa12OutOfRange.inputs],
  ["FA-12 widest (five large entries)", fa12Widest.inputs],
];

export const equityMethodAnswerCases: readonly AnswerCase[] = samples.map(([name, inputs]) => ({
  name,
  context: {
    scope: "equityMethod",
    teaching: true,
    language: "zh",
    inputs,
    result: calculateEquityMethod(inputs),
  } satisfies AiInterpretContext,
}));
