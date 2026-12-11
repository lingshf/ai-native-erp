import { z } from "zod";
import { fixedUnits } from "./exact-decimal.ts";
import {
  type ProfitEffect,
  type TransferMethodFigures,
  transferPricingFigures,
  type TransferPricingFigures,
} from "./transfer-pricing-figures.ts";

// FAMA-27 (D1017): a transfer between two profit centres priced at market, at full cost plus a
// markup, or at the middle of the negotiable range (MA-14). A subpath export of its own (D814)
// holding the input rules and the pure calculation: the page calculates in the browser and the
// `transferPricing` interpret scope recomputes on the server with this code.
export interface TransferPricingInputs {
  /** Whole units transferred, at least 1. */
  readonly quantity: string;
  /** Whole units the selling division can make without giving up outside sales. */
  readonly idleCapacity: string;
  readonly marketPrice: string;
  readonly variableCost: string;
  /** Used only by the cost-plus price. */
  readonly fixedCostPerUnit: string;
  /** Percent, 0–1,000. */
  readonly markupRate: string;
  readonly buyerOutsidePrice: string;
}
export type TransferPricingField = keyof TransferPricingInputs;
export const transferPricingFields = [
  "quantity",
  "idleCapacity",
  "marketPrice",
  "variableCost",
  "fixedCostPerUnit",
  "markupRate",
  "buyerOutsidePrice",
] as const satisfies readonly TransferPricingField[];

/** A field's kind, its upper limit (as text) and whether 0 is allowed. Nothing is signed. */
interface NumberRule {
  readonly units: boolean;
  readonly limit: string;
  readonly zero: boolean;
}
const LIMIT = "1000000000";
const unitsRule = (zero: boolean): NumberRule => ({ units: true, limit: LIMIT, zero });
const priceRule = (zero: boolean): NumberRule => ({ units: false, limit: LIMIT, zero });
const rules: Readonly<Record<TransferPricingField, NumberRule>> = {
  quantity: unitsRule(false),
  idleCapacity: unitsRule(true),
  marketPrice: priceRule(false),
  variableCost: priceRule(true),
  fixedCostPerUnit: priceRule(true),
  markupRate: { units: false, limit: "1000", zero: true },
  buyerOutsidePrice: priceRule(false),
};
const DECIMAL = /^-?(?:0|[1-9]\d{0,10})(?:\.\d{1,2})?$/u;
const INTEGER = /^-?(?:0|[1-9]\d{0,10})$/u;

/** A field's upper limit as text, for the page's "too large" message. */
export const transferPricingLimit = (field: TransferPricingField) => rules[field].limit;

/** Compared as text, never through Number (D911 ①); the patterns refuse longer integer parts. */
function exceeds(size: string, limit: string): boolean {
  const [integer = "", fraction = ""] = size.split(".");
  if (integer.length !== limit.length) return integer.length > limit.length;
  return integer > limit || (integer === limit && /[1-9]/u.test(fraction));
}

export type TransferPricingFieldCode =
  | "invalid_integer"
  | "invalid_decimal"
  | "too_large"
  | "too_small";
export interface TransferPricingIssue {
  readonly field: TransferPricingField;
  readonly code: TransferPricingFieldCode;
}

/** The problem with one field's text, or undefined when it is well-formed and in range (D900). */
export function transferPricingFieldIssue(
  field: TransferPricingField,
  value: unknown,
): TransferPricingFieldCode | undefined {
  const rule = rules[field];
  const pattern = rule.units ? INTEGER : DECIMAL;
  if (typeof value !== "string" || !pattern.test(value))
    return rule.units ? "invalid_integer" : "invalid_decimal";
  if (value.startsWith("-")) return "too_small";
  if (exceeds(value, rule.limit)) return "too_large";
  return !rule.zero && !/[1-9]/u.test(value) ? "too_small" : undefined;
}

/** Every field's problem, in the order of the form. There is no whole-set rule. */
export function transferPricingIssues(inputs: TransferPricingInputs): TransferPricingIssue[] {
  return transferPricingFields.flatMap((field): TransferPricingIssue[] => {
    const code = transferPricingFieldIssue(field, inputs[field]);
    return code ? [{ field, code }] : [];
  });
}

const text = z.string().max(40);
/** Exactly these seven fields, each by the rule above. A `result` sent along is an unknown key. */
export const transferPricingInputSchema = z
  .strictObject({
    quantity: text,
    idleCapacity: text,
    marketPrice: text,
    variableCost: text,
    fixedCostPerUnit: text,
    markupRate: text,
    buyerOutsidePrice: text,
  })
  .superRefine((inputs, context) => {
    for (const { field, code } of transferPricingIssues(inputs))
      context.addIssue({ code: "custom", path: [field], message: code });
  });

export type TransferPricingResult =
  | TransferPricingFigures
  | { readonly status: "invalid"; readonly issues: readonly TransferPricingIssue[] };

/** MA-14's range and the three prices, or the field problems. */
export function calculateTransferPricing(inputs: TransferPricingInputs): TransferPricingResult {
  const issues = transferPricingIssues(inputs);
  return issues.length ? { status: "invalid", issues } : transferPricingFigures(inputs);
}

/** How a profit change is worded: one shown as 0.00 that is not zero is "slight" (D1017). */
export type ProfitTone = "gain" | "loss" | "zero" | "slightGain" | "slightLoss";
export interface TransferSideTones {
  readonly seller: ProfitTone;
  readonly buyer: ProfitTone;
}
/**
 * AUDIT-02 (D1144): the one place MA-14 decides how each profit change is worded; the page and ✦
 * both read these tones and never look at a change's shown sign or zero themselves.
 * - `slightGain` / `slightLoss` → page `transfer.change.slight*` and `transfer.word.slight*`;
 *   ✦ demo "slightly up / down before rounding".
 */
export interface TransferPricingClaims {
  /** The company's change from the transfer. */
  readonly company: ProfitTone;
  readonly market: TransferSideTones;
  readonly costPlus: TransferSideTones;
  /** Null when there is no negotiated price. */
  readonly negotiated: TransferSideTones | null;
}

/** Every shown change is rounded to whole cents, so its zero test is exact. */
function toneOf(change: string, effect: ProfitEffect): ProfitTone {
  if (effect === "zero") return "zero";
  if (fixedUnits(change) === 0n) return effect === "gain" ? "slightGain" : "slightLoss";
  return effect;
}

const sideTones = (method: TransferMethodFigures): TransferSideTones => ({
  seller: toneOf(method.sellerGain, method.sellerEffect),
  buyer: toneOf(method.buyerGain, method.buyerEffect),
});

export function transferPricingClaims(result: TransferPricingFigures): TransferPricingClaims {
  return {
    company: toneOf(result.range.companyGain, result.range.companyEffect),
    market: sideTones(result.market),
    costPlus: sideTones(result.costPlus),
    negotiated: result.negotiated && sideTones(result.negotiated),
  };
}

export {
  compareRatio,
  exactTransferPricing,
  transferPricingFigures,
  transferPricingMethods,
} from "./transfer-pricing-figures.ts";
export type {
  ExactTransferMethod,
  ExactTransferPricing,
  ExactTransferRange,
  ProfitEffect,
  Ratio,
  TransferMethodFigures,
  TransferPricingFigures,
  TransferPricingMethod,
  TransferRangeFigures,
} from "./transfer-pricing-figures.ts";
