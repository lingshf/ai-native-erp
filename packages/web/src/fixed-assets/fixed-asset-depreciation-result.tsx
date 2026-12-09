import type { FixedAssetDepreciationFigures } from "@erp/core/contracts/fixed-asset-depreciation";
import { decimalText } from "../management/page-text.ts";
import {
  ComparisonTable,
  DetailTable,
  EntrySection,
  type Shown,
} from "./fixed-asset-depreciation-tables.tsx";
import { UnitsOfProductionBlock } from "./fixed-asset-depreciation-units.tsx";

type Figures = Shown & { result: FixedAssetDepreciationFigures; teaching: boolean };

/**
 * The headline amounts: D, the selected yearly method's year 1 (units of production's period is in
 * its own block) and, for double declining, the switch.
 */
function Summary({ result, language, t }: Shown & { result: FixedAssetDepreciationFigures }) {
  const { method } = result;
  const rows = [
    [t("depreciation.measure.depreciableAmount"), decimalText(result.depreciableAmount, language)],
    ...(method === "unitsOfProduction"
      ? []
      : [
          [
            t("depreciation.measure.firstYear", { method: t(`depreciation.method.${method}`) }),
            decimalText(result.firstYear[method], language),
          ],
        ]),
    ...(result.switchYear === null
      ? []
      : [
          [
            t("depreciation.measure.switchYear"),
            t("depreciation.switchFrom", { year: result.switchYear }),
          ],
        ]),
  ];
  return (
    <dl className="card depreciation-summary">
      {rows.map(([term, value]) => (
        <div key={term}>
          <dt>{term}</dt>
          <dd className="num">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * FAMA-38 (D1086): the headline, the comparison, the detail and the entry; teaching adds the
 * principles. FAMA-40 (D1091): units of production's period block replaces the yearly detail.
 */
export function FixedAssetDepreciationResult({ result, teaching, ...shown }: Figures) {
  const { t } = shown;
  const { method, unitsOfProduction: units } = result;
  return (
    <>
      <Summary result={result} {...shown} />
      <ComparisonTable result={result} {...shown} />
      {method === "unitsOfProduction" ? (
        units && <UnitsOfProductionBlock units={units} {...shown} />
      ) : (
        <DetailTable result={result} selected={method} {...shown} />
      )}
      <EntrySection result={result} {...shown} />
      {teaching && (
        <section className="card depreciation-stack" aria-labelledby="depreciation-principles">
          <h4 id="depreciation-principles">{t("depreciation.principlesTitle")}</h4>
          <p>{t("depreciation.teachingFormulas")}</p>
        </section>
      )}
    </>
  );
}
