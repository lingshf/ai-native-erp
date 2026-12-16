import {
  type HeldForSaleFigures,
  type HeldForSaleRuleCode,
  heldForSaleClaimFigures,
  heldForSaleClaimText,
  heldForSalePrinciple,
} from "@erp/core/contracts/held-for-sale";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { HeldForSaleKey, HeldForSaleText } from "./held-for-sale-labels.ts";

type Shown = { result: HeldForSaleFigures; language: Language; t: HeldForSaleText };
type Row = Exclude<keyof HeldForSaleFigures, "status" | "claims">;

/** The ten rows of 持有待售资产的计量, in the result's order; L1 and U show even when zero. */
const rows = [
  "bookValue",
  "classificationNet",
  "classificationImpairment",
  "carryingAmountAfterClassification",
  "closingNet",
  "closingImpairment",
  "reversal",
  "unrecognisedIncrease",
  "closingCarryingAmount",
  "impairmentAllowance",
] as const satisfies readonly Row[];

/** A write-down is emphasised, and its row says 减记 in words, not only by colour. */
const writeDowns: ReadonlySet<Row> = new Set(["classificationImpairment", "closingImpairment"]);
const isNonzero = (amount: string) => /[1-9]/u.test(amount);
const amountClass = (row: Row, amount: string) =>
  writeDowns.has(row) && isNonzero(amount) ? "num hfs-emphasis" : "num";

/** The two-column measurement table; every amount stays on one line (rule 28). */
function MeasurementTable({ result, language, t }: Shown) {
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid hfs-table" aria-label={t("hfs.measurement")}>
        <thead>
          <tr>
            <th scope="col">{t("hfs.item")}</th>
            <th scope="col" className="num">
              {t("hfs.amount")}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row}>
              <th scope="row">{t(`hfs.row.${row}` as HeldForSaleKey)}</th>
              <td className={amountClass(row, result[row])}>
                {decimalText(result[row], language)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * FAMA-64 (D1256): the measurement table, the two claim sentences — at classification, then at
 * the reporting date — then the fixed principle and scope note (task book: table, claims, note).
 * The sentences are the shared wording chosen only
 * by `result.claims` (S63 rules 23, 27, 31).
 */
export function HeldForSaleResult(shown: Shown) {
  const { result, language, t } = shown;
  const figures = heldForSaleClaimFigures(result, (value) => decimalText(value, language));
  const sentences = heldForSaleClaimText(language, result.claims, figures);
  return (
    <div className="hfs-results-body">
      <h4>{t("hfs.measurement")}</h4>
      <MeasurementTable {...shown} />
      <p className="hfs-claim">{sentences.classification}</p>
      <p className="hfs-claim">{sentences.remeasurement}</p>
      <p className="hfs-note">
        {heldForSalePrinciple(language).join(language === "zh" ? "" : " ")}
      </p>
      <p className="hfs-note hfs-scope">{t("hfs.assume.scope")}</p>
    </div>
  );
}

/** A whole-set rule is broken: only its explanation, in the emphasis colour and in words. */
export function HeldForSaleRules({
  rules,
  t,
}: {
  rules: readonly HeldForSaleRuleCode[];
  t: HeldForSaleText;
}) {
  return (
    <ul className="hfs-rules">
      {rules.map((code) => (
        <li key={code}>{t(`hfs.rule.${code}`)}</li>
      ))}
    </ul>
  );
}
