import type { CapitalBudgetFigures } from "@erp/core/contracts/capital-budgeting";
import type { Language } from "../ui/labels.ts";
import type { CapitalBudgetingText } from "./capital-budgeting-labels.ts";
import { decimalText } from "./page-text.ts";

type Shown = { result: CapitalBudgetFigures; language: Language; t: CapitalBudgetingText };

function paybackText(years: string | null, { language, t }: Omit<Shown, "result">) {
  if (years === null) return t("capitalBudgeting.notRecovered");
  return t("capitalBudgeting.years", { value: decimalText(years, language) });
}

/** The internal rate of return, or why it does not apply — never a number standing in for it. */
function irrText({ result: { irr }, language, t }: Shown) {
  if (irr.status === "notApplicable") return t(`capitalBudgeting.irr.${irr.reason}`);
  return `${decimalText(irr.rate, language)}%`;
}

/** The five measures and the total present value, as a list of terms and values. */
function Measures(shown: Shown) {
  const { result, language, t } = shown;
  const amount = (value: string) => decimalText(value, language);
  const measures = [
    ["npv", amount(result.npv)],
    ["irr", irrText(shown)],
    ["profitabilityIndex", result.profitabilityIndex],
    ["payback", paybackText(result.payback, shown)],
    ["discountedPayback", paybackText(result.discountedPayback, shown)],
    ["presentValueTotal", amount(result.presentValueTotal)],
  ] as const;
  return (
    <section
      className="card capital-budgeting-measures"
      aria-labelledby="capital-budgeting-results"
    >
      <h3 id="capital-budgeting-results">{t("capitalBudgeting.results")}</h3>
      <dl>
        {measures.map(([key, value]) => (
          <div key={key}>
            <dt>{t(`capitalBudgeting.${key}`)}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

const columns = [
  "cashFlow",
  "discountFactor",
  "presentValue",
  "cumulativeCashFlow",
  "cumulativePresentValue",
] as const;

function YearlyTable({ result, language, t }: Shown) {
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid">
        <caption>{t("capitalBudgeting.yearlyTable")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("capitalBudgeting.year")}</th>
            {columns.map((column) => (
              <th scope="col" className="num" key={column}>
                {t(`capitalBudgeting.${column}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {result.years.map((row) => (
            <tr key={row.year}>
              <th scope="row">{t("capitalBudgeting.yearN", { year: row.year })}</th>
              {columns.map((column) => (
                <td className="num" key={column}>
                  {decimalText(row[column], language)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="capital-budgeting-note">{t("capitalBudgeting.rounding")}</p>
    </div>
  );
}

/** FAMA-13 (D904): the five measures, then the yearly table with its rounding note. */
export function CapitalBudgetingResults(shown: Shown) {
  return (
    <div className="capital-budgeting-results">
      <Measures {...shown} />
      <YearlyTable {...shown} />
    </div>
  );
}
