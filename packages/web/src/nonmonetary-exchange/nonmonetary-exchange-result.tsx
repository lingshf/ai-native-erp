import {
  type NonmonetaryExchangeBasis,
  type NonmonetaryExchangeFigures,
  type NonmonetaryExchangeMeasure,
  type NonmonetaryExchangeRuleCode,
  nonmonetaryExchangeClaimFigures,
  nonmonetaryExchangeClaimText,
  nonmonetaryExchangePrinciple,
  nonmonetaryExchangeRatioText,
} from "@erp/core/contracts/nonmonetary-exchange";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type {
  NonmonetaryExchangeKey,
  NonmonetaryExchangeText,
} from "./nonmonetary-exchange-labels.ts";

type Group = (value: string) => string;
type Shown = { result: NonmonetaryExchangeFigures; language: Language; t: NonmonetaryExchangeText };
type Table = { t: NonmonetaryExchangeText; group: Group };

const bases = [
  "fairValue",
  "carryingAmount",
] as const satisfies readonly NonmonetaryExchangeBasis[];
const isLoss = (amount: string) => amount.startsWith("-");

/** One basis's figures: the chosen one's, the other's, or null where it does not apply. */
const measureAt = (result: NonmonetaryExchangeFigures, basis: NonmonetaryExchangeBasis) =>
  basis === result.basis ? result : result.alternative;

/** A column's head: its basis and 本例 or 对照. */
function ColumnHead({
  basis,
  chosen,
  t,
}: {
  basis: NonmonetaryExchangeBasis;
  chosen: boolean;
  t: NonmonetaryExchangeText;
}) {
  return (
    <th scope="col" className={chosen ? "num ne-chosen" : "num ne-compared"}>
      {t(`ne.column.${basis}`)}
      <span className="ne-mark">{t(chosen ? "ne.chosen" : "ne.compared")}</span>
    </th>
  );
}

/** One cell: the amount, a loss in words too, or 不适用. */
function MeasureCell({
  measure,
  row,
  chosen,
  t,
  group,
}: Table & { measure: NonmonetaryExchangeMeasure | null; row: "cost" | "gain"; chosen: boolean }) {
  const tone = chosen ? "num ne-chosen" : "num ne-compared";
  if (!measure) return <td className={tone}>{t("ne.notApplicable")}</td>;
  const amount = measure[row];
  if (!isLoss(amount)) return <td className={tone}>{group(amount)}</td>;
  return <td className={`${tone} ne-loss`}>{`${group(amount)}${t("ne.loss")}`}</td>;
}

/** 换入资产成本与损益: two rows, the fair value and carrying amount columns side by side. */
function MeasureTable({ result, t, group }: Table & { result: NonmonetaryExchangeFigures }) {
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid ne-table" aria-label={t("ne.measure")}>
        <thead>
          <tr>
            <th scope="col">{t("ne.item")}</th>
            {bases.map((basis) => (
              <ColumnHead key={basis} basis={basis} chosen={basis === result.basis} t={t} />
            ))}
          </tr>
        </thead>
        <tbody>
          {(["cost", "gain"] as const).map((row) => (
            <tr key={row}>
              <th scope="row">{t(`ne.${row}`)}</th>
              {bases.map((basis) => (
                <MeasureCell
                  key={basis}
                  measure={measureAt(result, basis)}
                  row={row}
                  chosen={basis === result.basis}
                  t={t}
                  group={group}
                />
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The entry preview: one row a line, then the debit total that equals the credit total. */
function EntryTable({ result, t, group }: Table & { result: NonmonetaryExchangeFigures }) {
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid ne-table" aria-label={t("ne.entries")}>
        <thead>
          <tr>
            <th scope="col">{t("ne.side")}</th>
            <th scope="col">{t("ne.account")}</th>
            <th scope="col" className="num">
              {t("ne.amount")}
            </th>
          </tr>
        </thead>
        <tbody>
          {result.entries.map((line) => (
            <tr key={`${line.side}-${line.account}`}>
              <td>{t(line.side === "debit" ? "ne.debit" : "ne.credit")}</td>
              <td>{t(`ne.account.${line.account}`)}</td>
              <td className="num">{group(line.amount)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" colSpan={2}>
              {t("ne.total")}
            </th>
            <td className="num">{group(result.total)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

/**
 * FAMA-62 (D1240): the ratio line, the two bases side by side, the basis claim with its cost
 * (at carrying amount it also says no gain or loss is recognised), the gain or loss claim, the entry
 * preview and the fixed notes. The sentences are the shared wording chosen only by
 * `result.claims` (S63 rules 23, 27, 31); a loss is emphasised and says 借记 in words.
 */
export function NonmonetaryExchangeResult({ result, language, t }: Shown) {
  const group: Group = (value) => decimalText(value, language);
  const claims = nonmonetaryExchangeClaimText(
    language,
    result.claims,
    nonmonetaryExchangeClaimFigures(result, group),
  );
  const table = { t, group };
  const lossClass = result.claims.gainLoss === "loss" ? "ne-note ne-emphasis" : "ne-note";
  return (
    <div className="ne-results-body">
      <p className="ne-ratio">{nonmonetaryExchangeRatioText(language, result.bootRatio)}</p>
      <h4>{t("ne.measure")}</h4>
      <MeasureTable {...table} result={result} />
      <p className="ne-note">{claims.basis}</p>
      {claims.gainLoss && <p className={lossClass}>{claims.gainLoss}</p>}
      <h4>{t("ne.entries")}</h4>
      <EntryTable {...table} result={result} />
      <p className="ne-note">{nonmonetaryExchangePrinciple(language)}</p>
      <p className="ne-note">{t("ne.previewOnly")}</p>
    </div>
  );
}

/** A whole-set rule is broken: only its explanation, in the warning colour and in words. */
export function NonmonetaryExchangeRules({
  rules,
  t,
}: {
  rules: readonly NonmonetaryExchangeRuleCode[];
  t: NonmonetaryExchangeText;
}) {
  return (
    <ul className="ne-rules">
      {rules.map((code) => (
        <li key={code}>{t(`ne.rule.${code}` as NonmonetaryExchangeKey)}</li>
      ))}
    </ul>
  );
}
