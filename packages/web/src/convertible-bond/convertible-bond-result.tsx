import {
  type ConvertibleBondFinancingFigures,
  type ConvertibleBondFinancingInput,
  type ConvertibleBondRuleCode,
  convertibleBondClaimFigures,
  convertibleBondClaimText,
  convertibleBondFieldText,
} from "@erp/core/contracts/convertible-bond";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { ConvertibleBondText } from "./convertible-bond-labels.ts";

type Shown = {
  result: ConvertibleBondFinancingFigures;
  language: Language;
  t: ConvertibleBondText;
};

/** The seven teaching simplifications, shown under the claims. */
const simplifications = ["timing", "growth", "tie", "floor", "rounding", "equity", "left"] as const;

/** The financing-cost rows; the amounts are grouped, the percentages are not. */
const costRows = [
  { key: "coupon", grouped: true },
  { key: "investorReceives", grouped: true },
  { key: "preTaxCost", grouped: false },
  { key: "preTaxEquityCost", grouped: false },
] as const;

/** The value columns of the year table, in order. */
const yearColumns = ["straightValue", "conversionValue", "floorValue"] as const;

/** The year table: one row per year end from 0 to the call year; figures stay on one line. */
function YearTable({ result, language, t }: Shown) {
  return (
    <>
      <h4>{t("cvb.years")}</h4>
      <div className="card grid-wrap scroll-hint">
        <table className="grid cvb-table cvb-years" aria-label={t("cvb.years")}>
          <thead>
            <tr>
              <th scope="col">{t("cvb.yearEnd")}</th>
              {yearColumns.map((column) => (
                <th key={column} scope="col" className="num">
                  {t(`cvb.${column}`)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {result.years.map((row) => (
              <tr key={row.year}>
                <th scope="row">{row.year}</th>
                {yearColumns.map((column) => (
                  <td key={column} className="num">
                    {decimalText(row[column], language)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/** The financing-cost table (item, value); the call-year row names the year. */
function CostTable({ result, language, t, callYear }: Shown & { callYear: string }) {
  return (
    <>
      <h4>{t("cvb.financing")}</h4>
      <div className="card grid-wrap scroll-hint">
        <table className="grid cvb-table" aria-label={t("cvb.financing")}>
          <thead>
            <tr>
              <th scope="col">{t("cvb.item")}</th>
              <th scope="col" className="num">
                {t("cvb.value")}
              </th>
            </tr>
          </thead>
          <tbody>
            {costRows.map(({ key, grouped }) => (
              <tr key={key}>
                <th scope="row">{t(`cvb.row.${key}`, { k: callYear })}</th>
                <td className="num">
                  {grouped ? decimalText(result[key], language) : result[key]}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/**
 * FAMA-85 (D1327): the year table and the financing-cost table, the method sentence and the two
 * claims, then the seven teaching simplifications. The sentences are the shared wording chosen
 * only by `result.claims` (S63 rules 23, 27, 31).
 */
export function ConvertibleBondResult({
  input,
  ...shown
}: Shown & { input: ConvertibleBondFinancingInput }) {
  const { result, language, t } = shown;
  const format = (value: string) => decimalText(value, language);
  const figures = convertibleBondClaimFigures(result, input, format);
  const callYear = convertibleBondFieldText("callYear", input.callYear);
  return (
    <div className="cvb-results-body">
      <YearTable {...shown} />
      <CostTable {...shown} callYear={callYear} />
      {convertibleBondClaimText(language, result.claims, figures).map((sentence) => (
        <p key={sentence} className="cvb-claim">
          {sentence}
        </p>
      ))}
      <div className="cvb-note">
        <p>{t("cvb.simplified")}</p>
        <ol className="cvb-simplified">
          {simplifications.map((note) => (
            <li key={note}>{t(`cvb.simplified.${note}`)}</li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/** D1327: the broken whole-set rule, shown instead of the result. */
export function ConvertibleBondRules({
  rules,
  t,
}: {
  rules: readonly ConvertibleBondRuleCode[];
  t: ConvertibleBondText;
}) {
  return (
    <ul className="cvb-rules">
      {rules.map((code) => (
        <li key={code}>{t(`cvb.rule.${code}`)}</li>
      ))}
    </ul>
  );
}
