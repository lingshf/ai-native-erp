import {
  type ContractCostsFigures,
  type ContractCostsInput,
  type ContractCostsRuleCode,
  contractCostsClaimFigures,
  contractCostsClaimText,
} from "@erp/core/contracts/contract-costs";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { ContractCostsKey, ContractCostsText } from "./contract-costs-labels.ts";

type Shown = {
  result: ContractCostsFigures;
  input: ContractCostsInput;
  language: Language;
  t: ContractCostsText;
};

/** The seven fixed scope notes (口径), in the spec's order, shown under the footnote. */
const scopeNotes = [
  "ccs.scope.incremental",
  "ccs.scope.qualifying",
  "ccs.scope.expedient",
  "ccs.scope.straightLine",
  "ccs.scope.impairment",
  "ccs.scope.netOfTax",
  "ccs.scope.rounding",
] as const satisfies readonly ContractCostsKey[];

/** One row: its label, then one value per column. */
type Row = readonly [ContractCostsKey, ...string[]];

/** One table: a titled `grid` with an item column and its figure columns, rows headed by label. */
function FigureTable({
  title,
  columns,
  rows,
  strong,
  language,
  t,
}: Pick<Shown, "language" | "t"> & {
  title: ContractCostsKey;
  columns: readonly ContractCostsKey[];
  rows: readonly Row[];
  strong: readonly ContractCostsKey[];
}) {
  return (
    <>
      <h4>{t(title)}</h4>
      <div className="card grid-wrap scroll-hint">
        <table className="grid ccs-table" aria-label={t(title)}>
          <thead>
            <tr>
              <th scope="col">{t("ccs.item")}</th>
              {columns.map((column) => (
                <th key={column} scope="col" className="num">
                  {t(column)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, ...values]) => (
              <tr key={label} className={strong.includes(label) ? "ccs-strong" : undefined}>
                <th scope="row">{t(label)}</th>
                {values.map((value, column) => (
                  <td key={columns[column]} className="num">
                    {decimalText(value, language)}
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

/** Table 1: each cost from what was incurred to its carrying amount before impairment. */
function CostTable({ result, ...shown }: Shown) {
  const rows: readonly Row[] = [
    ["ccs.row.incurred", result.costsIncurredToObtain, result.costsIncurredToFulfil],
    ["ccs.row.expensed", result.expensedToObtain, result.expensedToFulfil],
    ["ccs.row.asset", result.assetToObtain, result.assetToFulfil],
    ["ccs.row.monthly", result.monthlyToObtain, result.monthlyToFulfil],
    ["ccs.row.amortised", result.amortisedToObtain, result.amortisedToFulfil],
    ["ccs.row.carrying", result.carryingToObtain, result.carryingToFulfil],
  ];
  return (
    <FigureTable
      {...shown}
      title="ccs.costs"
      columns={["ccs.col.obtain", "ccs.col.fulfil"]}
      rows={rows}
      strong={["ccs.row.asset", "ccs.row.carrying"]}
    />
  );
}

/** Table 2: both carrying amounts together against the consideration left less costs to come. */
function TestTable({ result, ...shown }: Shown) {
  const rows: readonly Row[] = [
    ["ccs.row.carryingTotal", result.carryingTotal],
    ["ccs.row.considerationLeft", result.considerationLeft],
    ["ccs.row.costsToCome", result.costsToComeShown],
    ["ccs.row.difference", result.difference],
    ["ccs.row.impairmentLoss", result.impairmentLoss],
    ["ccs.row.carryingAfter", result.carryingAfter],
  ];
  return (
    <FigureTable
      {...shown}
      title="ccs.test"
      columns={["ccs.col.amount"]}
      rows={rows}
      strong={["ccs.row.difference", "ccs.row.carryingAfter"]}
    />
  );
}

/**
 * FAMA-96 (D1361): the two tables, the two claims, the rounding footnote and the seven fixed scope
 * notes. The sentences are the shared wording chosen only by `result.claims` (S63 rules 23, 27,
 * 31).
 */
export function ContractCostsResult(shown: Shown) {
  const { result, input, language, t } = shown;
  const figures = contractCostsClaimFigures(result, input, (value) =>
    decimalText(value, language),
  );
  return (
    <div className="ccs-results-body">
      <CostTable {...shown} />
      <TestTable {...shown} />
      {contractCostsClaimText(language, result.claims, figures).map((sentence) => (
        <p key={sentence} className="ccs-claim">
          {sentence}
        </p>
      ))}
      <p className="ccs-note">{t("ccs.rounding")}</p>
      <div className="ccs-note">
        <p>{t("ccs.scope")}</p>
        <ol className="ccs-scope">
          {scopeNotes.map((key) => (
            <li key={key}>{t(key)}</li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/** The broken whole-set rule, shown instead of the result. */
export function ContractCostsRules({
  rules,
  t,
}: {
  rules: readonly ContractCostsRuleCode[];
  t: ContractCostsText;
}) {
  return (
    <ul className="ccs-rules">
      {rules.map((code) => (
        <li key={code}>{t(`ccs.rule.${code}`)}</li>
      ))}
    </ul>
  );
}
