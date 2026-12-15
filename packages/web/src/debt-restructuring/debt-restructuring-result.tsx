import {
  type DebtRestructuringEntryLine,
  type DebtRestructuringFigures,
  debtRestructuringClaimFigures,
  debtRestructuringClaimText,
  debtRestructuringPrinciple,
} from "@erp/core/contracts/debt-restructuring";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { DebtRestructuringKey, DebtRestructuringText } from "./debt-restructuring-labels.ts";

type Shown = { result: DebtRestructuringFigures; language: Language; t: DebtRestructuringText };
type Group = (value: string) => string;
type Row = readonly [label: string, amount: string];

const isLoss = (amount: string) => amount.startsWith("-");
/** A loss is emphasised and says 损失 / loss in words, not only by its colour (D1225). */
const amountClass = (amount: string) => (isLoss(amount) ? "num dr-loss" : "num");
const gainLabel = (label: string, amount: string, t: DebtRestructuringText) =>
  isLoss(amount) ? `${label}${t("dr.loss")}` : label;

/** One side's small table: item and amount. */
function FigureTable({
  caption,
  rows,
  t,
  group,
}: {
  caption: string;
  rows: readonly Row[];
  t: DebtRestructuringText;
  group: Group;
}) {
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid dr-table" aria-label={caption}>
        <thead>
          <tr>
            <th scope="col">{t("dr.item")}</th>
            <th scope="col" className="num">
              {t("dr.amount")}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, amount]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              <td className={amountClass(amount)}>{group(amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The creditor's rows: B − A, F + T and the investment income. */
function creditorRows({ creditor }: DebtRestructuringFigures, t: DebtRestructuringText): Row[] {
  return [
    [t("dr.carrying"), creditor.carrying],
    [t("dr.cost"), creditor.cost],
    [gainLabel(t("dr.creditorGain"), creditor.gain, t), creditor.gain],
  ];
}

/** The debtor's rows: the gain alone, or the shares' figures before it. */
function debtorRows({ method, debtor }: DebtRestructuringFigures, t: DebtRestructuringText): Row[] {
  const gain: Row = [gainLabel(t(`dr.debtorGain.${method}`), debtor.gain, t), debtor.gain];
  if (!("fairValue" in debtor)) return [gain];
  return [
    [t("dr.sharesFairValue"), debtor.fairValue],
    [t("dr.shareCapital"), debtor.shareCapital],
    [t("dr.premium"), debtor.premium],
    gain,
  ];
}

/** One side's entry preview: one row a line. */
function EntryTable({
  caption,
  lines,
  t,
  group,
}: {
  caption: string;
  lines: readonly DebtRestructuringEntryLine[];
  t: DebtRestructuringText;
  group: Group;
}) {
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid dr-table" aria-label={caption}>
        <thead>
          <tr>
            <th scope="col">{t("dr.side")}</th>
            <th scope="col">{t("dr.account")}</th>
            <th scope="col" className="num">
              {t("dr.amount")}
            </th>
          </tr>
        </thead>
        <tbody>
          {lines.map((line) => (
            <tr key={`${line.side}-${line.account}`}>
              <td>{t(line.side === "debit" ? "dr.debit" : "dr.credit")}</td>
              <td>{t(`dr.account.${line.account}` as DebtRestructuringKey)}</td>
              <td className="num">{group(line.amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const claimClass = (outcome: string) => (outcome === "loss" ? "dr-note dr-emphasis" : "dr-note");

/**
 * FAMA-59 (D1225): two columns — the creditor's and the debtor's figures, each with its claim —
 * then both entry previews, the fixed note and "the entries are a preview only". The claims are
 * the shared wording chosen only by `result.claims` (S62 rules 23, 27, 31); a loss claim is
 * emphasised and says 借记 in words.
 */
export function DebtRestructuringResult({ result, language, t }: Shown) {
  const group: Group = (value) => decimalText(value, language);
  const figures = debtRestructuringClaimFigures(result, group);
  const claims = debtRestructuringClaimText(language, result.method, result.claims, figures);
  const table = { t, group };
  return (
    <div className="dr-results-body">
      <div className="dr-sides">
        <section className="dr-side" aria-labelledby="dr-creditor">
          <h4 id="dr-creditor">{t("dr.creditor")}</h4>
          <FigureTable {...table} caption={t("dr.creditor")} rows={creditorRows(result, t)} />
          <p className={claimClass(result.claims.creditor)}>{claims.creditor}</p>
        </section>
        <section className="dr-side" aria-labelledby="dr-debtor">
          <h4 id="dr-debtor">{t("dr.debtor")}</h4>
          <FigureTable {...table} caption={t("dr.debtor")} rows={debtorRows(result, t)} />
          <p className={claimClass(result.claims.debtor)}>{claims.debtor}</p>
        </section>
      </div>
      <h4>{t("dr.entries.creditor")}</h4>
      <EntryTable {...table} caption={t("dr.entries.creditor")} lines={result.entries.creditor} />
      <h4>{t("dr.entries.debtor")}</h4>
      <EntryTable {...table} caption={t("dr.entries.debtor")} lines={result.entries.debtor} />
      <p className="dr-note">{debtRestructuringPrinciple(language)}</p>
      <p className="dr-note">{t("dr.previewOnly")}</p>
    </div>
  );
}
