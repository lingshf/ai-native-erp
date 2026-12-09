import type { FixedAssetDepreciationFigures } from "@erp/core/contracts/fixed-asset-depreciation";
import { decimalText } from "../management/page-text.ts";
import {
  ComparisonTable,
  DetailTable,
  FirstYearEntry,
  type Shown,
} from "./fixed-asset-depreciation-tables.tsx";

type Figures = Shown & { result: FixedAssetDepreciationFigures; teaching: boolean };

/** The headline amounts: D, the selected method's year 1 and, for double declining, the switch. */
function Summary({ result, language, t }: Shown & { result: FixedAssetDepreciationFigures }) {
  const method = t(`depreciation.method.${result.method}`);
  const rows = [
    [t("depreciation.measure.depreciableAmount"), decimalText(result.depreciableAmount, language)],
    [
      t("depreciation.measure.firstYear", { method }),
      decimalText(result.firstYear[result.method], language),
    ],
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

/** FAMA-38 (D1086): the headline, the comparison, the detail and the entry; teaching adds the principles. */
export function FixedAssetDepreciationResult({ result, teaching, ...shown }: Figures) {
  const { t } = shown;
  return (
    <>
      <Summary result={result} {...shown} />
      <ComparisonTable result={result} {...shown} />
      <DetailTable result={result} {...shown} />
      <FirstYearEntry result={result} {...shown} />
      {teaching && (
        <section className="card depreciation-stack" aria-labelledby="depreciation-principles">
          <h4 id="depreciation-principles">{t("depreciation.principlesTitle")}</h4>
          <p>{t("depreciation.teachingFormulas")}</p>
        </section>
      )}
    </>
  );
}
