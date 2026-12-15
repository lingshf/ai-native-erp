import {
  type ShareBasedPaymentFigures,
  type ShareBasedPaymentInput,
  shareBasedPaymentClaimFigures,
  shareBasedPaymentClaimText,
  shareBasedPaymentPrinciple,
} from "@erp/core/contracts/share-based-payment";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { type Entry, shareBasedPaymentEntries } from "./share-based-payment-entries.ts";
import type { ShareBasedPaymentText } from "./share-based-payment-labels.ts";

type Shown = {
  result: ShareBasedPaymentFigures;
  input: ShareBasedPaymentInput;
  language: Language;
  t: ShareBasedPaymentText;
};
type Group = (value: string) => string;
type TableProps = Pick<Shown, "result" | "t"> & { group: Group };

/** A reversal amount is emphasised; it also carries its minus sign (D1217 red/green theme). */
const amountClass = (amount: string) => (amount.startsWith("-") ? "num sbp-reversal" : "num");

/** One row a year, then the total of the expenses. */
function YearTable({ result, t, group }: TableProps) {
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid sbp-table" aria-labelledby="sbp-results">
        <thead>
          <tr>
            <th scope="col">{t("sbp.year")}</th>
            <th scope="col" className="num">
              {t("sbp.vesting")}
            </th>
            <th scope="col" className="num">
              {t("sbp.cumulative")}
            </th>
            <th scope="col" className="num">
              {t("sbp.expense")}
            </th>
          </tr>
        </thead>
        <tbody>
          {result.years.map(({ year, vesting, cumulative, expense }) => (
            <tr key={year}>
              <th scope="row">{t("sbp.yearLabel", { k: year })}</th>
              <td className="num">{group(String(vesting))}</td>
              <td className="num">{group(cumulative)}</td>
              <td className={amountClass(expense)}>{group(expense)}</td>
            </tr>
          ))}
          <tr className="sbp-total">
            <th scope="row">{t("sbp.total")}</th>
            <td className="num">—</td>
            <td className="num">—</td>
            <td className="num">{group(result.totalExpense)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

/** The entry's name: its year, or the exercise with its shares. */
function entryName({ year }: Entry, { result, t, group }: TableProps) {
  if (year !== null) return t("sbp.yearLabel", { k: year });
  return t("sbp.exerciseEntry", { shares: group(result.exercise?.shares ?? "0") });
}

/** The entry preview: one row a line, the entry named on its first line. */
function EntryTable(props: TableProps) {
  const { result, t, group } = props;
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid sbp-table sbp-entries" aria-label={t("sbp.entries")}>
        <thead>
          <tr>
            <th scope="col">{t("sbp.entry")}</th>
            <th scope="col">{t("sbp.side")}</th>
            <th scope="col">{t("sbp.account")}</th>
            <th scope="col" className="num">
              {t("sbp.amount")}
            </th>
          </tr>
        </thead>
        <tbody>
          {shareBasedPaymentEntries(result).flatMap((entry) =>
            entry.lines.map((line, at) => (
              <tr key={`${entry.year ?? "exercise"}-${line.side}-${line.account}`}>
                <th scope="row">{at === 0 ? entryName(entry, props) : ""}</th>
                <td>{t(line.side === "debit" ? "sbp.debit" : "sbp.credit")}</td>
                <td>{t(line.account)}</td>
                <td className="num">{group(line.amount)}</td>
              </tr>
            )),
          )}
        </tbody>
      </table>
    </div>
  );
}

/**
 * FAMA-58 (D1217): the year table, the reversal and exercise claims, the entry preview, then the
 * fixed note and "the entries are a preview only". The claims are the shared wording chosen only
 * by `result.claims` (S62 rules 23, 27, 31); the page never decides a claim itself. A reversal
 * claim is emphasised and says 冲减 in words.
 */
export function ShareBasedPaymentResult({ result, input, language, t }: Shown) {
  const group: Group = (value) => decimalText(value, language);
  const figures = shareBasedPaymentClaimFigures(result, input, group);
  const claims = shareBasedPaymentClaimText(language, result.claims, figures);
  const reversalClass = result.claims.reversal === "some" ? "sbp-note sbp-emphasis" : "sbp-note";
  return (
    <div className="sbp-results-body">
      <YearTable result={result} t={t} group={group} />
      <p className={reversalClass}>{claims.reversal}</p>
      <p className="sbp-note">{claims.exercise}</p>
      <h4>{t("sbp.entries")}</h4>
      <EntryTable result={result} t={t} group={group} />
      {result.exercise && (
        <p className="sbp-note">
          {t("sbp.remaining", { amount: group(result.exercise.remaining) })}
        </p>
      )}
      <p className="sbp-note">{shareBasedPaymentPrinciple(language)}</p>
      <p className="sbp-note">{t("sbp.previewOnly")}</p>
    </div>
  );
}
