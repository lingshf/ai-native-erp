import type { InvestmentCenterText } from "./investment-center-labels.ts";
import { formats, type Shown } from "./investment-center-format.ts";

/** A verdict as an icon and a word, never colour alone. */
function Verdict({ accept, t }: { accept: boolean; t: InvestmentCenterText }) {
  return (
    <span className={accept ? "investment-accept" : "investment-reject"}>
      <span aria-hidden="true">{accept ? "✓ " : "✗ "}</span>
      {t(accept ? "center.accept" : "center.reject")}
    </span>
  );
}

/** One decision line: the measure, its verdict, then the comparison behind it. */
function DecisionLine({
  measure,
  accept,
  basis,
  t,
}: {
  measure: string;
  accept: boolean;
  basis: string;
  t: InvestmentCenterText;
}) {
  return (
    <p>
      {measure}
      <Verdict accept={accept} t={t} />
      {basis}
    </p>
  );
}

const sign = (accept: boolean) => (accept ? "≥" : "<");

/**
 * The exact figures decide; the shown ones are rounded to cents. A reject whose two sides round
 * to the same figure would read "20.00 % < 20.00 %", so such a basis names the tie and the
 * unrounded relation instead (an accept can never look reversed: rounding keeps "≥").
 */
function bases({ result, inputs, language, t }: Shown, byRoi: boolean, byRi: boolean) {
  const { money, percent } = formats(language, t);
  const { project, after, current } = result;
  const roi = { project: percent(project?.roi ?? ""), now: percent(current.roi) };
  const afterRoi = percent(after?.roi ?? "");
  const riIncome = project?.residualIncome ?? "";
  return {
    roi:
      !byRoi && afterRoi === roi.now
        ? t("center.byRoiBasisTied", { now: roi.now })
        : t("center.byRoiBasis", { after: afterRoi, sign: sign(byRoi), now: roi.now }),
    residualIncome:
      !byRi && /^-?0\.00$/u.test(riIncome)
        ? t("center.byResidualIncomeBasisTied", { income: money("0") })
        : t("center.byResidualIncomeBasis", { income: money(riIncome), sign: sign(byRi) }),
    conflict: { ...roi, required: percent(inputs.requiredRate) },
  };
}

/** The two decision lines, and when they disagree, the sentence for the conflict's direction. */
export function Decisions(shown: Shown) {
  const { result, projectBreaksEven, t } = shown;
  const { decision, project, after } = result;
  if (!decision || !project || !after)
    return <p className="investment-note">{t("center.noProject")}</p>;
  const byRoi = decision.byRoi === "accept";
  const byRi = decision.byResidualIncome === "accept";
  const basis = bases(shown, byRoi, byRi);
  // In the forward conflict the exact residual income is ≥ 0, so "not breaking even" is "gains".
  const sentence = byRoi ? "conflictReverse" : projectBreaksEven ? "conflictEven" : "conflictGain";
  const { project: p, required, now } = basis.conflict;
  // Which of the sentence's comparisons are strict: "just meets" and "not below" hold at a tie.
  const tied =
    (sentence !== "conflictEven" && p === required) ||
    (sentence !== "conflictReverse" && p === now);
  return (
    <div className="investment-decisions">
      <DecisionLine measure={t("center.byRoi")} accept={byRoi} basis={basis.roi} t={t} />
      <DecisionLine
        measure={t("center.byResidualIncome")}
        accept={byRi}
        basis={basis.residualIncome}
        t={t}
      />
      {decision.goalConflict && (
        <p className="investment-conflict">
          <strong>
            <span aria-hidden="true">⚠ </span>
            {t(projectBreaksEven ? "center.measuresDisagree" : "center.conflict")}
          </strong>{" "}
          {t(`center.${sentence}`, basis.conflict)}
          {tied && t("center.conflictTied")}
        </p>
      )}
    </div>
  );
}
