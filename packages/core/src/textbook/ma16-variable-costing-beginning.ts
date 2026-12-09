// MA-16 (FAMA-39, D1090): contrasts 2, 4, 7, 8 and 9 of the task book, each starting with
// beginning inventory, so fixed overhead may be released as well as retained. Hand-calculated
// constants (D841); absorption − variable = ending fixed − beginning fixed = retained − released.
import {
  absorptionStatement,
  ending,
  ma16With,
  variableStatement,
} from "./ma16-variable-costing.ts";
import type { VariableCostingContrast } from "./variable-costing-types.ts";

/** No fixed overhead moves through inventory: every balance and the difference are 0.00. */
export const noFixedMoved = {
  beginningFixed: "0.00",
  endingFixed: "0.00",
  releasedFixed: "0.00",
  retainedCurrentFixed: "0.00",
  difference: "0.00",
  direction: "equal",
} as const;
// Contrasts 2 and 7 sell 10,000 units at the sample's prices.
const tenThousandSold = variableStatement([
  "500000.00",
  "200000.00",
  "30000.00",
  "270000.00",
  "120000.00",
  "40000.00",
  "110000.00",
]);

export const ma16BeginningContrasts: Record<
  "released" | "bothLayers" | "noBeginningFixed" | "releasedOutweighs" | "nothingSold",
  VariableCostingContrast
> = {
  // 2. 2,000 units at 12.00 brought forward, all sold first: 24,000.00 is released.
  released: {
    inputs: ma16With({
      beginningUnits: "2000",
      beginningFixedOverheadPerUnit: "12.00",
      productionUnits: "8000",
      salesUnits: "10000",
    }),
    expected: {
      status: "ok",
      variableCosting: tenThousandSold,
      // 200,000 + 120,000 + 24,000 − 0; 500,000 − 344,000; 156,000 − 30,000 − 40,000
      absorptionCosting: absorptionStatement([
        "500000.00",
        "344000.00",
        "156000.00",
        "30000.00",
        "40000.00",
        "86000.00",
      ]),
      endingInventory: ending(0, 0, 0),
      unitFixedOverheadShown: "15.0000",
      beginningFixed: "24000.00",
      endingFixed: "0.00",
      releasedFixed: "24000.00",
      retainedCurrentFixed: "0.00",
      difference: "-24000.00",
      direction: "variableHigher",
    },
  },
  // 4. Sell 1,000 of 2,000 old units; all 10,000 new units stay: both layers in ending inventory.
  bothLayers: {
    inputs: ma16With({
      beginningUnits: "2000",
      beginningFixedOverheadPerUnit: "12.00",
      salesUnits: "1000",
    }),
    expected: {
      status: "ok",
      variableCosting: variableStatement([
        "50000.00",
        "20000.00",
        "3000.00",
        "27000.00",
        "120000.00",
        "40000.00",
        "-133000.00",
      ]),
      // 20,000 + 120,000 + 24,000 − 132,000; 50,000 − 32,000; 18,000 − 3,000 − 40,000
      absorptionCosting: absorptionStatement([
        "50000.00",
        "32000.00",
        "18000.00",
        "3000.00",
        "40000.00",
        "-25000.00",
      ]),
      endingInventory: ending(11000, 1000, 10000),
      unitFixedOverheadShown: "12.0000",
      beginningFixed: "24000.00",
      endingFixed: "132000.00", // 1,000 × 12 + 120,000
      releasedFixed: "12000.00",
      retainedCurrentFixed: "120000.00",
      difference: "108000.00",
      direction: "absorptionHigher",
    },
  },
  // 7. Sales exceed production, but the old units carry no fixed overhead: the profits are equal.
  noBeginningFixed: {
    inputs: ma16With({ beginningUnits: "2000", productionUnits: "8000", salesUnits: "10000" }),
    expected: {
      status: "ok",
      variableCosting: tenThousandSold,
      // 200,000 + 120,000; 500,000 − 320,000; 180,000 − 30,000 − 40,000
      absorptionCosting: absorptionStatement([
        "500000.00",
        "320000.00",
        "180000.00",
        "30000.00",
        "40000.00",
        "110000.00",
      ]),
      endingInventory: ending(0, 0, 0),
      unitFixedOverheadShown: "15.0000",
      ...noFixedMoved,
    },
  },
  // 8. Production exceeds sales, yet 200,000.00 released outweighs 45,000.00 retained.
  releasedOutweighs: {
    inputs: ma16With({
      beginningUnits: "2000",
      beginningFixedOverheadPerUnit: "100.00",
      productionUnits: "8000",
      salesUnits: "7000",
    }),
    expected: {
      status: "ok",
      variableCosting: variableStatement([
        "350000.00",
        "140000.00",
        "21000.00",
        "189000.00",
        "120000.00",
        "40000.00",
        "29000.00",
      ]),
      // 140,000 + 120,000 + 200,000 − 45,000; 350,000 − 415,000; −65,000 − 21,000 − 40,000
      absorptionCosting: absorptionStatement([
        "350000.00",
        "415000.00",
        "-65000.00",
        "21000.00",
        "40000.00",
        "-126000.00",
      ]),
      endingInventory: ending(3000, 0, 3000),
      unitFixedOverheadShown: "15.0000",
      beginningFixed: "200000.00",
      endingFixed: "45000.00", // 120,000 × 3,000 / 8,000
      releasedFixed: "200000.00",
      retainedCurrentFixed: "45000.00",
      difference: "-155000.00",
      direction: "variableHigher",
    },
  },
  // 9. Nothing sold, no fixed overhead: the old layer's 24.00 stays put, so nothing is released
  // or retained though the beginning and ending balances are both 24.00.
  nothingSold: {
    inputs: ma16With({
      fixedManufacturingOverhead: "0.00",
      beginningUnits: "2",
      beginningFixedOverheadPerUnit: "12.00",
      productionUnits: "1",
      salesUnits: "0",
    }),
    expected: {
      status: "ok",
      variableCosting: variableStatement([
        "0.00",
        "0.00",
        "0.00",
        "0.00",
        "0.00",
        "40000.00",
        "-40000.00",
      ]),
      absorptionCosting: absorptionStatement([
        "0.00",
        "0.00",
        "0.00",
        "0.00",
        "40000.00",
        "-40000.00",
      ]),
      endingInventory: ending(3, 2, 1),
      unitFixedOverheadShown: "0.0000",
      ...noFixedMoved,
      beginningFixed: "24.00",
      endingFixed: "24.00",
    },
  },
};
