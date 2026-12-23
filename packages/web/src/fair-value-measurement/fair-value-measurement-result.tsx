import {
  type FairValueMeasurementFigures,
  type FairValueMeasurementInput,
  type FairValueMeasurementMarket,
  type FairValueMeasurementRuleCode,
  fairValueMeasurementClaimFigures,
  fairValueMeasurementClaimText,
  fairValueMeasurementFieldText,
  fairValueMeasurementMarkets,
} from "@erp/core/contracts/fair-value-measurement";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type {
  FairValueMeasurementKey,
  FairValueMeasurementText,
} from "./fair-value-measurement-labels.ts";

type Shown = {
  result: FairValueMeasurementFigures;
  input: FairValueMeasurementInput;
  language: Language;
  t: FairValueMeasurementText;
};

/** The six fixed scope notes (口径), in the spec's order, shown under the claim. */
const scopeNotes = [
  "fvm.scope.twoMarkets",
  "fvm.scope.principalChosen",
  "fvm.scope.costs",
  "fvm.scope.fairValue",
  "fvm.scope.left",
  "fvm.scope.bothMarkets",
] as const satisfies readonly FairValueMeasurementKey[];

/** A comparison row's value in one market: an input normalised to the cent, or a derived amount. */
const comparisonRows = {
  price: ({ input }, m) => fairValueMeasurementFieldText(`price${m}`, input[`price${m}`]),
  transactionCost: ({ input }, m) =>
    fairValueMeasurementFieldText(`transactionCost${m}`, input[`transactionCost${m}`]),
  transportCost: ({ input }, m) =>
    fairValueMeasurementFieldText(`transportCost${m}`, input[`transportCost${m}`]),
  net: ({ result }, m) => result[`net${m}`],
  priceLessTransport: ({ result }, m) => result[`priceLessTransport${m}`],
} as const satisfies Record<string, (shown: Shown, market: FairValueMeasurementMarket) => string>;

/** The two markets side by side (item, A, B); every amount stays on one line (rule 28). */
function ComparisonTable(shown: Shown) {
  const { language, t } = shown;
  return (
    <>
      <h4>{t("fvm.comparison")}</h4>
      <div className="card grid-wrap scroll-hint">
        <table className="grid fvm-table" aria-label={t("fvm.comparison")}>
          <thead>
            <tr>
              <th scope="col">{t("fvm.item")}</th>
              {fairValueMeasurementMarkets.map((market) => (
                <th key={market} scope="col" className="num">
                  {t(`fvm.market.${market}`)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Object.entries(comparisonRows).map(([row, value]) => (
              <tr key={row}>
                <th scope="row">{t(`fvm.row.${row as keyof typeof comparisonRows}`)}</th>
                {fairValueMeasurementMarkets.map((market) => (
                  <td key={market} className="num">
                    {decimalText(value(shown, market), language)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/** The market used, its basis — the principal market if one is chosen — and the fair value. */
function MeasurementTable({ result, input, language, t }: Shown) {
  const basis = input.principalMarket === "none" ? "mostAdvantageous" : "principal";
  const lines = [
    ["fvm.row.market", t(`fvm.market.${result.market}`)],
    ["fvm.row.basis", t(`fvm.basis.${basis}`)],
    ["fvm.row.fairValue", decimalText(result.fairValue, language)],
  ] as const;
  return (
    <>
      <h4>{t("fvm.measurement")}</h4>
      <div className="card grid-wrap scroll-hint">
        <table className="grid fvm-table" aria-label={t("fvm.measurement")}>
          <thead>
            <tr>
              <th scope="col">{t("fvm.item")}</th>
              <th scope="col" className="num">
                {t("fvm.value")}
              </th>
            </tr>
          </thead>
          <tbody>
            {lines.map(([key, value]) => (
              <tr key={key}>
                <th scope="row">{t(key)}</th>
                <td className="num">{value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/**
 * FAMA-82 (D1321): the two markets' comparison, the measurement, the basis claim and the six
 * fixed scope notes. The sentence is the shared wording chosen only by `result.claims` (S63 rules
 * 23, 27, 31).
 */
export function FairValueMeasurementResult(shown: Shown) {
  const { result, input, language, t } = shown;
  const format = (value: string) => decimalText(value, language);
  const figures = fairValueMeasurementClaimFigures(result, input, format);
  return (
    <div className="fvm-results-body">
      <ComparisonTable {...shown} />
      <MeasurementTable {...shown} />
      <p className="fvm-claim">{fairValueMeasurementClaimText(language, result.claims, figures)}</p>
      <div className="fvm-note">
        <p>{t("fvm.scope")}</p>
        <ol className="fvm-scope">
          {scopeNotes.map((key) => (
            <li key={key}>{t(key)}</li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/** D1321: the broken whole-set rule, shown instead of the result. */
export function FairValueMeasurementRules({
  rules,
  t,
}: {
  rules: readonly FairValueMeasurementRuleCode[];
  t: FairValueMeasurementText;
}) {
  return (
    <ul className="fvm-rules">
      {rules.map((code) => (
        <li key={code}>{t(`fvm.rule.${code}`)}</li>
      ))}
    </ul>
  );
}
