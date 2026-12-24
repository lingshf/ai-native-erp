// MA-45 (FAMA-97, D1362): the task book's contrasts a–i and the width cases w, w″ and w′ (the
// rule breaks x1 and x1′ and the field errors n1–n11 are in ma45-unequal-life-projects.ts), every
// figure from the exact-fraction script design/tasks/FAMA-97-evidence/recompute-fama97.py (D841,
// rule 34). Each contrast is the change, then the common period, project A's column [annuity
// factor, net present value, equivalent annuity, times invested, net present value over the
// common period], project B's column and the claims. The sample and a–g witness the eight claim
// pairs; h's B is exactly zero and still acceptable; i's A annuity shows 0.00 yet is below zero;
// w′'s B net present value shows 0.00 yet is above zero.
import {
  ma45Claims as claims,
  ma45Contrast as contrast,
  ma45SampleA as sampleA,
} from "./ma45-unequal-life-projects.ts";

const max = "9999999.99";
const factorA = "2.4869";
const factorB = "4.3553";
/** Lives 1 and 2 at 10%, as d and e share them. */
const shortLives = {
  investmentA: "100000",
  lifeA: "1",
  investmentB: "210000",
  lifeB: "2",
  discountRate: "10",
};

export const ma45Contrasts = {
  // a. IB 170,000: A is higher both ways.
  agreesA: contrast(
    { investmentB: "170000" },
    "6",
    sampleA,
    [factorB, "4210.43", "966.75", "1", "4210.43"],
    claims("projectA", "agrees"),
  ),
  // b. IB 140,000: B is higher both ways.
  agreesB: contrast(
    { investmentB: "140000" },
    "6",
    sampleA,
    [factorB, "34210.43", "7854.97", "1", "34210.43"],
    claims("projectB", "agrees"),
  ),
  // c. A and B swapped: the choice swaps with them.
  swapped: contrast(
    {
      investmentA: "160000",
      annualCashFlowA: "40000",
      lifeA: "6",
      investmentB: "100000",
      annualCashFlowB: "45000",
      lifeB: "3",
    },
    "6",
    [factorB, "14210.43", "3262.82", "1", "14210.43"],
    [factorA, "11908.34", "4788.52", "2", "20855.25"],
    claims("projectB", "misleads"),
  ),
  // d. Both net present values exactly zero.
  bothZero: contrast(
    { ...shortLives, annualCashFlowA: "110000", annualCashFlowB: "121000" },
    "2",
    ["0.9091", "0.00", "0.00", "2", "0.00"],
    ["1.7355", "0.00", "0.00", "1", "0.00"],
    claims("tie", "agrees"),
  ),
  // e. Equal annuities, unequal net present values.
  equalAnnuities: contrast(
    { ...shortLives, annualCashFlowA: "120000", annualCashFlowB: "131000" },
    "2",
    ["0.9091", "9090.91", "10000.00", "2", "17355.37"],
    ["1.7355", "17355.37", "10000.00", "1", "17355.37"],
    claims("tie", "misleads"),
  ),
  // f. IA 120,000, IB 180,000: both below zero, ranked alike.
  neitherAgrees: contrast(
    { investmentA: "120000", investmentB: "180000" },
    "6",
    [factorA, "-8091.66", "-3253.78", "2", "-14171.04"],
    [factorB, "-5789.57", "-1329.33", "1", "-5789.57"],
    claims("neither", "agrees"),
  ),
  // g. IA 115,000, IB 179,000: both below zero, ranked differently.
  neitherMisleads: contrast(
    { investmentA: "115000", investmentB: "179000" },
    "6",
    [factorA, "-3091.66", "-1243.20", "2", "-5414.47"],
    [factorB, "-4789.57", "-1099.72", "1", "-4789.57"],
    claims("neither", "misleads"),
  ),
  // h. IB 174,210.43: B's net present value is exactly zero, still acceptable.
  zeroB: contrast(
    { investmentB: "174210.43" },
    "6",
    sampleA,
    [factorB, "0.00", "0.00", "1", "0.00"],
    claims("projectA", "agrees"),
  ),
  // i. IA 111,908.35: A's net present value is -0.01 and its annuity shows 0.00.
  belowZeroA: contrast(
    { investmentA: "111908.35" },
    "6",
    [factorA, "-0.01", "0.00", "2", "-0.02"],
    [factorB, "14210.43", "3262.82", "1", "14210.43"],
    claims("projectB", "agrees"),
  ),
  // w. The longest common period, 380 years.
  widestPeriod: contrast(
    {
      investmentA: "0.01",
      annualCashFlowA: max,
      lifeA: "20",
      investmentB: max,
      annualCashFlowB: "0.01",
      lifeB: "19",
      discountRate: "1",
    },
    "380",
    ["18.0456", "180455529.47", "9999999.99", "19", "977202985.14"],
    ["17.2260", "-9999999.82", "-580517.53", "20", "-56728345.90"],
    claims("projectA", "agrees"),
  ),
  // w″. The widest amount: B's value over the common period, 15 characters grouped.
  widestAmount: contrast(
    {
      investmentA: "0.01",
      annualCashFlowA: max,
      lifeA: "11",
      investmentB: max,
      annualCashFlowB: "0.01",
      lifeB: "1",
      discountRate: "1",
    },
    "11",
    ["10.3676", "103676282.37", "9999999.99", "1", "103676282.37"],
    ["0.9901", "-9999999.98", "-10099999.98", "11", "-104713045.10"],
    claims("projectA", "agrees"),
  ),
  // w′. B's net present value is about 0.0011 and shows 0.00.
  aboveZeroB: contrast(
    {
      investmentA: max,
      annualCashFlowA: "0.01",
      lifeA: "1",
      investmentB: "0.01",
      annualCashFlowB: "0.01",
      lifeB: "2",
      discountRate: "50",
    },
    "2",
    ["0.6667", "-9999999.98", "-14999999.98", "2", "-16666666.64"],
    ["1.1111", "0.00", "0.00", "1", "0.00"],
    claims("projectB", "agrees"),
  ),
};
