// FAMA-23 (D980): MA-11's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { KeepOrDropScenario } from "./ma11-keep-or-drop.ts";
import type { TextbookFigure } from "./types.ts";

/** MA-11: the product's three profit lines, the change on dropping and both company profits. */
export function ma11Figures({ expected }: KeepOrDropScenario): TextbookFigure[] {
  return [
    { key: "contributionMargin", value: expected.product.contributionMargin },
    { key: "segmentMargin", value: expected.product.segmentMargin },
    { key: "operatingProfit", value: expected.product.operatingProfit },
    { key: "change", value: expected.change },
    { key: "keepCompanyProfit", value: expected.companyProfit.keep },
    { key: "dropCompanyProfit", value: expected.companyProfit.drop },
  ];
}
