// FA-41 (FAMA-84, D1326): the task book's contrasts a–c, d′, e′, e2′, f, h, w1 and w2 (d, e, e2,
// g and n1–n4 are in fa41-defined-benefit-plan.ts), every figure by hand and checked by the
// integer-cent script design/tasks/FAMA-84-evidence/recompute-fama84.py (D841, rule 34). Each
// contrast gives [IC, II, NI, PL], [EO, AGL, EA, RA, OCI] and [NL0, NL1], then the claim; the
// sample, a and b witness the three values, d′, e′ and e2′ the whole-set rules' edges, f a zero
// rate and h the half-up interest.
import {
  fa41Contrast,
  fa41Expectation as expect,
  fa41SampleProfitOrLoss as samplePl,
} from "./fa41-defined-benefit-plan.ts";
import type { DefinedBenefitPlanContrast } from "./defined-benefit-plan-types.ts";

const widest = "999999999.99";
const zero = "0.00";

export const fa41Contrasts = {
  // a. Assets close at 930: the return beats interest income by more than the actuarial loss.
  gain: fa41Contrast(
    { closingAssets: "930" },
    expect(
      samplePl,
      ["1110.00", "40.00", "880.00", "50.00", "10.00"],
      ["200.00", "220.00"],
      "gain",
    ),
  ),
  // b. Assets close at 920: the return beats interest income by exactly the actuarial loss.
  none: fa41Contrast(
    { closingAssets: "920" },
    expect(samplePl, ["1110.00", "40.00", "880.00", "40.00", "0.00"], ["200.00", "230.00"], "none"),
  ),
  // c. The obligation closes at 1,050: an actuarial gain.
  actuarialGain: fa41Contrast(
    { closingObligation: "1050" },
    expect(
      samplePl,
      ["1110.00", "-60.00", "880.00", "-10.00", "50.00"],
      ["200.00", "180.00"],
      "gain",
    ),
  ),
  // d′. Assets close equal to the obligation: no net asset, so no whole-set rule.
  fullyFunded: fa41Contrast(
    { closingAssets: "1150" },
    expect(samplePl, ["1110.00", "40.00", "880.00", "270.00", "230.00"], ["200.00", zero], "gain"),
  ),
  // e′. Benefits use up the assets before payment exactly; OCI does not depend on them.
  assetsUsedUp: fa41Contrast(
    { benefitsPaid: "940" },
    expect(samplePl, ["230.00", "920.00", zero, "870.00", "-50.00"], ["200.00", "280.00"], "loss"),
  ),
  // e2′. Benefits use up the obligation before payment exactly; equal openings, no net interest.
  obligationUsedUp: fa41Contrast(
    { openingAssets: "1000", contributions: "500", benefitsPaid: "1170" },
    expect(
      ["50.00", "50.00", zero, "120.00"],
      [zero, "1150.00", "380.00", "490.00", "-660.00"],
      [zero, "280.00"],
      "loss",
    ),
  ),
  // f. A zero discount rate: no interest at all.
  zeroRate: fa41Contrast(
    { discountRate: "0" },
    expect(
      [zero, zero, zero, "120.00"],
      ["1060.00", "90.00", "840.00", "30.00", "-60.00"],
      ["200.00", "280.00"],
      "loss",
    ),
  ),
  // h. Interest cost 50.005 rounds half up to 50.01.
  halfUp: fa41Contrast(
    { openingObligation: "1000.10" },
    expect(
      ["50.01", "40.00", "10.01", "130.01"],
      ["1110.11", "39.89", "880.00", "-10.00", "-49.89"],
      ["200.10", "280.00"],
      "loss",
    ),
  ),
  // w1. The widest actuarial gain.
  w1: fa41Contrast(
    {
      openingObligation: widest,
      openingAssets: "0",
      discountRate: "100",
      currentServiceCost: widest,
      contributions: "0",
      benefitsPaid: "0",
      closingObligation: "0.01",
      closingAssets: "0",
    },
    expect(
      [widest, zero, widest, "1999999999.98"],
      ["2999999999.97", "-2999999999.96", zero, zero, "2999999999.96"],
      [widest, "0.01"],
      "gain",
    ),
  ),
  // w2. The widest shortfall of the return below interest income.
  w2: fa41Contrast(
    {
      openingObligation: widest,
      openingAssets: widest,
      discountRate: "100",
      currentServiceCost: "0",
      contributions: widest,
      benefitsPaid: "0",
      closingObligation: widest,
      closingAssets: "0",
    },
    expect(
      [widest, widest, zero, zero],
      ["1999999999.98", "-999999999.99", "2999999999.97", "-2999999999.97", "-1999999999.98"],
      [zero, widest],
      "loss",
    ),
  ),
} as const satisfies Record<string, DefinedBenefitPlanContrast>;
