import type {
  InventoryCostingFigures,
  InventoryMovingIssue,
} from "@erp/core/contracts/inventory-costing";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { InventoryCostingText } from "./inventory-costing-labels.ts";

type Shown = { result: InventoryCostingFigures; language: Language; t: InventoryCostingText };
const methods = ["fifo", "weightedAverage", "movingAverage"] as const;
type Method = (typeof methods)[number];

/** A fixed two-decimal amount in cents, compared exactly rather than through Number. */
const cents = (amount: string) => BigInt(amount.replace(".", ""));

/** "lowest" and "highest" cost of goods sold, in words so it never rests on colour alone. */
function costRanks(result: InventoryCostingFigures): Partial<Record<Method, "lowest" | "highest">> {
  const costs = methods.map((method) => cents(result[method].costOfGoodsSold));
  // Bigints have no Math.min; the sign of the difference orders them.
  const [low, , high] = [...costs].sort((a, b) => Number(a - b));
  const ranks: Partial<Record<Method, "lowest" | "highest">> = {};
  if (low === high) return ranks;
  for (const [at, method] of methods.entries()) {
    if (costs[at] === low) ranks[method] = "lowest";
    if (costs[at] === high) ranks[method] = "highest";
  }
  return ranks;
}

/** Rows are the methods, columns the unit cost and the three figures; the footer is the total. */
function Comparison({ result, language, t }: Shown) {
  const amount = (value: string) => decimalText(value, language);
  const ranks = costRanks(result);
  const unitCost: Record<Method, string> = {
    fifo: t("costing.byLayer"),
    weightedAverage: amount(result.weightedAverage.unitCost),
    movingAverage: t("costing.perIssue"),
  };
  return (
    <div className="card grid-wrap scroll-hint inventory-costing-comparison">
      <table className="grid">
        <caption>{t("costing.comparison")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("costing.method")}</th>
            {(["unitCost", "costOfGoodsSold", "endingInventory", "grossProfit"] as const).map(
              (column) => (
                <th key={column} scope="col" className="num">
                  {t(`costing.${column}`)}
                </th>
              ),
            )}
          </tr>
        </thead>
        <tbody>
          {methods.map((method) => {
            const rank = ranks[method];
            return (
              <tr key={method}>
                <th scope="row">{t(`costing.method.${method}`)}</th>
                <td className="num">{unitCost[method]}</td>
                <td className="num">
                  {amount(result[method].costOfGoodsSold)}
                  {rank && <span className="inventory-costing-rank">{t(`costing.${rank}`)}</span>}
                </td>
                <td className="num">{amount(result[method].endingInventory)}</td>
                <td className="num">{amount(result[method].grossProfit)}</td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={5}>
              <strong>
                {t("costing.available", {
                  cost: amount(result.available.cost),
                  quantity: amount(result.available.quantity),
                })}
              </strong>{" "}
              {t("costing.availableNote")}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

/** Each issue's cost under one method; the first method is open, the other folded (D958). */
function IssueDetails({
  method,
  issues,
  language,
  t,
}: Omit<Shown, "result"> & {
  method: "fifo" | "movingAverage";
  issues: readonly (Pick<InventoryMovingIssue, "label" | "cost"> & { unitCost?: string })[];
}) {
  const amount = (value: string) => decimalText(value, language);
  const moving = method === "movingAverage";
  return (
    <details className="card inventory-costing-details" open={!moving}>
      <summary>
        {t(`costing.method.${method}`)} · {t("costing.details")}
      </summary>
      <table className="grid">
        <thead>
          <tr>
            <th scope="col">{t("costing.label")}</th>
            {moving && (
              <th scope="col" className="num">
                {t("costing.unitCost")}
              </th>
            )}
            <th scope="col" className="num">
              {t("costing.issueCost")}
            </th>
          </tr>
        </thead>
        <tbody>
          {issues.map((issue, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: an issue is its position in the inputs.
            <tr key={index}>
              <th scope="row">{issue.label}</th>
              {moving && <td className="num">{amount(issue.unitCost ?? "")}</td>}
              <td className="num">{amount(issue.cost)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

/** Each method's two-line entry for the month's issues; it is never posted. */
function JournalPreview({ result, language, t }: Shown) {
  return (
    <section className="card inventory-costing-journal" aria-labelledby="inventory-costing-journal">
      <h4 id="inventory-costing-journal">{t("costing.journal")}</h4>
      {methods.map((method) => {
        const cost = decimalText(result[method].costOfGoodsSold, language);
        return (
          <div key={method} className="inventory-costing-entry">
            <h5>{t(`costing.method.${method}`)}</h5>
            <dl>
              <dt>{t("costing.debit")}</dt>
              <dd className="num">{cost}</dd>
              <dt className="inventory-costing-credit">{t("costing.credit")}</dt>
              <dd className="num">{cost}</dd>
            </dl>
          </div>
        );
      })}
      <p className="inventory-costing-note">{t("costing.previewOnly")}</p>
    </section>
  );
}

/**
 * FAMA-20 (D958): the three methods side by side, the cost of each issue, a journal preview per
 * method and the rounding note; teaching mode adds the principles.
 */
export function InventoryCostingResult({ teaching, ...shown }: Shown & { teaching: boolean }) {
  const { result, t } = shown;
  return (
    <>
      <Comparison {...shown} />
      <p className="inventory-costing-note">{t("costing.rounding")}</p>
      <IssueDetails {...shown} method="fifo" issues={result.fifo.issues} />
      <IssueDetails {...shown} method="movingAverage" issues={result.movingAverage.issues} />
      <JournalPreview {...shown} />
      {teaching && (
        <section
          className="card inventory-costing-principles"
          aria-labelledby="inventory-costing-principles"
        >
          <h4 id="inventory-costing-principles">{t("costing.principlesTitle")}</h4>
          <p>{t("costing.principlesMethods")}</p>
          <p>{t("costing.principlesPrices")}</p>
          <p>{t("costing.principlesConsistency")}</p>
        </section>
      )}
    </>
  );
}
