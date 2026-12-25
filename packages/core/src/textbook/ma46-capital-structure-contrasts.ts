// MA-46 (FAMA-99, D1365): the task book's contrasts a–h, the boundary witnesses r, k, w and w′
// and x3′, which just passes the interest rule (the rule breaks x1–x5 and the field errors n1–n12
// are in ma46-capital-structure.ts), every figure from the exact-fraction script
// design/tasks/FAMA-99-evidence/recompute-fama99.py (D841, rule 34). Each contrast is the change,
// then the three plans' rows [cost of equity, equity value, enterprise value, weighted average
// cost of capital], the leverage gain, the claims and, when EBIT or the tax rate changes, the
// after-tax EBIT. The sample and a–g witness the eight claim pairs; r's plan 3 is worth about
// 0.2979 cents more than plan 2 though both show 38,125,000.00; w′'s plan 1 is worth about
// 0.4167 cents and shows 0.00.
import type { CapitalStructureSampleInputs } from "./capital-structure-types.ts";
import {
  type Ma46Change,
  type Ma46Plan,
  ma46Claims as claims,
  ma46Contrast as contrast,
  ma46Inputs,
  ma46SamplePlans as sample,
  withMa46,
} from "./ma46-capital-structure.ts";

type PlanNumber = 1 | 2 | 3;

/** The plans of `inputs` in a new order: plan n of the result is plan order[n − 1] of inputs. */
function reordered(
  inputs: CapitalStructureSampleInputs,
  order: readonly [PlanNumber, PlanNumber, PlanNumber],
): Ma46Change {
  const plan = (to: PlanNumber, from: PlanNumber): Ma46Change => ({
    [`debt${to}`]: inputs[`debt${from}`],
    [`debtRate${to}`]: inputs[`debtRate${from}`],
    [`beta${to}`]: inputs[`beta${from}`],
  });
  return { ...plan(1, order[0]), ...plan(2, order[1]), ...plan(3, order[2]) };
}

/** Case a's betas: they rise fast with debt, so borrowing nothing is best. */
const steepBetas = { beta2: "2", beta3: "2.5" };
const steep = {
  plan1: sample.plan1,
  plan2: ["14.00", "22500000.00", "32500000.00", "11.54"],
  plan3: ["16.00", "14062500.00", "34062500.00", "11.01"],
} as const satisfies Record<string, Ma46Plan>;
const max = "999999999.99";

export const ma46Contrasts = {
  // a. β2 2.00, β3 2.50: plan 1 is best and borrowing adds nothing.
  noDebtBest: contrast(
    steepBetas,
    [steep.plan1, steep.plan2, steep.plan3],
    "0.00",
    claims("plan1", "none"),
  ),
  // b. β3 1.50: plan 3 is best.
  mostDebtBest: contrast(
    { beta3: "1.5" },
    [sample.plan1, sample.plan2, ["12.00", "18750000.00", "38750000.00", "9.68"]],
    "4027777.78",
    claims("plan3", "adds"),
  ),
  // c. D3 10,000,000, Kd3 9.50, β3 1.20: plans 2 and 3 are worth exactly the same.
  tieAdds: contrast(
    { debt3: "10000000", debtRate3: "9.5", beta3: "1.2" },
    [sample.plan1, sample.plan2, ["10.80", "28125000.00", "38125000.00", "9.84"]],
    "3402777.78",
    claims("tie", "adds"),
  ),
  // d. Plans 1 and 2 both borrow nothing with β 1.20; β3 2.50.
  tieNone: contrast(
    { debt2: "0", debtRate2: "0", beta2: "1.2", beta3: "2.5" },
    [sample.plan1, sample.plan1, steep.plan3],
    "0.00",
    claims("tie", "none"),
  ),
  // e. The sample's plans 1 and 2 swapped.
  firstAdds: contrast(
    reordered(ma46Inputs, [2, 1, 3]),
    [sample.plan2, sample.plan1, sample.plan3],
    "3402777.78",
    claims("plan1", "adds"),
  ),
  // f. Case a's plans 1 and 2 swapped.
  secondNone: contrast(
    reordered(withMa46(steepBetas), [2, 1, 3]),
    [steep.plan2, steep.plan1, steep.plan3],
    "0.00",
    claims("plan2", "none"),
  ),
  // g. Case a's plans 2, 3 and 1, in that order.
  thirdNone: contrast(
    reordered(withMa46(steepBetas), [2, 3, 1]),
    [steep.plan2, steep.plan3, steep.plan1],
    "0.00",
    claims("plan3", "none"),
  ),
  // h. The sample's plans 3, 1 and 2, in that order: the order does not change the decision.
  thirdAdds: contrast(
    reordered(ma46Inputs, [3, 1, 2]),
    [sample.plan3, sample.plan1, sample.plan2],
    "3402777.78",
    claims("plan3", "adds"),
  ),
  // r. D3 10,426,136.37, Kd3 8, β3 1.32: plan 3 is best though both show the same value.
  roundedTie: contrast(
    { debt3: "10426136.37", debtRate3: "8", beta3: "1.32" },
    [sample.plan1, sample.plan2, ["11.28", "27698863.63", "38125000.00", "9.84"]],
    "3402777.78",
    claims("plan3", "adds"),
  ),
  // k. D1 5,000,000, Kd1 5 with β1 still 1.20: the claims follow the betas as entered.
  flatBeta: contrast(
    { debt1: "5000000", debtRate1: "5" },
    [["10.80", "32986111.11", "37986111.11", "9.87"], sample.plan2, sample.plan3],
    "138888.89",
    claims("plan2", "adds"),
  ),
  // w. The widest amount, 24 characters grouped: plan 1's enterprise value.
  widest: contrast(
    {
      ebit: max,
      taxRate: "0",
      riskFree: "0",
      marketReturn: "0.01",
      debt1: max,
      debtRate1: "0",
      beta1: "0.01",
      debt2: "0",
      debtRate2: "30",
      beta2: "0.01",
      debt3: max,
      debtRate3: "30",
      beta3: "5",
    },
    [
      ["0.00", "999999999990000.00", "1000000999989999.99", "0.00"],
      ["0.00", "999999999990000.00", "999999999990000.00", "0.00"],
      ["0.05", "1399999999986.00", "1400999999985.99", "0.07"],
    ],
    max,
    claims("plan1", "adds"),
    max,
  ),
  // w′. EBIT 0.01: plan 1's value shows 0.00 and plan 3's only its debt.
  tiniest: contrast(
    {
      ebit: "0.01",
      taxRate: "50",
      riskFree: "20",
      marketReturn: "40",
      debt1: "0",
      debtRate1: "30",
      beta1: "5",
      debt2: "0",
      debtRate2: "0",
      beta2: "0.01",
      debt3: "0.01",
      debtRate3: "30",
      beta3: "5",
    },
    [
      ["120.00", "0.00", "0.00", "120.00"],
      ["20.20", "0.02", "0.02", "20.20"],
      ["120.00", "0.00", "0.01", "38.71"],
    ],
    "0.00",
    claims("plan2", "none"),
    "0.01",
  ),
  // x3′. Kd3 24.99: interest 4,998,000 stays below EBIT, so the rule is not broken.
  interestJustBelow: contrast(
    { debtRate3: "24.99" },
    [sample.plan1, sample.plan2, ["13.20", "11363.64", "20011363.64", "18.74"]],
    "3402777.78",
    claims("plan2", "adds"),
  ),
};

