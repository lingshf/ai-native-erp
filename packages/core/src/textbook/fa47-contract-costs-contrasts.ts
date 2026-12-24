// FA-47 (FAMA-96, D1361): the contrasts, each changing only the fields it names; every figure is a
// constant from design/tasks/FAMA-96-evidence/recompute-fama96.py.
import type { ContractCostsContrast } from "./contract-costs-types.ts";
import {
  type Fa47CostTable,
  type Fa47Row,
  type Fa47TestTable,
  fa47Capitalised,
  fa47Contrast,
  fa47CostTable,
  fa47Monthly,
} from "./fa47-contract-costs.ts";

const zero: Fa47Row = ["0.00", "0.00"];
const cent: Fa47Row = ["0.01", "0.01"];
const twoCents: Fa47Row = ["0.02", "0.02"];
const left = "1000000.00";
/** Table 1's first two rows when the expedient applies: all of A1 is expensed. */
const expensedHead: readonly [Fa47Row, Fa47Row] = [
  ["145000.00", "410000.00"],
  ["145000.00", "50000.00"],
];
const fulfilOnly: Fa47Row = ["0.00", "360000.00"];
/** All of the sample's period amortised: nothing is left to test (e and x1′). */
const fullyAmortised: Fa47CostTable = [
  ...fa47Capitalised,
  fa47Monthly,
  ["120000.00", "360000.00"],
  zero,
];
const fullyAmortisedTest: Fa47TestTable = ["0.00", left, "700000.00", "300000.00", "0.00", "0.00"];
/** Table 2 for the sample's carrying total of 384,000 with other costs to come. */
const sampleTest = (costsToCome: string, difference: string, loss: string, after: string) =>
  ["384000.00", left, costsToCome, difference, loss, after] as const;
const oneCentEach = { otherAcquisitionCost: "0", otherFulfilmentCost: "0", costsToCome: "0" };

/** a–h with the sample witness the eight claim combinations; the rest are edges. */
export const fa47Contrasts: Readonly<Record<string, ContractCostsContrast>> = {
  a: fa47Contrast(
    { costsToCome: "500000" },
    fa47CostTable,
    sampleTest("500000.00", "500000.00", "0.00", "384000.00"),
    ["capitalised", "none"],
  ),
  // The carrying total equals the difference exactly: no impairment.
  "a′": fa47Contrast(
    { costsToCome: "616000" },
    fa47CostTable,
    sampleTest("616000.00", "384000.00", "0.00", "384000.00"),
    ["capitalised", "none"],
  ),
  b: fa47Contrast(
    { costsToCome: "1000000" },
    fa47CostTable,
    sampleTest("1000000.00", "0.00", "384000.00", "0.00"),
    ["capitalised", "full"],
  ),
  // A negative difference impairs no more than the carrying total.
  "b′": fa47Contrast(
    { costsToCome: "1200000" },
    fa47CostTable,
    sampleTest("1200000.00", "-200000.00", "384000.00", "0.00"),
    ["capitalised", "full"],
  ),
  c: fa47Contrast(
    { amortisationMonths: "12", elapsedMonths: "6" },
    [
      ...expensedHead,
      fulfilOnly,
      ["0.00", "30000.00"],
      ["0.00", "180000.00"],
      ["0.00", "180000.00"],
    ],
    ["180000.00", left, "700000.00", "300000.00", "0.00", "180000.00"],
    ["applied", "none"],
  ),
  d: fa47Contrast(
    { amortisationMonths: "13" },
    [
      ...fa47Capitalised,
      ["9230.77", "27692.31"],
      ["110769.23", "332307.69"],
      ["9230.77", "27692.31"],
    ],
    ["36923.08", left, "700000.00", "300000.00", "0.00", "36923.08"],
    ["capitalised", "none"],
  ),
  e: fa47Contrast({ elapsedMonths: "60" }, fullyAmortised, fullyAmortisedTest, [
    "capitalised",
    "nothingToTest",
  ]),
  f: fa47Contrast(
    { amortisationMonths: "12", elapsedMonths: "0", qualifyingFulfilmentCost: "0" },
    [["145000.00", "50000.00"], ["145000.00", "50000.00"], zero, zero, zero, zero],
    ["0.00", left, "700000.00", "300000.00", "0.00", "0.00"],
    ["applied", "nothingToTest"],
  ),
  g: fa47Contrast(
    { amortisationMonths: "12", elapsedMonths: "0", costsToCome: "1000000" },
    [...expensedHead, fulfilOnly, ["0.00", "30000.00"], zero, fulfilOnly],
    ["360000.00", left, "1000000.00", "0.00", "360000.00", "0.00"],
    ["applied", "full"],
  ),
  h: fa47Contrast(
    { amortisationMonths: "6", elapsedMonths: "0" },
    [...expensedHead, fulfilOnly, ["0.00", "60000.00"], zero, fulfilOnly],
    ["360000.00", left, "700000.00", "300000.00", "60000.00", "300000.00"],
    ["applied", "partial"],
  ),
  z: fa47Contrast(
    { elapsedMonths: "0" },
    [...fa47Capitalised, fa47Monthly, zero, fa47Capitalised[2]],
    ["480000.00", left, "700000.00", "300000.00", "180000.00", "300000.00"],
    ["capitalised", "partial"],
  ),
  // m = T is allowed.
  "x1′": fa47Contrast({ elapsedMonths: "60" }, fullyAmortised, fullyAmortisedTest, [
    "capitalised",
    "nothingToTest",
  ]),
  // Each carrying amount is exactly 0.00538… and shows 0.01, yet the total shows 0.01, not 0.02.
  r1: fa47Contrast(
    {
      ...oneCentEach,
      incrementalCost: "0.01",
      qualifyingFulfilmentCost: "0.01",
      amortisationMonths: "13",
      elapsedMonths: "6",
      remainingConsideration: "1",
    },
    [cent, zero, cent, zero, zero, cent],
    ["0.01", "1.00", "0.00", "1.00", "0.00", "0.01"],
    ["capitalised", "none"],
  ),
  // The total 0.02769… shows 0.03 and the impairment 0.00769… shows 0.01, leaving 0.02.
  r2: fa47Contrast(
    {
      ...oneCentEach,
      incrementalCost: "0.02",
      qualifyingFulfilmentCost: "0.02",
      amortisationMonths: "13",
      elapsedMonths: "4",
      remainingConsideration: "0.02",
    },
    [twoCents, zero, twoCents, zero, cent, cent],
    ["0.03", "0.02", "0.00", "0.02", "0.01", "0.02"],
    ["capitalised", "partial"],
  ),
  // The widest figures: 19,999,999.98 and −9,999,999.99 are 13 characters grouped.
  w: fa47Contrast(
    {
      incrementalCost: "9999999.99",
      otherAcquisitionCost: "9999999.99",
      qualifyingFulfilmentCost: "9999999.99",
      otherFulfilmentCost: "9999999.99",
      amortisationMonths: "120",
      elapsedMonths: "0",
      remainingConsideration: "0",
      costsToCome: "9999999.99",
    },
    [
      ["19999999.98", "19999999.98"],
      ["9999999.99", "9999999.99"],
      ["9999999.99", "9999999.99"],
      ["83333.33", "83333.33"],
      zero,
      ["9999999.99", "9999999.99"],
    ],
    ["19999999.98", "0.00", "9999999.99", "-9999999.99", "19999999.98", "0.00"],
    ["capitalised", "full"],
  ),
};
