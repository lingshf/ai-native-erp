import {
  type IntangibleAssetFigures,
  type IntangibleImpairmentFigures,
  type IntangibleYearFigures,
  intangibleAssetClaims,
} from "@erp/core/contracts/intangible-asset";
import type { Language } from "../ui/labels.ts";
import { decimalText } from "../management/page-text.ts";
import type { IntangibleText } from "./intangible-assets-labels.ts";

type Shown = { result: IntangibleAssetFigures; language: Language; t: IntangibleText };

const cents = (amount: string) => BigInt(amount.replace(".", ""));
const isZero = (amount: string) => cents(amount) === 0n;
const sum = (amounts: readonly string[]) => {
  const total = amounts.reduce((acc, amount) => acc + cents(amount), 0n);
  return `${total / 100n}.${`${total % 100n}`.padStart(2, "0")}`;
};

/** Step 1 and year 1: what is expensed, what becomes the asset, and year 1's total expense. */
function SpendingTable({ result, language, t }: Shown) {
  const amount = (value: string) => decimalText(value, language);
  const rows = [
    ["intangible.row.research", result.expensed.research],
    ["intangible.row.development", result.expensed.development],
    ["intangible.row.expensed", result.expensed.total],
    ["intangible.row.capitalised", result.capitalised],
    ["intangible.row.firstYear", result.firstYearExpense],
  ] as const;
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid intangible-table" aria-labelledby="intangible-spending">
        <caption id="intangible-spending">{t("intangible.spending")}</caption>
        <tbody>
          {rows.map(([key, value]) => (
            <tr key={key}>
              <th scope="row">{t(key)}</th>
              <td className="num">{amount(value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The test's outcome: a loss and what follows it, or no loss and no write-up. */
function ImpairmentSentence({
  test,
  impaired,
  language,
  t,
}: Omit<Shown, "result"> & { test: IntangibleImpairmentFigures; impaired: boolean }) {
  const amount = (value: string) => decimalText(value, language);
  const params = {
    year: test.year,
    next: test.year + 1,
    carrying: amount(test.carryingBefore),
    recoverable: amount(test.recoverable),
    loss: amount(test.loss),
  };
  if (!impaired) return <p>{t("intangible.noLoss", params)}</p>;
  const after = isZero(test.recoverable) ? "intangible.writtenOff" : "intangible.reamortise";
  return (
    <p>
      {t("intangible.loss", params)}
      {t(after, params)}
    </p>
  );
}

/** One year: its months, amortisation, loss (a dash when none) and closing carrying amount. */
function YearRow({ row, language, t }: Omit<Shown, "result"> & { row: IntangibleYearFigures }) {
  const amount = (value: string) => decimalText(value, language);
  return (
    <tr>
      <th scope="row">{t("intangible.year", { n: row.seq })}</th>
      <td className="num">{row.months}</td>
      <td className="num">{amount(row.amortisation)}</td>
      <td className="num">{isZero(row.impairment) ? "—" : amount(row.impairment)}</td>
      <td className="num">{amount(row.carryingEnd)}</td>
    </tr>
  );
}

const columns = ["months", "amortisation", "impairment", "carryingEnd"] as const;

/** Every year in a row, the totals, and the identity amortisation + loss = cost below. */
function ScheduleTable({ result, language, t }: Shown) {
  const amount = (value: string) => decimalText(value, language);
  const amortisation = sum(result.years.map((row) => row.amortisation));
  const loss = result.impairment?.loss ?? "0.00";
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid intangible-table" aria-labelledby="intangible-schedule">
        <caption id="intangible-schedule">{t("intangible.schedule")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("intangible.column.year")}</th>
            {columns.map((column) => (
              <th key={column} scope="col" className="num">
                {t(`intangible.column.${column}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {result.years.map((row) => (
            <YearRow key={row.seq} row={row} language={language} t={t} />
          ))}
        </tbody>
        <tfoot>
          <tr className="intangible-total">
            <th scope="row">{t("intangible.total")}</th>
            <td className="num">{result.lifeYears * 12}</td>
            <td className="num">{amount(amortisation)}</td>
            <td className="num">{amount(loss)}</td>
            <td />
          </tr>
        </tfoot>
      </table>
      <p className="intangible-note intangible-table-note">
        {t("intangible.identity", {
          amortisation: amount(amortisation),
          loss: amount(loss),
          capitalised: amount(result.capitalised),
        })}{" "}
        {t("intangible.rounding")}
      </p>
    </div>
  );
}

/** FAMA-43 (D1129): where the spending goes, then the asset's amortisation and impairment. */
export function IntangibleAssetsResult(props: Shown) {
  const { result, language, t } = props;
  const { assetRecognised: formed, impaired } = intangibleAssetClaims(result);
  return (
    <div className="intangible-results-body">
      <SpendingTable {...props} />
      {formed ? (
        <p>
          {t("intangible.asset", {
            month: result.startMonth,
            years: result.lifeYears,
            months: result.lifeYears * 12,
          })}
        </p>
      ) : (
        <p>{t("intangible.noAsset")}</p>
      )}
      {result.impairment && (
        <ImpairmentSentence
          test={result.impairment}
          impaired={impaired}
          language={language}
          t={t}
        />
      )}
      {formed && <ScheduleTable {...props} />}
    </div>
  );
}
