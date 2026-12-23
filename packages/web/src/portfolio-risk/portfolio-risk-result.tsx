import {
  type PortfolioRiskFigures,
  type PortfolioRiskInput,
  portfolioRiskClaimFigures,
  portfolioRiskClaimText,
  portfolioRiskRows,
} from "@erp/core/contracts/portfolio-risk";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { PortfolioRiskText } from "./portfolio-risk-labels.ts";

type Shown = { result: PortfolioRiskFigures; language: Language; t: PortfolioRiskText };

/** The five teaching simplifications, shown under the claims. */
const simplifications = ["twoSecurities", "noShort", "given", "rounding", "left"] as const;

/** The return and standard deviation table (item, value); every value stays on one line (rule 28). */
function PortfolioTable({ result, language, t }: Shown) {
  return (
    <>
      <h4>{t("ptf.table")}</h4>
      <div className="card grid-wrap scroll-hint">
        <table className="grid ptf-table" aria-label={t("ptf.table")}>
          <thead>
            <tr>
              <th scope="col">{t("ptf.item")}</th>
              <th scope="col" className="num">
                {t("ptf.value")}
              </th>
            </tr>
          </thead>
          <tbody>
            {portfolioRiskRows.map((row) => (
              <tr key={row}>
                <th scope="row">{t(`ptf.row.${row}`)}</th>
                <td className="num">{decimalText(result[row], language)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/**
 * FAMA-83 (D1322): the result table, the method sentence and the diversification claim, then the
 * five teaching simplifications. The sentences are the shared wording chosen only by
 * `result.claims` (S63 rules 23, 27, 31). Their figures stay as the core writes them — at most
 * 100.00, so nothing to group — and the correlation keeps the ASCII "-" it was typed with.
 */
export function PortfolioRiskResult({ input, ...shown }: Shown & { input: PortfolioRiskInput }) {
  const { result, language, t } = shown;
  const figures = portfolioRiskClaimFigures(result, input);
  return (
    <div className="ptf-results-body">
      <PortfolioTable {...shown} />
      {portfolioRiskClaimText(language, result.claims, figures).map((sentence) => (
        <p key={sentence} className="ptf-claim">
          {sentence}
        </p>
      ))}
      <div className="ptf-note">
        <p>{t("ptf.simplified")}</p>
        <ol className="ptf-simplified">
          {simplifications.map((note) => (
            <li key={note}>{t(`ptf.simplified.${note}`)}</li>
          ))}
        </ol>
      </div>
    </div>
  );
}
