import type {
  DeferredTaxBalanceRow,
  DeferredTaxDifferenceRow,
  DeferredTaxInputs,
  DeferredTaxItem,
} from "@erp/core/contracts/deferred-tax";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { DeferredTaxText } from "./deferred-tax-labels.ts";

export type Shown = { language: Language; t: DeferredTaxText };

/** A result amount, always two places, in cents; and back. */
export const cents = (value: string) => BigInt(value.replace(".", ""));
export function centsAmount(units: bigint): string {
  const digits = (units < 0n ? -units : units).toString().padStart(3, "0");
  return `${units < 0n ? "-" : ""}${digits.slice(0, -2)}.${digits.slice(-2)}`;
}
/** A movement with its sign written out, "+" included. */
export const signedText = (units: bigint, language: Language) =>
  `${units > 0n ? "+" : ""}${decimalText(centsAmount(units), language)}`;

/** A difference with its type in words and an icon, never colour alone. */
function Difference({ value, language, t }: Shown & { value: string }) {
  const units = cents(value);
  const kind = units > 0n ? "taxable" : units < 0n ? "deductible" : "none";
  const icon = { taxable: "▲", deductible: "▼", none: "–" }[kind];
  return (
    <>
      <span>{decimalText(value, language)}</span>
      <span className={`deferred-tax-kind deferred-tax-kind-${kind}`}>
        <span aria-hidden="true">{icon} </span>
        {t(`deferredTax.kind.${kind}`)}
      </span>
    </>
  );
}

/** The closing balance: a deferred tax asset or liability, or nothing. */
function balanceText({ closingAsset, closingLiability }: DeferredTaxBalanceRow, shown: Shown) {
  const { language, t } = shown;
  if (cents(closingAsset) !== 0n)
    return t("deferredTax.dta", { amount: decimalText(closingAsset, language) });
  if (cents(closingLiability) !== 0n)
    return t("deferredTax.dtl", { amount: decimalText(closingLiability, language) });
  return decimalText("0.00", language);
}

/** The year's change in each balance, one per line; a sign flip moves both. */
function movementText(row: DeferredTaxBalanceRow, shown: Shown) {
  const { language, t } = shown;
  const asset = cents(row.closingAsset) - cents(row.openingAsset);
  const liability = cents(row.closingLiability) - cents(row.openingLiability);
  const parts = [
    ...(asset === 0n ? [] : [t("deferredTax.dta", { amount: signedText(asset, language) })]),
    ...(liability === 0n
      ? []
      : [t("deferredTax.dtl", { amount: signedText(liability, language) })]),
  ];
  if (!parts.length) return decimalText("0.00", language);
  return parts.map((part) => (
    <span key={part} className="deferred-tax-part">
      {part}
    </span>
  ));
}

const hasBalances = (row: DeferredTaxDifferenceRow): row is DeferredTaxBalanceRow =>
  "closingAsset" in row;

const sides = ["opening", "closing"] as const;
const amountColumns = ["Carrying", "TaxBase", "Difference"] as const;

/**
 * Each item's carrying amount, tax base and difference at both dates, then its closing deferred
 * tax and the year's movement; a tax loss shows the differences only. At 390 px the table scrolls
 * in its own frame with the item column held.
 */
export function DifferencesTable({
  inputs,
  items,
  ...shown
}: Shown & { inputs: DeferredTaxInputs; items: readonly DeferredTaxDifferenceRow[] }) {
  const { t } = shown;
  const balances = items.every(hasBalances);
  return (
    <div className="card grid-wrap scroll-hint deferred-tax-differences">
      <table className="grid deferred-tax-table">
        <caption>{t("deferredTax.differencesTable")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("deferredTax.column.item")}</th>
            {sides.flatMap((side) =>
              amountColumns.map((column) => (
                <th key={`${side}${column}`} scope="col" className="num">
                  {t(`deferredTax.column.${side}${column}`)}
                </th>
              )),
            )}
            {balances && (
              <>
                <th scope="col" className="num">
                  {t("deferredTax.column.balance")}
                </th>
                <th scope="col" className="num">
                  {t("deferredTax.column.movement")}
                </th>
              </>
            )}
          </tr>
        </thead>
        <tbody>
          {items.map((row, index) => {
            const entered = inputs.items[index];
            return (
              <tr key={row.item}>
                <th scope="row">{t(`deferredTax.item.${row.item as DeferredTaxItem}`)}</th>
                {sides.map((side) => (
                  <SideCells
                    key={side}
                    carrying={entered?.[`${side}Carrying`] ?? ""}
                    taxBase={entered?.[`${side}TaxBase`] ?? ""}
                    difference={row[`${side}Difference`]}
                    {...shown}
                  />
                ))}
                {hasBalances(row) && balances && (
                  <>
                    <td className="num">{balanceText(row, shown)}</td>
                    <td className="num">{movementText(row, shown)}</td>
                  </>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="deferred-tax-note">{t("deferredTax.differenceRule")}</p>
    </div>
  );
}

/** One date's three cells: the typed carrying amount and tax base, then the difference. */
function SideCells({
  carrying,
  taxBase,
  difference,
  ...shown
}: Shown & { carrying: string; taxBase: string; difference: string }) {
  return (
    <>
      <td className="num">{decimalText(carrying, shown.language)}</td>
      <td className="num">{decimalText(taxBase, shown.language)}</td>
      <td className="num">
        <Difference value={difference} {...shown} />
      </td>
    </>
  );
}
