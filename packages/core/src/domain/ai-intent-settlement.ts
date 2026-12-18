// AI-13 (D906): a payment or receipt prompt becomes a settlement candidate. The model names only
// the side, party, optional currency, amount and up to 10 document numbers; the server allocates
// the open items deterministically and rejects (never truncates) what it cannot place.
import type { AiIntentIssue } from "./ai-intent.ts";
import type { IntentSide } from "./ai-intent-context.ts";
import { code, currencyCode, type Fields, type Json } from "./ai-intent-fields.ts";
import { formatMinor, type OpenItem } from "./trade-documents.ts";

export interface AiIntentSettlement {
  readonly kind: "settlement";
  readonly side: IntentSide;
  readonly party: string;
  /** Absent means the company base currency. */
  readonly currency?: string;
  /** A positive decimal string, checked against the currency scale before any read. */
  readonly amount: string;
  /** Document numbers (`externalNo`) in the model's order; settled in this order. */
  readonly refs: readonly string[];
  readonly explanation: string;
}

/** The open items the allocation may use; one more is read only to learn whether others exist. */
export const intentSettlementItemLimit = 50;
const maxRefs = 10;

export function intentSettlement(value: Json, fields: Fields): AiIntentSettlement {
  fields.object(
    value,
    [],
    ["kind", "side", "party", "amount"],
    ["currency", "refs", "explanation"],
  );
  const refs = fields
    .list(value.refs, ["refs"], 0, maxRefs)
    .map((ref, index) => fields.text(ref, ["refs", index], 60) ?? "");
  return {
    kind: "settlement",
    side: fields.oneOf(value.side, ["side"], ["AP", "AR"] as const) ?? "AP",
    party: fields.text(value.party, ["party"], 60, code) ?? "",
    ...(value.currency != null && {
      currency: fields.text(value.currency, ["currency"], 3, currencyCode) ?? "",
    }),
    amount: fields.amount(value.amount, ["amount"]) ?? "",
    refs,
    explanation:
      (value.explanation != null && fields.text(value.explanation, ["explanation"], 2000)) || "",
  };
}

/** The repeated document number, at its second occurrence; numbers are never silently merged. */
export function intentDuplicateRef(refs: readonly string[]): AiIntentIssue | undefined {
  const index = refs.findIndex((ref, at) => refs.indexOf(ref) !== at);
  return index < 0 ? undefined : { path: ["refs", index], code: "duplicate_ref" };
}

/**
 * The amount in minor units, read from its text without rounding; undefined when it has more
 * decimals than the currency allows. The parser already bounded it to 12 integer digits.
 */
export function intentAmountMinor(amount: string, scale: number): bigint | undefined {
  const [whole = "", fraction = ""] = amount.split(".");
  if (fraction.length > scale) return undefined;
  return BigInt(`${whole}${fraction.padEnd(scale, "0")}`);
}

export interface IntentSettlementLine {
  readonly item: OpenItem;
  /** Minor units settled on this item; below `item.remainingGross` only on the last line. */
  readonly gross: number;
}
export type IntentSettlementAllocation =
  | { readonly ok: true; readonly lines: readonly IntentSettlementLine[] }
  | { readonly ok: false; readonly issues: readonly AiIntentIssue[] };

const sumOpen = (items: readonly OpenItem[]) =>
  items.reduce((sum, item) => sum + BigInt(item.remainingGross), 0n);
const exceeds = (code: string, total: bigint, scale: number): AiIntentIssue => ({
  path: ["amount"],
  code,
  params: { total: formatMinor(Number(total), scale) },
});

/** Each ref must name exactly one of the first 50 open items; the reasons follow D906. */
function pickRefs(refs: readonly string[], items: readonly OpenItem[], more: boolean) {
  const picked: OpenItem[] = [];
  const issues: AiIntentIssue[] = [];
  refs.forEach((ref, index) => {
    const matches = items.filter((item) => item.externalNo === ref);
    const [match] = matches;
    if (matches.length === 1 && match) picked.push(match);
    else {
      const missing = more ? "ref_beyond_limit" : "ref_not_open";
      issues.push({ path: ["refs", index], code: matches.length ? "ref_ambiguous" : missing });
    }
  });
  return { picked, issues };
}

/** Settles in order: every item in full, the last one possibly in part; never fills from others. */
function settleInOrder(items: readonly OpenItem[], amount: bigint): IntentSettlementLine[] {
  const lines: IntentSettlementLine[] = [];
  let left = amount;
  for (const item of items) {
    if (left === 0n) break;
    const open = BigInt(item.remainingGross);
    const gross = left < open ? left : open;
    lines.push({ item, gross: Number(gross) });
    left -= gross;
  }
  return lines;
}

/**
 * `read` is the open-item page in due-date order with up to one item past the limit. With refs the
 * amount must fit the named items; without, the first 50, and needing the 51st is "scope too large".
 */
export function allocateIntentSettlement(
  output: Pick<AiIntentSettlement, "refs">,
  amount: bigint,
  read: readonly OpenItem[],
  scale: number,
): IntentSettlementAllocation {
  if (!read.length) return { ok: false, issues: [{ path: ["party"], code: "no_open_items" }] };
  const items = read.slice(0, intentSettlementItemLimit);
  const more = read.length > intentSettlementItemLimit;
  if (output.refs.length) {
    const { picked, issues } = pickRefs(output.refs, items, more);
    if (issues.length) return { ok: false, issues };
    const total = sumOpen(picked);
    if (amount > total)
      return { ok: false, issues: [exceeds("exceeds_selected_open", total, scale)] };
    return { ok: true, lines: settleInOrder(picked, amount) };
  }
  const total = sumOpen(items);
  if (amount > total && more)
    return { ok: false, issues: [{ path: ["amount"], code: "settlement_scope_too_large" }] };
  if (amount > total) return { ok: false, issues: [exceeds("exceeds_open", total, scale)] };
  return { ok: true, lines: settleInOrder(items, amount) };
}
