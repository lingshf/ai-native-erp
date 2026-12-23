import {
  type ProjectSensitivityFigures,
  type ProjectSensitivityInput,
  type ProjectSensitivityRuleCode,
  projectSensitivityClaimFigures,
  projectSensitivityClaimText,
  projectSensitivityFieldText,
  projectSensitivityVariables,
} from "@erp/core/contracts/project-sensitivity";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { ProjectSensitivityText } from "./project-sensitivity-labels.ts";

type Shown = {
  result: ProjectSensitivityFigures;
  language: Language;
  t: ProjectSensitivityText;
};

/** The seven teaching simplifications, shown under the claims. */
const simplifications = [
  "investment",
  "level",
  "cashFlow",
  "oneAtATime",
  "coefficient",
  "exact",
  "left",
] as const;

/**
 * Digits grouped for the language, a negative with an ASCII "-" as MA-40's tables print it
 * (D1332: signs only, never colour).
 */
function grouped(value: string, language: Language) {
  return value.startsWith("-")
    ? `-${decimalText(value.slice(1), language)}`
    : decimalText(value, language);
}

/** A two- or three-column table with a header row; the first cell of each row heads the row. */
function Table({
  title,
  head,
  rows,
}: {
  title: string;
  head: readonly string[];
  rows: readonly (readonly [string, ...string[]])[];
}) {
  return (
    <>
      <h4>{title}</h4>
      <div className="card grid-wrap scroll-hint">
        <table className="grid pjs-table" aria-label={title}>
          <thead>
            <tr>
              {head.map((cell, index) => (
                <th key={cell} scope="col" className={index ? "num" : undefined}>
                  {cell}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, ...values]) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                {values.map((value, index) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: the columns are fixed.
                  <td key={index} className="num">
                    {value}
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

type NpvRow =
  | "contributionMargin"
  | "depreciation"
  | "operatingCashFlow"
  | "annuityFactor"
  | "presentValue"
  | "investment"
  | "netPresentValue";

/** The NPV table's seven rows; the annuity factor keeps its four places ungrouped. */
function npvRows({ result, language, t }: Shown, input: ProjectSensitivityInput) {
  const investment = projectSensitivityFieldText("investment", input.investment);
  const row = (key: NpvRow, value: string) => [t(`pjs.row.${key}`), value] as const;
  return [
    row("contributionMargin", grouped(result.contributionMargin, language)),
    row("depreciation", grouped(result.depreciation, language)),
    row("operatingCashFlow", grouped(result.operatingCashFlow, language)),
    row("annuityFactor", result.annuityFactor),
    row("presentValue", grouped(result.presentValue, language)),
    row("investment", grouped(investment, language)),
    row("netPresentValue", grouped(result.netPresentValue, language)),
  ];
}

/**
 * FAMA-87 (D1332): the NPV table, the break-even table and the sensitivity table, then the method
 * sentence, the price sentence and the two claims, then the seven teaching simplifications. The
 * sentences are the shared wording chosen only by `result.claims` (S63 rules 23, 27, 31).
 */
export function ProjectSensitivityResult({
  input,
  ...shown
}: Shown & { input: ProjectSensitivityInput }) {
  const { result, language, t } = shown;
  const variables = projectSensitivityVariables.map((name) => ({
    label: t(`pjs.var.${name}`),
    ...result.variables[name],
  }));
  const figures = projectSensitivityClaimFigures(result, input, (value) =>
    grouped(value, language),
  );
  return (
    <div className="pjs-results-body">
      <Table
        title={t("pjs.npv")}
        head={[t("pjs.item"), t("pjs.value")]}
        rows={npvRows(shown, input)}
      />
      <Table
        title={t("pjs.breakEven")}
        head={[t("pjs.variable"), t("pjs.breakEvenValue"), t("pjs.change")]}
        rows={variables.map((row) => [row.label, grouped(row.breakEven, language), row.change])}
      />
      <Table
        title={t("pjs.sensitivity")}
        head={[t("pjs.variable"), t("pjs.npvAtTenPercent"), t("pjs.coefficient")]}
        rows={variables.map((row) => [
          row.label,
          grouped(row.npvAtTenPercent, language),
          row.coefficient,
        ])}
      />
      {projectSensitivityClaimText(language, result.claims, figures).map((sentence) => (
        <p key={sentence} className="pjs-claim">
          {sentence}
        </p>
      ))}
      <div className="pjs-note">
        <p>{t("pjs.simplified")}</p>
        <ol className="pjs-simplified">
          {simplifications.map((note) => (
            <li key={note}>{t(`pjs.simplified.${note}`)}</li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/** D1332: the broken whole-set rule, shown instead of the three tables. */
export function ProjectSensitivityRules({
  rules,
  t,
}: {
  rules: readonly ProjectSensitivityRuleCode[];
  t: ProjectSensitivityText;
}) {
  return (
    <ul className="pjs-rules">
      {rules.map((code) => (
        <li key={code}>{t(`pjs.rule.${code}`)}</li>
      ))}
    </ul>
  );
}
