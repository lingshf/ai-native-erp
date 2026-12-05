import type {
  ActivityCostingFigures,
  ActivityCostingProductResult,
} from "@erp/core/contracts/activity-costing";
import type { Language } from "../ui/labels.ts";
import type { ActivityCostingText } from "./activity-costing-labels.ts";
import { decimalText } from "./page-text.ts";

type Shown = { result: ActivityCostingFigures; language: Language; t: ActivityCostingText };

const abcColumns = ["abcOverhead", "abcUnitOverhead", "abcUnitCost"] as const;
const traditionalColumns = ["overhead", "unitOverhead", "unitCost", "difference"] as const;

/** Each activity's rate, then the traditional plant-wide rate or why it does not apply. */
function RatesTable({ result, language, t }: Shown) {
  const { traditionalRate } = result;
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid activity-costing-table">
        <caption>{t("activityCosting.ratesTable")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("activityCosting.activityName")}</th>
            <th scope="col" className="num">
              {t("activityCosting.rate")}
            </th>
          </tr>
        </thead>
        <tbody>
          {result.activities.map(({ name, rate }) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              <td className="num">{decimalText(rate, language)}</td>
            </tr>
          ))}
          <tr>
            <th scope="row">{t("activityCosting.traditionalRate")}</th>
            <td className="num">
              {traditionalRate.status === "value"
                ? decimalText(traditionalRate.display, language)
                : t("activityCosting.notApplicable")}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

/**
 * The traditional cells of one product: four figures and the verdict in words, never colour
 * alone; with no labor hours every one of them says why it does not apply, and there is no verdict.
 */
function TraditionalCells({
  product,
  language,
  t,
}: Omit<Shown, "result"> & { product: ActivityCostingProductResult }) {
  const { traditional } = product;
  if (traditional.status === "notApplicable")
    return [...traditionalColumns, "verdict" as const].map((column) => (
      <td key={column}>{t("activityCosting.notApplicable")}</td>
    ));
  return [
    ...traditionalColumns.map((column) => (
      <td className="num" key={column}>
        {decimalText(traditional[column], language)}
      </td>
    )),
    <td key="verdict">{t(`activityCosting.verdict.${traditional.verdict}`)}</td>,
  ];
}

/** One row per product: the activity-based figures, then the traditional ones and the verdict. */
function CompareTable({ result, language, t }: Shown) {
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid activity-costing-table">
        <caption>{t("activityCosting.compareTable")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("activityCosting.productName")}</th>
            {[...abcColumns, ...traditionalColumns].map((column) => (
              <th scope="col" className="num" key={column}>
                {t(`activityCosting.${column}`)}
              </th>
            ))}
            <th scope="col">{t("activityCosting.verdict")}</th>
          </tr>
        </thead>
        <tbody>
          {result.products.map((product) => (
            <tr key={product.name}>
              <th scope="row">{product.name}</th>
              {abcColumns.map((column) => (
                <td className="num" key={column}>
                  {decimalText(product[column], language)}
                </td>
              ))}
              <TraditionalCells product={product} language={language} t={t} />
            </tr>
          ))}
        </tbody>
      </table>
      <p className="activity-costing-note">{t("activityCosting.rounding")}</p>
    </div>
  );
}

/**
 * FAMA-15 (D923): the rates, the comparison with its rounding note and, in teaching mode, the
 * accounting principle behind the verdicts.
 */
export function ActivityCostingResults({ teaching, ...shown }: Shown & { teaching: boolean }) {
  const { t } = shown;
  return (
    <section className="activity-costing-results" aria-labelledby="activity-costing-results">
      <h3 id="activity-costing-results">{shown.t("activityCosting.results")}</h3>
      <RatesTable {...shown} />
      <CompareTable {...shown} />
      {teaching && (
        <section
          className="card activity-costing-principles"
          aria-labelledby="activity-costing-principles"
        >
          <h4 id="activity-costing-principles">{t("activityCosting.principlesTitle")}</h4>
          <p>{t("activityCosting.principles")}</p>
        </section>
      )}
    </section>
  );
}
