import {
  type LeaseOrBuyFigures,
  type LeaseOrBuyInput,
  type LeaseOrBuyRuleCode,
  leaseOrBuyClaimFigures,
  leaseOrBuyClaimText,
  leaseOrBuyFieldText,
  leaseOrBuyTeaching,
} from "@erp/core/contracts/lease-or-buy";
import { Fragment } from "react";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { LeaseOrBuyKey, LeaseOrBuyText } from "./lease-or-buy-labels.ts";

type Shown = { result: LeaseOrBuyFigures; language: Language; t: LeaseOrBuyText };
type Row = Exclude<keyof LeaseOrBuyFigures, "status" | "claims">;

/** The three tables and their rows, in the task's order. */
const tables = [
  ["lb.discount", ["afterTaxBorrowingRate", "annuityFactor", "discountFactor"]],
  [
    "lb.buying",
    [
      "annualDepreciation",
      "depreciationTaxShield",
      "pvTaxShields",
      "bookValueAtEnd",
      "disposalGain",
      "gainTax",
      "afterTaxResidual",
      "pvResidual",
      "netCostOfBuying",
    ],
  ],
  ["lb.leasing", ["afterTaxRent", "pvAfterTaxRent", "netAdvantageOfLeasing"]],
] as const satisfies readonly (readonly [LeaseOrBuyKey, readonly Row[]])[];

/** The rate and the factors keep their own places and take no digit grouping. */
const UNGROUPED = new Set<Row>(["afterTaxBorrowingRate", "annuityFactor", "discountFactor"]);
/** The signed rows whose negative value is emphasised; the minus sign stays too. */
const EMPHASISED = new Set<Row>(["disposalGain", "gainTax", "netAdvantageOfLeasing"]);

const valueClass = (row: Row, value: string) =>
  EMPHASISED.has(row) && value.startsWith("-") ? "num lb-emphasis" : "num";

type TableProps = Omit<Shown, "result"> & {
  title: LeaseOrBuyKey;
  rows: readonly Row[];
  values: Readonly<Record<Row, string>>;
};

/** One two-column table (item, value); every value stays on one line (rule 28). */
function ValueTable({ title, rows, values, language, t }: TableProps) {
  const shownValue = (row: Row) =>
    UNGROUPED.has(row) ? values[row] : decimalText(values[row], language);
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid lb-table" aria-label={t(title)}>
        <thead>
          <tr>
            <th scope="col">{t("lb.item")}</th>
            <th scope="col" className="num">
              {t("lb.value")}
            </th>
          </tr>
          {title !== "lb.discount" && (
            <tr>
              <th scope="colgroup" colSpan={2} className="lb-sign-note">
                {t("lb.signNote")}
              </th>
            </tr>
          )}
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row}>
              <th scope="row">{t(`lb.row.${row}`)}</th>
              <td className={valueClass(row, values[row])}>{shownValue(row)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const notes = ["rent", "depreciation", "residual", "excluded", "rates", "factors"] as const;

/**
 * FAMA-77 (D1311): the discount-factor, buying and leasing tables, the claim sentences — the
 * decision, then the residual tax, then the detail sentence — then the fixed teaching paragraph, as MA-33,
 * and the six fixed notes. The
 * sentences are the shared wording chosen only by `result.claims` (S63 rules 23, 27, 31).
 */
export function LeaseOrBuyResult({ input, ...shown }: Shown & { input: LeaseOrBuyInput }) {
  const { result, language, t } = shown;
  const format = (value: string) => decimalText(value, language);
  const residual = leaseOrBuyFieldText("residualProceeds", input.residualProceeds);
  const sentences = leaseOrBuyClaimText(
    language,
    result.claims,
    leaseOrBuyClaimFigures(result, residual, format),
  );
  return (
    <div className="lb-results-body">
      {tables.map(([title, rows]) => (
        <Fragment key={title}>
          <h4>{t(title)}</h4>
          <ValueTable title={title} rows={rows} values={result} language={language} t={t} />
        </Fragment>
      ))}
      {sentences.map((sentence) => (
        <p key={sentence} className="lb-claim">
          {sentence}
        </p>
      ))}
      <p className="lb-teaching">
        {leaseOrBuyTeaching(language).join(language === "zh" ? "" : " ")}
      </p>
      <h4>{t("lb.notes")}</h4>
      <ol className="lb-notes">
        {notes.map((note) => (
          <li key={note}>{t(`lb.note.${note}`)}</li>
        ))}
      </ol>
    </div>
  );
}

/** D1311 ③: the broken whole-set rule, shown instead of the result. */
export function LeaseOrBuyRules({
  rules,
  t,
}: {
  rules: readonly LeaseOrBuyRuleCode[];
  t: LeaseOrBuyText;
}) {
  return (
    <ul className="lb-rules">
      {rules.map((code) => (
        <li key={code}>{t(`lb.rule.${code}`)}</li>
      ))}
    </ul>
  );
}
