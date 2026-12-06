import type { BadDebtAllowanceFigures } from "@erp/core/contracts/bad-debt-allowance";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { BadDebtAllowanceText } from "./bad-debt-allowance-labels.ts";

type Shown = { result: BadDebtAllowanceFigures; language: Language; t: BadDebtAllowanceText };

/** Each bucket's estimated loss; the total row is the unrounded sum, rounded once (D944 ④). */
function LossTable({ result, language, t }: Shown) {
  const amount = (value: string) => decimalText(value, language);
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid bad-debt-losses">
        <caption>{t("badDebt.lossTable")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("badDebt.label")}</th>
            <th scope="col" className="num">
              {t("badDebt.balance")}
            </th>
            <th scope="col" className="num">
              {t("badDebt.rate")}
            </th>
            <th scope="col" className="num">
              {t("badDebt.estimatedLoss")}
            </th>
          </tr>
        </thead>
        <tbody>
          {result.buckets.map((bucket, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: a row is its position in the inputs.
            <tr key={index}>
              <th scope="row">{bucket.label}</th>
              <td className="num">{amount(bucket.balance)}</td>
              <td className="num">{amount(bucket.rate)}</td>
              <td className="num">{amount(bucket.estimatedLoss)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="bad-debt-total">
            <th scope="row">{t("badDebt.total")}</th>
            <td className="num">{amount(result.totalReceivables)}</td>
            <td />
            <td className="num">
              <strong>{amount(result.requiredAllowance)}</strong>
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

/** The two lines of the entry, or none when nothing changes; it is never posted. */
function JournalPreview({ result, language, t }: Shown) {
  const { direction, amount } = result.adjustment;
  const expense = t("badDebt.expense");
  const allowance = t("badDebt.allowance");
  const [debit, credit] = direction === "reversal" ? [allowance, expense] : [expense, allowance];
  return (
    <section className="card bad-debt-journal" aria-labelledby="bad-debt-journal">
      <h4 id="bad-debt-journal">{t("badDebt.journal")}</h4>
      {direction === "none" ? (
        <p>{t("badDebt.direction.none")}</p>
      ) : (
        <dl>
          <dt>{t("badDebt.debit", { account: debit })}</dt>
          <dd className="num">{decimalText(amount, language)}</dd>
          <dt className="bad-debt-credit">{t("badDebt.credit", { account: credit })}</dt>
          <dd className="num">{decimalText(amount, language)}</dd>
        </dl>
      )}
      <p className="bad-debt-note">{t("badDebt.previewOnly")}</p>
    </section>
  );
}

/**
 * FAMA-18 (D944): the losses, the required allowance, this period's adjustment as a figure and a
 * word — never colour alone — the journal preview, and the net value; teaching mode adds why.
 */
export function BadDebtAllowanceResult({ teaching, ...shown }: Shown & { teaching: boolean }) {
  const { result, language, t } = shown;
  const amount = (value: string) => decimalText(value, language);
  const ratio = result.allowanceRatio;
  return (
    <>
      <LossTable {...shown} />
      <p className="bad-debt-note">{t("badDebt.rounding")}</p>
      <div className="card bad-debt-adjustment" role="status">
        <span>{t("badDebt.adjustment")}</span>
        <strong className="bad-debt-figure">
          {t(`badDebt.direction.${result.adjustment.direction}`)} {amount(result.adjustment.amount)}
        </strong>
        <span className="bad-debt-note">
          {t("badDebt.required", {
            required: amount(result.requiredAllowance),
            existing: amount(result.existingAllowance),
          })}
        </span>
      </div>
      <JournalPreview {...shown} />
      <p className="bad-debt-net">
        {t("badDebt.net", {
          net: amount(result.netReceivables),
          ratio:
            ratio.status === "value"
              ? t("badDebt.ratio", { value: amount(ratio.value) })
              : t("badDebt.noReceivables"),
        })}
      </p>
      {teaching && (
        <section className="card bad-debt-principles" aria-labelledby="bad-debt-principles">
          <h4 id="bad-debt-principles">{t("badDebt.principlesTitle")}</h4>
          <p>{t("badDebt.principlesRequired")}</p>
          <p>{t("badDebt.principlesDebit")}</p>
        </section>
      )}
    </>
  );
}
