import {
  type DilutionStepFigures,
  type EarningsPerShareFigures,
  type EarningsPerShareInput,
  earningsPerShareClaims,
} from "@erp/core/contracts/earnings-per-share";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { EpsText } from "./earnings-per-share-labels.ts";

type Shown = { result: EarningsPerShareFigures; language: Language; t: EpsText };
/** `input` is the one `result` was calculated from: the claims are decided from it exactly. */
type Props = Shown & { input: EarningsPerShareInput };

const figures = ["available", "weightedShares", "basic"] as const;
const stepColumns = [
  "incrementalEarnings",
  "incrementalShares",
  "incrementalEps",
  "epsAfter",
] as const;
const rules = ["weighted", "basic", "option", "convertible", "order", "exact"] as const;

/** Profit available to ordinary shareholders, weighted average shares and basic EPS. */
function FiguresTable({ result, language, t }: Shown) {
  return (
    <table className="grid eps-table" aria-labelledby="eps-results">
      <tbody>
        {figures.map((figure) => (
          <tr key={figure}>
            <th scope="row">{t(`eps.figure.${figure}`)}</th>
            <td className="num">{decimalText(result[figure], language)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** A step's outcome: an option at or below its exercise price is never tried. */
function conclusion(step: DilutionStepFigures, t: EpsText) {
  if (!step.ranked) return t("eps.conclusion.unranked");
  return t(step.included ? "eps.conclusion.included" : "eps.conclusion.excluded");
}

/**
 * The potential shares in the order they are tried, with each trial's figures; the last row is
 * diluted EPS, under the "EPS after" column.
 */
function DilutionTable({ result, language, t }: Shown) {
  const shown = (value: string | null) => (value === null ? "—" : decimalText(value, language));
  return (
    <table className="grid eps-table" aria-labelledby="eps-process">
      <thead>
        <tr>
          <th scope="col" className="num">
            {t("eps.column.order")}
          </th>
          <th scope="col">{t("eps.column.item")}</th>
          {stepColumns.map((column) => (
            <th key={column} scope="col" className="num">
              {t(`eps.column.${column}`)}
            </th>
          ))}
          <th scope="col">{t("eps.column.conclusion")}</th>
        </tr>
      </thead>
      <tbody>
        {result.steps.map((step, index) => (
          <tr key={step.id}>
            <td className="num">{index + 1}</td>
            <th scope="row">{step.id}</th>
            {stepColumns.map((column) => (
              <td key={column} className="num">
                {shown(step[column])}
              </td>
            ))}
            <td>{conclusion(step, t)}</td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr>
          <th scope="row" colSpan={5}>
            {t("eps.figure.diluted")}
          </th>
          <td className="num">{decimalText(result.diluted, language)}</td>
          <td />
        </tr>
      </tfoot>
    </table>
  );
}

/**
 * Why diluted equals basic, when it does. Whether to say so is `earningsPerShareClaims`'s, as for
 * ✦ (D1144); only "no potential shares" is the page's own (AUDIT-01 C′).
 */
function DilutionNote({ input, result, t }: Omit<Props, "language">) {
  if (result.steps.length === 0) return <p className="eps-note">{t("eps.noPotential")}</p>;
  const { lossAntidilutive, noneDilutive } = earningsPerShareClaims(input);
  if (lossAntidilutive) return <p className="eps-note">{t("eps.lossNote")}</p>;
  if (noneDilutive) return <p className="eps-note">{t("eps.noneDilutive")}</p>;
  return null;
}

/** FAMA-46 (D1135): basic EPS, the dilution trials in order ending with diluted EPS, then the rules. */
export function EarningsPerShareResult(props: Props) {
  const { input, result, t } = props;
  return (
    <div className="eps-results-body">
      <div className="card grid-wrap scroll-hint">
        <FiguresTable {...props} />
      </div>
      <h4 id="eps-process">{t("eps.process")}</h4>
      <div className="card grid-wrap scroll-hint">
        <DilutionTable {...props} />
      </div>
      <p className="eps-note">{t("eps.processNote")}</p>
      <DilutionNote input={input} result={result} t={t} />
      <section className="eps-rules" aria-labelledby="eps-rules">
        <h4 id="eps-rules">{t("eps.rules")}</h4>
        <ul>
          {rules.map((rule) => (
            <li key={rule}>{t(`eps.rule.${rule}`)}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
