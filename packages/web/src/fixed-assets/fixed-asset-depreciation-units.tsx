import type { UnitsOfProductionFigures } from "@erp/core/contracts/fixed-asset-depreciation";
import { decimalText } from "../management/page-text.ts";
import type { Shown } from "./fixed-asset-depreciation-tables.tsx";

const figures = [
  "priorAccumulated",
  "periodDepreciation",
  "accumulated",
  "carryingAmount",
  "remainingDepreciable",
] as const satisfies (keyof UnitsOfProductionFigures)[];

/**
 * FAMA-40 (D1091): units of production's period, after the yearly comparison. The rate per unit
 * comes first, worded as shown only: the period is the difference of two rounded running totals,
 * never the rate times the period's units.
 */
export function UnitsOfProductionBlock({
  units,
  language,
  t,
}: Shown & { units: UnitsOfProductionFigures }) {
  return (
    <section className="depreciation-stack" aria-labelledby="depreciation-units">
      <h4 id="depreciation-units">{t("depreciation.section.units")}</h4>
      <dl className="card depreciation-summary">
        <div>
          <dt>{t("depreciation.units.unitRateShown")}</dt>
          <dd className="num">{decimalText(units.unitRateShown, language)}</dd>
        </div>
        {figures.map((key) => (
          <div key={key}>
            <dt>{t(`depreciation.units.${key}`)}</dt>
            <dd className="num">{decimalText(units[key], language)}</dd>
          </div>
        ))}
      </dl>
      <p className="depreciation-note">{t("depreciation.rule.unitsOfProduction")}</p>
    </section>
  );
}
