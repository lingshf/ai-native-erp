import {
  type AssetGroupClaimFigures,
  type AssetGroupImpairmentFigures,
  type AssetGroupImpairmentInput,
  type AssetGroupImpairmentRow,
  assetGroupImpairmentClaimFigures,
  assetGroupImpairmentClaimText,
  assetGroupImpairmentPrinciple,
} from "@erp/core/contracts/asset-group-impairment";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type {
  AssetGroupImpairmentKey,
  AssetGroupImpairmentText,
} from "./asset-group-impairment-labels.ts";

type Shown = {
  result: AssetGroupImpairmentFigures;
  input: AssetGroupImpairmentInput;
  language: Language;
  t: AssetGroupImpairmentText;
};
type Amount = (value: string) => string;

const isZero = (value: string) => /^0\.00$/u.test(value);

/** The summary above the table; L is the shortfall before allocation, never "impairment loss". */
function summaryItems({ result, t }: Shown, figures: AssetGroupClaimFigures, amount: Amount) {
  const basis = t(`agi.basis.${result.claims.basis}`);
  return [
    ["agi.recoverable", `${figures.recoverable} ${basis}`, false],
    ["agi.groupCarrying", figures.groupCarrying, false],
    ["agi.loss", figures.loss, false],
    ["agi.goodwillLoss", figures.goodwillLoss, !isZero(result.goodwillLoss)],
    ["agi.assetLossTotal", amount(result.assetLossTotal), !isZero(result.assetLossTotal)],
    ["agi.unallocated", figures.unallocated, !isZero(result.unallocated)],
    ["agi.recognised", figures.recognised, false],
  ] as const satisfies readonly (readonly [AssetGroupImpairmentKey, string, boolean])[];
}

function Summary(props: Shown & { figures: AssetGroupClaimFigures; amount: Amount }) {
  const { figures, amount, t } = props;
  return (
    <dl className="agi-summary">
      {summaryItems(props, figures, amount).map(([label, value, emphasis]) => (
        <div key={label}>
          <dt>{t(label)}</dt>
          <dd className={emphasis ? "num agi-emphasis" : "num"}>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** "到限", and for an asset with no room the reason it bears nothing (D1192 ②). */
const limitText = (row: AssetGroupImpairmentRow, t: AssetGroupImpairmentText) =>
  row.limit === "none" ? "" : t(row.limit === "noRoom" ? "agi.noRoom" : "agi.capped");

function AssetRow({
  row,
  at,
  amount,
  t,
}: { row: AssetGroupImpairmentRow; at: number } & Pick<Shown, "t"> & { amount: Amount }) {
  return (
    <tr>
      <th scope="row">{t("agi.assetN", { n: at + 1 })}</th>
      <td className="num">{amount(row.carrying)}</td>
      <td className="num">{row.floor === null ? "—" : amount(row.floor)}</td>
      <td className={isZero(row.loss) ? "num" : "num agi-emphasis"}>{amount(row.loss)}</td>
      <td className="num">{amount(row.after)}</td>
      <td className="agi-emphasis agi-limit">{limitText(row, t)}</td>
    </tr>
  );
}

const headers = [
  "agi.carryingCol",
  "agi.floor",
  "agi.assetLoss",
  "agi.after",
] as const satisfies readonly AssetGroupImpairmentKey[];

/** Every asset (at most 5, all rendered). */
function AllocationTable({ result, t, amount }: Pick<Shown, "result" | "t"> & { amount: Amount }) {
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid agi-table" aria-labelledby="agi-allocation">
        <thead>
          <tr>
            <th scope="col">{t("agi.asset")}</th>
            {headers.map((header) => (
              <th key={header} scope="col" className="num">
                {t(header)}
              </th>
            ))}
            <th scope="col">{t("agi.limit")}</th>
          </tr>
        </thead>
        <tbody>
          {result.rows.map((row, at) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: a row is identified by its asset.
            <AssetRow key={at} row={row} at={at} amount={amount} t={t} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * FAMA-55 (D1192): the summary, the allocation table, then the notes in the answer's order and
 * the fixed ASBE 8 note. The notes are the shared claim wording chosen only by `result.claims`
 * (S62 rules 23, 27, 31); the page never decides a claim itself.
 */
export function AssetGroupImpairmentResult(shown: Shown) {
  const { result, input, language, t } = shown;
  const amount: Amount = (value) => decimalText(value, language);
  const figures = assetGroupImpairmentClaimFigures(result, input, amount);
  const notes = Object.values(assetGroupImpairmentClaimText(language, result.claims, figures));
  return (
    <div className="agi-results-body">
      <Summary {...shown} figures={figures} amount={amount} />
      <h4 id="agi-allocation">{t("agi.allocation")}</h4>
      <AllocationTable result={result} t={t} amount={amount} />
      {[...notes, assetGroupImpairmentPrinciple(language)]
        .filter((text) => text !== "")
        .map((text) => (
          <p key={text} className="agi-note">
            {text}
          </p>
        ))}
    </div>
  );
}
