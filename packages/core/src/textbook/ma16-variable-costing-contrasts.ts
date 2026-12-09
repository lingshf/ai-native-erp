// MA-16 (FAMA-39, D1090): the task book's contrasts 1–9, each the sample with some inputs
// changed; those with beginning inventory live in ma16-variable-costing-beginning.ts. Every
// expected value is a hand-calculated constant (D841); in each, absorption profit − variable
// profit = ending fixed − beginning fixed = retained − released.
import {
  ma16BeginningContrasts as opening,
  noFixedMoved,
} from "./ma16-variable-costing-beginning.ts";
import {
  absorptionStatement,
  ending,
  ma16With,
  variableStatement,
} from "./ma16-variable-costing.ts";
import type {
  VariableCostingContrast,
  VariableCostingSampleInputs,
} from "./variable-costing-types.ts";

export const ma16Contrasts: Record<
  | "balanced"
  | "released"
  | "rounding"
  | "bothLayers"
  | "noBeginningFixed"
  | "releasedOutweighs"
  | "nothingSold",
  VariableCostingContrast
> = {
  // 1. Produce 8,000, sell 8,000, no beginning inventory: no fixed overhead moves.
  balanced: {
    inputs: ma16With({ productionUnits: "8000" }),
    expected: {
      status: "ok",
      variableCosting: variableStatement([
        "400000.00",
        "160000.00",
        "24000.00",
        "216000.00",
        "120000.00",
        "40000.00",
        "56000.00",
      ]),
      // 160,000 + 120,000; 400,000 − 280,000; 120,000 − 24,000 − 40,000
      absorptionCosting: absorptionStatement([
        "400000.00",
        "280000.00",
        "120000.00",
        "24000.00",
        "40000.00",
        "56000.00",
      ]),
      endingInventory: ending(0, 0, 0),
      unitFixedOverheadShown: "15.0000",
      ...noFixedMoved,
    },
  },
  released: opening.released,
  // 3. 100,000.00 over 30,000 units, 10,000 left: rounded once to 33,333.33, never 3.33 × 10,000.
  rounding: {
    inputs: ma16With({
      fixedManufacturingOverhead: "100000.00",
      productionUnits: "30000",
      salesUnits: "20000",
    }),
    expected: {
      status: "ok",
      variableCosting: variableStatement([
        "1000000.00",
        "400000.00",
        "60000.00",
        "540000.00",
        "100000.00",
        "40000.00",
        "400000.00",
      ]),
      // 400,000 + 100,000 − 33,333.33; 1,000,000 − 466,666.67; 533,333.33 − 60,000 − 40,000
      absorptionCosting: absorptionStatement([
        "1000000.00",
        "466666.67",
        "533333.33",
        "60000.00",
        "40000.00",
        "433333.33",
      ]),
      endingInventory: ending(10000, 0, 10000),
      unitFixedOverheadShown: "3.3333",
      beginningFixed: "0.00",
      endingFixed: "33333.33",
      releasedFixed: "0.00",
      retainedCurrentFixed: "33333.33",
      difference: "33333.33",
      direction: "absorptionHigher",
    },
  },
  bothLayers: opening.bothLayers,
  noBeginningFixed: opening.noBeginningFixed,
  releasedOutweighs: opening.releasedOutweighs,
  nothingSold: opening.nothingSold,
};

/** Contrasts 5 and 6: the inputs and the one field issue each returns. */
export const ma16Refusals: Record<
  "oversold" | "fixedWithoutUnits",
  { readonly inputs: VariableCostingSampleInputs; readonly field: string; readonly code: string }
> = {
  // 5. 8,001 sold of 0 + 8,000 available.
  oversold: {
    inputs: ma16With({ productionUnits: "8000", salesUnits: "8001" }),
    field: "salesUnits",
    code: "too_large",
  },
  // 6. 12.00 a unit on no beginning units.
  fixedWithoutUnits: {
    inputs: ma16With({ beginningFixedOverheadPerUnit: "12.00" }),
    field: "beginningFixedOverheadPerUnit",
    code: "not_applicable",
  },
};
