// FA-32 (FAMA-63, D1251): the task book's width contrasts w1–w4, at the field rules' limits; the
// page's three-column statement must lay them out at 390 px and 1180 px (宽度表). Figures by hand,
// checked by design/tasks/FAMA-63-evidence/recompute-fama63.py like the other contrasts.
import { fa32Contrast } from "./fa32-fx-statement-translation.ts";
import type { FxStatementTranslationContrast } from "./fx-statement-translation-types.ts";

const MAX = "999999999.99";
const MIN = "-999999999.99";
const tinyRate = "0.0001";
const topRate = "99.9999";

export const fa32Limits = {
  // w1. The widest gain.
  widestGain: fa32Contrast(
    {
      totalAssets: MAX,
      totalLiabilities: "0.01",
      paidInCapital: "0.01",
      netProfit: MIN,
      openingRetainedEarnings: MIN,
      openingTranslationDifference: MIN,
      closingRate: topRate,
      capitalRate: tinyRate,
      averageRate: topRate,
    },
    [
      "99999899999.00",
      "1.00",
      "0.00",
      "-99999899999.00",
      "-100999899998.99",
      "200999799996.99",
      "201999799996.98",
    ],
    ["99999899998.00", "999999999.97", "999999999.98"],
    "gain",
  ),
  // w2. The widest loss.
  widestLoss: fa32Contrast(
    {
      totalAssets: "0.01",
      totalLiabilities: MAX,
      paidInCapital: MAX,
      netProfit: MAX,
      openingRetainedEarnings: MAX,
      openingTranslationDifference: MAX,
      closingRate: topRate,
      capitalRate: topRate,
      averageRate: topRate,
    },
    [
      "1.00",
      "99999899999.00",
      "99999899999.00",
      "99999899999.00",
      "100999899998.99",
      "-300999699995.99",
      "-301999699995.98",
    ],
    ["-99999899998.00", "-1999999999.97", "-999999999.98"],
    "loss",
  ),
  // w3. The smallest rates.
  smallestRates: fa32Contrast(
    {
      totalAssets: MAX,
      totalLiabilities: MAX,
      paidInCapital: MAX,
      netProfit: MAX,
      openingRetainedEarnings: "0",
      openingTranslationDifference: "0",
      closingRate: tinyRate,
      capitalRate: tinyRate,
      averageRate: tinyRate,
    },
    ["100000.00", "100000.00", "100000.00", "100000.00", "100000.00", "-200000.00", "-200000.00"],
    ["0.00", "-999999999.99", "0.00"],
    "loss",
  ),
  // w4. The widest positive closing retained earnings.
  widestRetained: fa32Contrast(
    {
      totalAssets: MAX,
      totalLiabilities: MAX,
      paidInCapital: MAX,
      netProfit: MAX,
      openingRetainedEarnings: MAX,
      openingTranslationDifference: "0",
      closingRate: tinyRate,
      capitalRate: tinyRate,
      averageRate: topRate,
    },
    [
      "100000.00",
      "100000.00",
      "100000.00",
      "99999899999.00",
      "100999899998.99",
      "-100999999998.99",
      "-100999999998.99",
    ],
    ["0.00", "-999999999.99", "0.00"],
    "loss",
  ),
} satisfies Record<string, FxStatementTranslationContrast>;
