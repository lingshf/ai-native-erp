import type { ProfitEffect } from "@erp/core/contracts/transfer-pricing";
import type { Language } from "../ui/labels.ts";
import { decimalText } from "./page-text.ts";
import type { TransferPricingText } from "./transfer-pricing-labels.ts";

// FAMA-27 (D1017) "可读性": every word follows the exact figures. A change is worded by its
// `effect`, never by its shown sign; a comparison whose two sides round to the same figure names
// the unrounded relation and shows no symbol, so no false inequality such as "50.00 > 50.00".

/** A shown decimal ("120000.00", "-0.02") grouped for the language. */
export const money = (value: string, language: Language) => decimalText(value, language);

/** An input as typed ("30", "30.5") shown with two places, grouped. */
export function twoPlaces(value: string, language: Language) {
  const [integer = "0", fraction = ""] = value.split(".");
  return money(`${integer}.${fraction.padEnd(2, "0")}`, language);
}

const isZero = (value: string) => /^-?0\.00$/u.test(value);

/** A shown change with "+" when it is above zero as shown; zero never has a sign. */
function signed(value: string, language: Language) {
  const plus = !value.startsWith("-") && !isZero(value) ? "+" : "";
  return `${plus}${money(value, language)}`;
}

type Tone = "gain" | "loss" | "zero" | "slightGain" | "slightLoss";
/** The wording a change takes: a change shown as 0.00 that is not zero is "slight". */
function toneOf(value: string, effect: ProfitEffect): Tone {
  if (effect === "zero") return "zero";
  if (isZero(value)) return effect === "gain" ? "slightGain" : "slightLoss";
  return effect;
}

/** A table cell: the shown change and its word ("+120,000.00, up"; "0.00, slightly up"). */
export function changeCell(
  t: TransferPricingText,
  language: Language,
  value: string,
  effect: ProfitEffect,
) {
  return t(`transfer.change.${toneOf(value, effect)}`, { value: signed(value, language) });
}

/** A change inside a sentence ("增加 120,000.00", "按未舍入值略减"), without a sign. */
export function changeWord(
  t: TransferPricingText,
  language: Language,
  value: string,
  effect: ProfitEffect,
) {
  const size = value.startsWith("-") ? value.slice(1) : value;
  return t(`transfer.word.${toneOf(value, effect)}`, { value: money(size, language) });
}

export type Bound = "minimum" | "maximum";
/**
 * A price against a bound, by the exact comparison `versus` (−1, 0, 1): equal says so; shown
 * figures that differ get their symbol; shown figures that tie get the unrounded relation.
 */
export function comparison(
  t: TransferPricingText,
  language: Language,
  {
    price,
    limit,
    bound,
    versus,
  }: { price: string; limit: string; bound: Bound; versus: -1 | 0 | 1 },
) {
  const names = { bound: t(`transfer.${bound}Name`), limit: money(limit, language) };
  if (versus === 0) return t("transfer.compareEqual", names);
  if (price === limit)
    return t(versus > 0 ? "transfer.compareAbove" : "transfer.compareBelow", names);
  const sign = versus > 0 ? ">" : "<";
  return t("transfer.compare", { ...names, price: money(price, language), sign });
}
