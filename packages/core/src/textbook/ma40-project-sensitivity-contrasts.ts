// MA-40 (FAMA-87, D1332): the task book's contrasts b–f, s1, s2, t, n10, g, g′, h, k and w (the
// rule breaks h′, k′, z, z′, y, x and n1–n8 are in ma40-project-sensitivity.ts), every figure from
// the exact-fraction script design/tasks/FAMA-87-evidence/recompute-fama87.py (D841, rule 34).
// Each row is the NPV table [m, D, OCF, A, PV, NPV], then the coefficients of price, volume, unit
// variable cost, fixed cash cost and investment, then the claims. The sample, d, b, e, c and f
// witness the six claim pairs; g and g′ both show a price coefficient of 10.00 yet sit at and
// just below 10; h and k sit on the 10,000 and 0.1 bounds that rule 2 still allows.
import {
  hInputs,
  kInputs,
  ma40Claims as claims,
  ma40Contrast as contrast,
} from "./ma40-project-sensitivity.ts";
import type { ProjectSensitivityContrast } from "./project-sensitivity-types.ts";

const fragileThree = ["price", "volume", "unitVariableCost"] as const;
const fragileFour = [...fragileThree, "fixedCost"] as const;
const g = { investment: "7170", life: "1", volume: "100", price: "100" } as const;
const gInputs = { ...g, unitVariableCost: "10", fixedCost: "113", taxRate: "0" } as const;
const sampleTable = ["120000.00", "180000.00", "3.7908", "682341.62", "82341.62"] as const;

export const ma40Contrasts = {
  // b. The margin 60 is above the unit variable cost 40, so volume is next; NPV unchanged.
  volumeNext: contrast(
    { unitVariableCost: "40", fixedCost: "400000" },
    ["60.00", ...sampleTable],
    ["34.53", "20.72", "-13.81", "-13.81", "-5.91"],
    claims("volume", fragileFour),
  ),
  // c. p = 2v: volume and unit variable cost tie exactly; NPV unchanged.
  tied: contrast(
    { unitVariableCost: "50", fixedCost: "300000" },
    ["50.00", ...sampleTable],
    ["34.53", "17.26", "-17.26", "-10.36", "-5.91"],
    claims("tie", fragileFour),
  ),
  // d. A dearer product: every single 10% adverse change leaves NPV positive.
  robust: contrast(
    { price: "150", unitVariableCost: "80" },
    ["70.00", "120000.00", "405000.00", "3.7908", "1535268.64", "935268.64"],
    ["4.56", "2.13", "-2.43", "-0.61", "-0.52"],
    claims("unitVariableCost"),
  ),
  // e. d with v 70: robust, and volume is next.
  robustVolumeNext: contrast(
    { price: "150", unitVariableCost: "70" },
    ["80.00", "120000.00", "480000.00", "3.7908", "1819577.65", "1219577.65"],
    ["3.50", "1.86", "-1.63", "-0.47", "-0.40"],
    claims("volume"),
  ),
  // f. d with v 75: robust, and tied.
  robustTied: contrast(
    { price: "150", unitVariableCost: "75" },
    ["75.00", "120000.00", "442500.00", "3.7908", "1677423.15", "1077423.15"],
    ["3.96", "1.98", "-1.98", "-0.53", "-0.45"],
    claims("tie"),
  ),
  // s1. Only v 45: both claims turn.
  lowerCost: contrast(
    { unitVariableCost: "45" },
    ["55.00", "120000.00", "292500.00", "3.7908", "1108805.13", "508805.13"],
    ["5.59", "3.07", "-2.51", "-1.12", "-0.96"],
    claims("volume"),
  ),
  // s2. Only F 100,000: only the adverse claim turns.
  lowerFixedCost: contrast(
    { fixedCost: "100000" },
    ["40.00", "120000.00", "255000.00", "3.7908", "966650.63", "366650.63"],
    ["7.75", "3.10", "-4.65", "-0.78", "-1.33"],
    claims("unitVariableCost"),
  ),
  // t. No tax, so no depreciation tax shield.
  untaxed: contrast(
    { taxRate: "0" },
    ["40.00", "120000.00", "200000.00", "3.7908", "758157.35", "158157.35"],
    ["23.97", "9.59", "-14.38", "-4.79", "-3.79"],
    claims("unitVariableCost", ["price", "unitVariableCost"]),
  ),
  // n10. Ten years and 1,000,000: all five variables are fragile.
  tenYears: contrast(
    { life: "10", investment: "1000000" },
    ["40.00", "100000.00", "175000.00", "6.1446", "1075299.24", "75299.24"],
    ["61.20", "24.48", "-36.72", "-12.24", "-11.24"],
    claims("unitVariableCost", [...fragileFour, "investment"]),
  ),
  // g. The price coefficient is exactly 10, which counts as fragile.
  priceAtTen: contrast(
    gInputs,
    ["90.00", "7170.00", "8887.00", "0.9091", "8079.09", "909.09"],
    ["10.00", "9.00", "-1.00", "-0.11", "-7.89"],
    claims("volume", ["price"]),
  ),
  // g′. One cent less: the coefficient is just below 10 yet still shows 10.00, so robust.
  priceBelowTen: contrast(
    { ...gInputs, investment: "7169.99" },
    ["90.00", "7169.99", "8887.00", "0.9091", "8079.09", "909.10"],
    ["10.00", "9.00", "-1.00", "-0.11", "-7.89"],
    claims("volume"),
  ),
  // h. The price coefficient is exactly 10,000, the largest rule 2 allows.
  priceAtBound: contrast(
    hInputs(),
    ["1.00", "800.00", "980.00", "0.9091", "890.91", "90.91"],
    ["10000.00", "10.00", "-9990.00", "-0.20", "-8.80"],
    claims("unitVariableCost", fragileThree),
  ),
  // k. The fixed cash cost's coefficient is exactly -0.1, the smallest size rule 2 allows.
  fixedCostAtBound: contrast(
    kInputs(),
    ["90.00", "8000.00", "9800.00", "0.9091", "8909.09", "909.09"],
    ["11.00", "9.90", "-1.10", "-0.10", "-8.80"],
    claims("volume", ["price"]),
  ),
  // w. The widest table: every amount at its upper bound, r 0.01%, ten years.
  widest: contrast(
    {
      investment: "9999999.99",
      life: "10",
      volume: "99999",
      price: "9999.99",
      unitVariableCost: "9790",
      fixedCost: "9999999.99",
      taxRate: "0",
      discountRate: "0.01",
    },
    ["209.99", "1000000.00", "10998790.02", "9.9945", "109927431.04", "99927431.05"],
    ["100.02", "2.10", "-97.92", "-1.00", "-0.10"],
    claims("unitVariableCost", ["price", "unitVariableCost"]),
  ),
} as const satisfies Record<string, ProjectSensitivityContrast>;
