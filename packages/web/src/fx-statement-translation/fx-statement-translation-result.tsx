import {
  type FxStatementTranslationField,
  type FxStatementTranslationFigures,
  type FxStatementTranslationInput,
  fxStatementTranslationClaimText,
  fxStatementTranslationFieldText,
  fxStatementTranslationPrinciple,
} from "@erp/core/contracts/fx-statement-translation";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type {
  FxStatementTranslationKey,
  FxStatementTranslationText,
} from "./fx-statement-translation-labels.ts";

type Shown = {
  result: FxStatementTranslationFigures;
  input: FxStatementTranslationInput;
  language: Language;
  t: FxStatementTranslationText;
};
/** One row: its label, then the foreign amount, the rate and the yuan amount as shown text. */
type Row = readonly [FxStatementTranslationKey, string | null, string | null, string];

const isNegative = (amount: string) => amount.startsWith("-");
const unsigned = (amount: string) => amount.replace(/^-/u, "");
const negativeClass = (base: string, amount: string) =>
  isNegative(amount) ? `${base} fst-negative` : base;

/** A typed field echoed as the core reads it: an amount to the cent, a rate to four places. */
const typedText =
  (input: FxStatementTranslationInput, language: Language) =>
  (field: FxStatementTranslationField) =>
    decimalText(fxStatementTranslationFieldText(field, input[field]), language);

/** The seven rows of 折算后的资产负债表; null is a "—" cell. Formatting only, no arithmetic. */
function statementRows({ result, input, language }: Shown): readonly Row[] {
  const group = (value: string) => decimalText(value, language);
  const typed = typedText(input, language);
  return [
    ["fst.row.assets", typed("totalAssets"), typed("closingRate"), result.assets],
    ["fst.row.liabilities", typed("totalLiabilities"), typed("closingRate"), result.liabilities],
    ["fst.row.paidInCapital", typed("paidInCapital"), typed("capitalRate"), result.paidInCapital],
    [
      "fst.row.retainedEarnings",
      group(result.foreignRetainedEarnings),
      null,
      result.closingRetainedEarnings,
    ],
    ["fst.row.translationDifference", null, null, result.closingTranslationDifference],
    ["fst.row.equity", group(result.foreignEquity), null, result.equity],
    ["fst.row.total", typed("totalAssets"), null, result.assets],
  ];
}

/** The translated balance sheet: foreign currency and rate in the muted colour, then yuan. */
function StatementTable(shown: Shown) {
  const { language, t } = shown;
  const cell = (text: string | null) => (
    <td className="num fst-muted">{text === null ? t("fst.none") : text}</td>
  );
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid fst-table" aria-label={t("fst.statement")}>
        <thead>
          <tr>
            <th scope="col">{t("fst.item")}</th>
            <th scope="col" className="num fst-muted">
              {t("fst.foreign")}
            </th>
            <th scope="col" className="num fst-muted">
              {t("fst.rate")}
            </th>
            <th scope="col" className="num">
              {t("fst.rmb")}
            </th>
          </tr>
        </thead>
        <tbody>
          {statementRows(shown).map(([label, foreign, rate, yuan]) => (
            <tr key={label}>
              <th scope="row">{t(label)}</th>
              {cell(foreign)}
              {cell(rate)}
              <td className={negativeClass("num", yuan)}>{decimalText(yuan, language)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * FAMA-63 (D1251): the translated balance sheet, the net profit's line, this year's difference
 * from the two balances, the claim sentence (its amount unsigned) and the fixed principle. The sentence is the shared
 * wording chosen only by `result.claims` (S63 rules 23, 27, 31); a debit is emphasised and says
 * 借记 in words, not only by colour.
 */
export function FxStatementTranslationResult(shown: Shown) {
  const { result, input, language, t } = shown;
  const group = (value: string) => decimalText(value, language);
  const typed = typedText(input, language);
  const difference = result.translationDifference;
  return (
    <div className="fst-results-body">
      <h4>{t("fst.statement")}</h4>
      <StatementTable {...shown} />
      <p className="fst-line">
        {t("fst.netProfitLine", {
          netProfit: typed("netProfit"),
          rate: typed("averageRate"),
          translated: group(result.netProfit),
        })}
      </p>
      <p className={negativeClass("fst-line", difference)}>
        {t("fst.differenceLine", {
          closing: group(result.closingTranslationDifference),
          opening: typed("openingTranslationDifference"),
          difference: group(difference),
        })}
      </p>
      <p
        className={result.claims.differenceSign === "loss" ? "fst-claim fst-negative" : "fst-claim"}
      >
        {fxStatementTranslationClaimText(language, result.claims, group(unsigned(difference)))}
      </p>
      <p className="fst-note">{fxStatementTranslationPrinciple(language)}</p>
    </div>
  );
}
