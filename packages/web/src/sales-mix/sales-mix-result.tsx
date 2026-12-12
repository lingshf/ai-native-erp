import {
  type SalesMixFigures,
  type SalesMixInput,
  salesMixClaimFigures,
  salesMixClaimText,
} from "@erp/core/contracts/sales-mix";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { SalesMixKey, SalesMixText } from "./sales-mix-labels.ts";

type Shown = { result: SalesMixFigures; language: Language; t: SalesMixText };
/** A claim note and whether it is in the accent colour. */
type Note = readonly [text: string, emphasis: boolean];

/** The claim notes under a table, empty ones left out. */
function Notes({ notes }: { notes: readonly Note[] }) {
  return notes
    .filter(([text]) => text !== "")
    .map(([text, emphasis]) => (
      <p key={text} className={emphasis ? "sm-note sm-emphasis" : "sm-note"}>
        {text}
      </p>
    ));
}

/** A figure cell, the ratio with its "%"; a negative figure is in the accent colour. */
function Figure({
  value,
  language,
  unit = "",
}: {
  value: string;
  language: Language;
  unit?: string;
}) {
  const negative = value.startsWith("-");
  return (
    <td
      className={negative ? "num sm-emphasis" : "num"}
    >{`${decimalText(value, language)}${unit}`}</td>
  );
}

/** Each product's cm and, when W > 0, its break-even units and target units. */
function ProductsTable({ result, language, t }: Shown) {
  const { margins, breakEven, target } = result;
  const columns: (readonly [SalesMixKey, readonly string[]])[] = [["sm.figure.margin", margins]];
  if (breakEven) columns.push(["sm.figure.breakEvenUnits", breakEven.units]);
  if (target) columns.push(["sm.figure.targetUnits", target.units]);
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid sm-table" aria-labelledby="sm-products-table">
        <thead>
          <tr>
            <td />
            {columns.map(([label]) => (
              <th key={label} scope="col">
                {t(label)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {margins.map((_, index) => {
            const product = t("sm.product", { n: index + 1 });
            return (
              <tr key={product}>
                <th scope="row">{product}</th>
                {columns.map(([label, values]) => (
                  <Figure key={label} value={values[index] ?? ""} language={language} />
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** W, S, the ratio, and — when W > 0 — the break-even and target mix units and revenue. */
function MixUnitTable({ result, language, t }: Shown) {
  const rows: (readonly [SalesMixKey, string, unit?: string])[] = [
    ["sm.figure.compositeMargin", result.compositeMargin],
    ["sm.figure.compositePrice", result.compositePrice],
  ];
  const { ratio, breakEven, target } = result;
  if (ratio !== null) rows.push(["sm.figure.ratio", ratio, "%"]);
  if (breakEven)
    rows.push(
      ["sm.figure.breakEvenComposite", breakEven.composite],
      ["sm.figure.breakEvenRevenue", breakEven.revenue],
    );
  if (target)
    rows.push(
      ["sm.figure.targetComposite", target.composite],
      ["sm.figure.targetRevenue", target.revenue],
    );
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid sm-table" aria-labelledby="sm-mix-table">
        <tbody>
          {rows.map(([label, value, unit]) => (
            <tr key={label}>
              <th scope="row">{t(label)}</th>
              <Figure value={value} language={language} unit={unit} />
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * FAMA-53 (D1174): the result in the answer's order — each product's cm, then the mix unit's W,
 * S and ratio with break-even and the target. The notes are the shared claim wording chosen only
 * by `result.claims` (S62 rules 23, 27, 31); the page never decides a claim itself. Negative
 * margins, W ≤ 0 and an unreachable target are in the accent colour.
 */
export function SalesMixResult(shown: Shown & { input: SalesMixInput }) {
  const { result, input, language } = shown;
  const { claims } = result;
  const money = (amount: string) => decimalText(amount, language);
  const notes = salesMixClaimText(language, claims, salesMixClaimFigures({ input, result }, money));
  const noBreakEven = result.breakEven === null;
  return (
    <div className="sm-results-body">
      <h4 id="sm-products-table">{shown.t("sm.byProduct")}</h4>
      <ProductsTable {...shown} />
      <Notes notes={[[notes.margins, claims.margins === "someNegative"]]} />
      <h4 id="sm-mix-table">{shown.t("sm.mixUnit")}</h4>
      <MixUnitTable {...shown} />
      <Notes
        notes={[
          [notes.ratio, false],
          [notes.breakEven, noBreakEven],
          [notes.target, claims.target === "unreachable"],
        ]}
      />
    </div>
  );
}
