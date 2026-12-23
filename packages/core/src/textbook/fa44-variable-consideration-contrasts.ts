// FA-44 (FAMA-90, D1340): the contrasts, each changing only the fields it names; every figure is a
// constant from design/tasks/FAMA-90-evidence/recompute-fama90.py.
import {
  type Fa44Claims,
  type Fa44Estimates,
  type Fa44Weighted,
  fa44Contrast,
} from "./fa44-variable-consideration.ts";
import type { VariableConsiderationContrast } from "./variable-consideration-types.ts";

const sampleWeighted: Fa44Weighted = ["0.00", "30000.00", "100000.00"];
const sampleEstimates: Fa44Estimates = ["130000.00", "200000.00", "130000.00"];
const mostLikelyEstimates: Fa44Estimates = ["130000.00", "200000.00", "200000.00"];
const sampleGap: Fa44Claims = ["notBinding", "mostLikelyHigher", "70000.00"];
const bindingGap: Fa44Claims = ["binding", "mostLikelyHigher", "70000.00"];
const reversed = { probability1: "50.00", probability2: "30.00", probability3: "20.00" } as const;
const reversedWeighted: Fa44Weighted = ["0.00", "30000.00", "40000.00"];
const reversedEstimates: Fa44Estimates = ["70000.00", "0.00", "70000.00"];
const allOnThird = { probability1: "0.00", probability2: "0.00", probability3: "100.00" } as const;
const thirdWeighted: Fa44Weighted = ["0.00", "0.00", "200000.00"];
const thirdEstimates: Fa44Estimates = ["200000.00", "200000.00", "200000.00"];
const zeros: Fa44Weighted = ["0.00", "0.00", "0.00"];
const widest = "999999999.99";

/** a–g witness the six claim combinations; h, k, z′, r, l, o, x1′, x2″ and w are edges. */
export const fa44Contrasts: Readonly<Record<string, VariableConsiderationContrast>> = {
  a: fa44Contrast(
    { constraintAmount: "150000.00" },
    sampleWeighted,
    sampleEstimates,
    ["130000.00", "0.00", "1130000.00"],
    sampleGap,
  ),
  b: fa44Contrast(
    { method: "mostLikely", constraintAmount: "300000.00" },
    sampleWeighted,
    mostLikelyEstimates,
    ["200000.00", "0.00", "1200000.00"],
    sampleGap,
  ),
  c: fa44Contrast(
    { method: "mostLikely" },
    sampleWeighted,
    mostLikelyEstimates,
    ["100000.00", "100000.00", "1100000.00"],
    bindingGap,
  ),
  d: fa44Contrast(
    reversed,
    reversedWeighted,
    reversedEstimates,
    ["70000.00", "0.00", "1070000.00"],
    ["notBinding", "expectedHigher", "70000.00"],
  ),
  e: fa44Contrast(
    { ...reversed, constraintAmount: "50000.00" },
    reversedWeighted,
    reversedEstimates,
    ["50000.00", "20000.00", "1050000.00"],
    ["binding", "expectedHigher", "70000.00"],
  ),
  f: fa44Contrast(
    allOnThird,
    thirdWeighted,
    thirdEstimates,
    ["100000.00", "100000.00", "1100000.00"],
    ["binding", "equal", "0.00"],
  ),
  g: fa44Contrast(
    { ...allOnThird, constraintAmount: "200000.00" },
    thirdWeighted,
    thirdEstimates,
    ["200000.00", "0.00", "1200000.00"],
    ["notBinding", "equal", "0.00"],
  ),
  // C = X exactly: not binding.
  h: fa44Contrast(
    { constraintAmount: "130000.00" },
    sampleWeighted,
    sampleEstimates,
    ["130000.00", "0.00", "1130000.00"],
    sampleGap,
  ),
  k: fa44Contrast(
    { constraintAmount: "0.00" },
    sampleWeighted,
    sampleEstimates,
    ["0.00", "130000.00", "1000000.00"],
    bindingGap,
  ),
  // E is exactly 130,000.003: the constrained 0.003 shows as 0.00, yet C < X binds.
  "z′": fa44Contrast(
    { amount2: "100000.01", constraintAmount: "130000.00" },
    sampleWeighted,
    sampleEstimates,
    ["130000.00", "0.00", "1130000.00"],
    bindingGap,
  ),
  // Two rows of exactly 0.005 each show 0.01, while E shows 0.01: the rounding footnote's witness.
  r: fa44Contrast(
    {
      amount1: "0.01",
      probability1: "50.00",
      amount2: "0.01",
      probability2: "50.00",
      amount3: "0.00",
      probability3: "0.00",
      constraintAmount: "1000.00",
    },
    ["0.01", "0.01", "0.00"],
    ["0.01", "0.01", "0.01"],
    ["0.01", "0.00", "1000000.01"],
    ["notBinding", "equal", "0.00"],
  ),
  // The 40% tie shares one amount, so the most likely amount is unique.
  l: fa44Contrast(
    {
      amount2: "200000.00",
      probability1: "20.00",
      probability2: "40.00",
      probability3: "40.00",
      method: "mostLikely",
      constraintAmount: "300000.00",
    },
    ["0.00", "80000.00", "80000.00"],
    ["160000.00", "200000.00", "200000.00"],
    ["200000.00", "0.00", "1200000.00"],
    ["notBinding", "mostLikelyHigher", "40000.00"],
  ),
  o: fa44Contrast(
    {
      fixedConsideration: "0.00",
      amount2: "0.00",
      amount3: "0.00",
      constraintAmount: "0.00",
    },
    zeros,
    ["0.00", "0.00", "0.00"],
    ["0.00", "0.00", "0.00"],
    ["notBinding", "equal", "0.00"],
  ),
  "x1′": fa44Contrast(
    { probability1: "19.99", probability3: "50.01" },
    ["0.00", "30000.00", "100020.00"],
    ["130020.00", "200000.00", "130020.00"],
    ["100000.00", "30020.00", "1100000.00"],
    ["binding", "mostLikelyHigher", "69980.00"],
  ),
  "x2″": fa44Contrast(
    { probability1: "100.00", probability2: "0.00", probability3: "0.00", method: "mostLikely" },
    zeros,
    ["0.00", "0.00", "0.00"],
    ["0.00", "0.00", "1000000.00"],
    ["notBinding", "equal", "0.00"],
  ),
  // The widest figures: T is 16 characters grouped.
  w: fa44Contrast(
    {
      fixedConsideration: widest,
      amount1: widest,
      probability1: "100.00",
      probability2: "0.00",
      probability3: "0.00",
      constraintAmount: widest,
    },
    [widest, "0.00", "0.00"],
    [widest, widest, widest],
    [widest, "0.00", "1999999999.98"],
    ["notBinding", "equal", "0.00"],
  ),
};
