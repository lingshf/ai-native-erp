import type { ReactNode } from "react";
import type {
  ProcessCostingAverageUnitCost,
  ProcessCostingFigures,
  ProcessCostingWeightedAverage,
} from "@erp/core/contracts/process-costing";
import type { Language } from "../ui/labels.ts";
import { decimalText } from "./page-text.ts";
import type { ProcessCostingText } from "./process-costing-labels.ts";

type Shown = { result: ProcessCostingFigures; language: Language; t: ProcessCostingText };
type Method = Pick<ProcessCostingWeightedAverage, "equivalentUnits" | "unitCost" | "endingWip">;
type Row = {
  key: string;
  basis?: string;
  cells: (method: Method & { completed: ProcessCostingWeightedAverage["completed"] }) => ReactNode;
  difference?: (difference: { completed: string; endingWip: string }) => string;
};

/** A signed difference in words as well as its sign, never by colour alone (D937). */
function differenceText(value: string, { language, t }: Omit<Shown, "result">) {
  const direction = value.startsWith("-")
    ? t("processCosting.lower")
    : /^0(?:\.0+)?$/u.test(value)
      ? t("processCosting.same")
      : t("processCosting.higher");
  const shown = decimalText(value, language);
  return language === "zh" ? `${shown}（${direction}）` : `${shown} (${direction})`;
}

function rows({ language, t }: Omit<Shown, "result">): Row[] {
  const n = (value: string) => decimalText(value, language);
  const average = (cost: ProcessCostingAverageUnitCost) =>
    cost.status === "value" ? n(cost.value) : t(`processCosting.notApplicable.${cost.reason}`);
  const shownDifference = (value: string) => differenceText(value, { language, t });
  return [
    {
      key: "equivalentUnits",
      cells: ({ equivalentUnits: units }) => `${n(units.materials)} / ${n(units.conversion)}`,
    },
    {
      key: "unitCost",
      basis: t("processCosting.row.unitCostBasis"),
      cells: ({ unitCost: cost }) =>
        `${n(cost.materials)} / ${n(cost.conversion)} / ${n(cost.total)}`,
    },
    {
      key: "completed",
      cells: ({ completed }) => n(completed.total),
      difference: ({ completed }) => shownDifference(completed),
    },
    {
      key: "averageUnitCost",
      basis: t("processCosting.row.averageUnitCostBasis"),
      cells: ({ completed }) => average(completed.averageUnitCost),
    },
    {
      key: "endingWip",
      cells: ({ endingWip: wip }) => `${n(wip.materials)} + ${n(wip.conversion)} = ${n(wip.total)}`,
      difference: ({ endingWip }) => shownDifference(endingWip),
    },
  ];
}

/** FIFO's cost of units completed, expandable into its three parts (D937). */
function FifoCompleted({ result, language, t }: Shown) {
  if (result.fifo.status !== "value") return null;
  const { completed } = result.fifo;
  const parts = ["openingCost", "toFinishOpening", "startedAndCompleted"] as const;
  return (
    <details className="process-costing-parts">
      <summary>{decimalText(completed.total, language)}</summary>
      <span className="process-costing-parts-title">{t("processCosting.fifoParts")}</span>
      <ul>
        {parts.map((part) => (
          <li key={part}>
            {t(`processCosting.part.${part}`)} {decimalText(completed[part], language)}
          </li>
        ))}
      </ul>
    </details>
  );
}

/** One row: the weighted average, FIFO (or why not) and the difference (or "—"). */
function ResultRow({ row, ...shown }: Shown & { row: Row }) {
  const { result, t } = shown;
  const { fifo, difference } = result;
  const fifoCell =
    fifo.status !== "value" ? (
      t(`processCosting.notApplicable.${fifo.reason}`)
    ) : row.key === "completed" ? (
      <FifoCompleted {...shown} />
    ) : (
      row.cells(fifo)
    );
  const differenceCell = !row.difference
    ? "—"
    : difference.status === "value"
      ? row.difference(difference)
      : t(`processCosting.notApplicable.${difference.reason}`);
  return (
    <tr>
      <th scope="row">
        {t(`processCosting.row.${row.key}` as Parameters<typeof t>[0])}
        {row.basis && <span className="process-costing-basis">{row.basis}</span>}
      </th>
      <td className="num">{row.cells(result.weightedAverage)}</td>
      <td className="num">{fifoCell}</td>
      <td className="num">{differenceCell}</td>
    </tr>
  );
}

/**
 * FAMA-17 (D937, D940 ①): one table comparing the two methods. The two unit costs are separate
 * rows with their bases, and the difference column is "—" for both; a figure that does not apply
 * shows its reason, never 0. In teaching mode the accounting principles follow.
 */
export function ProcessCostingResult({ teaching, ...shown }: Shown & { teaching: boolean }) {
  const { result, language, t } = shown;
  return (
    <>
      <p className="process-costing-note">
        {t("processCosting.endingUnits", { units: decimalText(result.endingUnits, language) })}
      </p>
      <div className="card grid-wrap scroll-hint process-costing-frame">
        <table className="grid process-costing-table" aria-labelledby="process-costing-results">
          <thead>
            <tr>
              <th scope="col">{t("processCosting.column.item")}</th>
              <th scope="col">{t("processCosting.column.weightedAverage")}</th>
              <th scope="col">{t("processCosting.column.fifo")}</th>
              <th scope="col">{t("processCosting.column.difference")}</th>
            </tr>
          </thead>
          <tbody>
            {rows(shown).map((row) => (
              <ResultRow key={row.key} row={row} {...shown} />
            ))}
          </tbody>
        </table>
      </div>
      <p className="process-costing-note">{t("processCosting.rounding")}</p>
      {teaching && (
        <section
          className="card process-costing-principles"
          aria-labelledby="process-costing-principles"
        >
          <h4 id="process-costing-principles">{t("processCosting.principlesTitle")}</h4>
          <p>{t("processCosting.principles")}</p>
        </section>
      )}
    </>
  );
}
