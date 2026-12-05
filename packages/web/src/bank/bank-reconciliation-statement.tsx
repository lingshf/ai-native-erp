import type { BankReconciliationFigures } from "@erp/core/contracts/bank-reconciliation";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { BankReconciliationText } from "./bank-reconciliation-labels.ts";

type Shown = { result: BankReconciliationFigures; language: Language; t: BankReconciliationText };

/** Each side of the statement: its key in the result, its heading, balance row and two tables. */
const sides = [
  {
    key: "book",
    heading: "bankReconciliation.bookSide",
    balance: "bankReconciliation.row.bookBalance",
    add: "bankCreditsNotBooked",
    less: "bankDebitsNotBooked",
  },
  {
    key: "bank",
    heading: "bankReconciliation.bankSide",
    balance: "bankReconciliation.row.bankBalance",
    add: "depositsInTransit",
    less: "outstandingPayments",
  },
] as const;

/** One column of the textbook's two-column statement: balance, add, less, adjusted (bold). */
function SideTable({ side, result, language, t }: Shown & { side: (typeof sides)[number] }) {
  const figures = result[side.key];
  const amount = (value: string) => decimalText(value, language);
  const rows = [
    [t(side.balance), figures.balance],
    [
      t("bankReconciliation.row.add", { table: t(`bankReconciliation.table.${side.add}`) }),
      figures.add,
    ],
    [
      t("bankReconciliation.row.less", { table: t(`bankReconciliation.table.${side.less}`) }),
      figures.less,
    ],
  ] as const;
  return (
    <div className={`card grid-wrap bank-reconciliation-side bank-reconciliation-${side.key}`}>
      <table className="grid bank-reconciliation-statement">
        <caption>{t(side.heading)}</caption>
        <tbody>
          {rows.map(([name, value]) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              <td className="num">{amount(value)}</td>
            </tr>
          ))}
          <tr className="bank-reconciliation-adjusted">
            <th scope="row">{t("bankReconciliation.row.adjusted")}</th>
            <td className="num">
              <strong>{amount(figures.adjusted)}</strong>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

/**
 * FAMA-16 (D935): the statement under its one-line method, the verdict in words — never colour
 * alone — and, in teaching mode, the two textbook approaches; neither creates a journal.
 */
export function BankReconciliationStatement({ teaching, ...shown }: Shown & { teaching: boolean }) {
  const { result, language, t } = shown;
  const verdict =
    result.verdict === "balanced"
      ? t("bankReconciliation.verdict.balanced")
      : t("bankReconciliation.verdict.unbalanced", {
          difference: decimalText(result.difference, language),
        });
  return (
    <>
      <p className="bank-reconciliation-intro">{t("bankReconciliation.intro")}</p>
      <div className="bank-reconciliation-sides">
        {sides.map((side) => (
          <SideTable key={side.key} side={side} {...shown} />
        ))}
      </div>
      <p className={`bank-reconciliation-verdict is-${result.verdict}`} role="status">
        {verdict}
      </p>
      {teaching && (
        <section
          className="card bank-reconciliation-principles"
          aria-labelledby="bank-reconciliation-principles"
        >
          <h4 id="bank-reconciliation-principles">{t("bankReconciliation.principlesTitle")}</h4>
          <p>{t("bankReconciliation.principlesChuji")}</p>
          <p>{t("bankReconciliation.principlesOpenStax")}</p>
        </section>
      )}
    </>
  );
}
