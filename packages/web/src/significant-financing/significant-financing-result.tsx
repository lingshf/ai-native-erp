import {
  type SignificantFinancingFigures,
  type SignificantFinancingInput,
  type SignificantFinancingTiming,
  significantFinancingClaimFigures,
  significantFinancingClaimSource,
  significantFinancingClaimText,
} from "@erp/core/contracts/significant-financing";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type {
  SignificantFinancingKey,
  SignificantFinancingText,
} from "./significant-financing-labels.ts";

type Shown = {
  result: SignificantFinancingFigures;
  input: SignificantFinancingInput;
  language: Language;
  t: SignificantFinancingText;
};

/** The seven fixed scope notes (口径), in the spec's order, shown under the footnote. */
const scopeNotes = [
  "sfc.scope.contract",
  "sfc.scope.rate",
  "sfc.scope.expedient",
  "sfc.scope.interest",
  "sfc.scope.outside",
  "sfc.scope.netOfTax",
  "sfc.scope.rounding",
] as const satisfies readonly SignificantFinancingKey[];

/** Table 2's three amount columns, named for what the balance is under each timing. */
const scheduleColumns = {
  deferred: ["sfc.col.deferred.opening", "sfc.col.deferred.interest", "sfc.col.deferred.closing"],
  advance: ["sfc.col.advance.opening", "sfc.col.advance.interest", "sfc.col.advance.closing"],
} as const satisfies Record<SignificantFinancingTiming, readonly SignificantFinancingKey[]>;

/** One row: its shown name, then one amount per column ("" for an empty cell). */
type Row = { name: string; values: readonly string[]; strong?: boolean };

/** One table: a titled `grid` whose rows are headed by name, the amounts on one line each. */
function FigureTable({
  title,
  columns,
  rows,
  variant,
  language,
  t,
}: Pick<Shown, "language" | "t"> & {
  title: SignificantFinancingKey;
  columns: readonly SignificantFinancingKey[];
  rows: readonly Row[];
  /** Table 1's item column keeps 8rem; table 2's year column takes its content's width. */
  variant: "price" | "schedule";
}) {
  const [nameColumn, ...amountColumns] = columns;
  return (
    <>
      <h4>{t(title)}</h4>
      <div className="card grid-wrap scroll-hint">
        <table className={`grid sfc-table sfc-table-${variant}`} aria-label={t(title)}>
          <thead>
            <tr>
              <th scope="col">{t(nameColumn)}</th>
              {amountColumns.map((column) => (
                <th key={column} scope="col" className="num">
                  {t(column)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ name, values, strong }) => (
              <tr key={name} className={strong ? "sfc-strong" : undefined}>
                <th scope="row">{name}</th>
                {values.map((value, column) => (
                  <td key={amountColumns[column]} className="num">
                    {value && decimalText(value, language)}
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

/** Table 1: the consideration, the transaction price (bold) and the financing component. */
function PriceTable({ result, ...shown }: Shown) {
  const { t } = shown;
  const rows: readonly Row[] = [
    { name: t("sfc.row.consideration"), values: [result.consideration] },
    { name: t("sfc.row.transactionPrice"), values: [result.transactionPrice], strong: true },
    { name: t("sfc.row.financingComponent"), values: [result.financingComponent] },
  ];
  return (
    <FigureTable
      {...shown}
      title="sfc.price"
      columns={["sfc.item", "sfc.col.amount"]}
      rows={rows}
      variant="price"
    />
  );
}

/** Table 2: one row per year, then the total of the interest column; none under the expedient. */
function ScheduleTable({ result, input, ...shown }: Shown) {
  const { t } = shown;
  const years: readonly Row[] = result.schedule.map(({ opening, interest, closing }, index) => ({
    name: t("sfc.row.year", { year: index + 1 }),
    values: [opening, interest, closing],
  }));
  const total: Row = {
    name: t("sfc.row.total"),
    values: ["", result.financingComponent, ""],
    strong: true,
  };
  return (
    <>
      <FigureTable
        {...shown}
        title="sfc.schedule"
        columns={["sfc.col.year", ...scheduleColumns[input.timing]]}
        rows={[...years, total]}
        variant="schedule"
      />
      <p className="sfc-note">{t("sfc.scheduleNote")}</p>
    </>
  );
}

/**
 * FAMA-98 (D1364): table 1, table 2 with its note (only without the expedient), the two claims,
 * the rounding footnote and the seven fixed scope notes. The sentences are the shared wording
 * chosen only by the timing and `result.claims` (S63 rules 23, 27, 31).
 */
export function SignificantFinancingResult(shown: Shown) {
  const { result, input, language, t } = shown;
  const figures = significantFinancingClaimFigures(
    significantFinancingClaimSource(result),
    input,
    (value) => decimalText(value, language),
  );
  return (
    <div className="sfc-results-body">
      <PriceTable {...shown} />
      {result.schedule.length > 0 && <ScheduleTable {...shown} />}
      {significantFinancingClaimText(language, result.claims, figures).map((sentence) => (
        <p key={sentence} className="sfc-claim">
          {sentence}
        </p>
      ))}
      <p className="sfc-note">{t("sfc.rounding")}</p>
      <div className="sfc-note">
        <p>{t("sfc.scope")}</p>
        <ol className="sfc-scope">
          {scopeNotes.map((key) => (
            <li key={key}>{t(key)}</li>
          ))}
        </ol>
      </div>
    </div>
  );
}
