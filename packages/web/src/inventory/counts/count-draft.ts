import type { InventoryCountSubmitInput } from "@erp/core/contracts/inventory-counts";

/** One grid row; `book` is the on-hand quantity (micros) shown for reference, null when unknown. */
export type DraftLine = {
  product: string;
  name: string;
  book: number | null;
  counted: string;
  surplusCost: string;
};
export type Draft = { countId: string; countDate: string; note: string; lines: DraftLine[] };

const storageKey = (company: string) => `erp.inventoryCount.v1.${company}`;
const decimal = /^(?:0|[1-9]\d{0,11})(?:\.\d{1,6})?$/u;
export const today = () => new Date().toISOString().slice(0, 10);
export const isDay = (text: string) => /^\d{4}-\d{2}-\d{2}$/u.test(text);

export const newDraft = (countDate = today(), lines: DraftLine[] = []): Draft => ({
  countId: crypto.randomUUID(),
  countDate,
  note: "",
  lines,
});

/** The company's saved draft (§16.12: sessionStorage, per company); anything unreadable is none. */
export function loadDraft(company: string): Draft | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey(company)) ?? "null") as Draft | null;
    return saved && Array.isArray(saved.lines) ? saved : null;
  } catch {
    return null;
  }
}
export const saveDraft = (company: string, draft: Draft) =>
  sessionStorage.setItem(storageKey(company), JSON.stringify(draft));
export const clearDraft = (company: string) => sessionStorage.removeItem(storageKey(company));

/** A decimal with up to `digits` fraction digits as an integer of that unit; null if not one. */
function toFixed(text: string, digits: number): bigint | null {
  if (!decimal.test(text)) return null;
  const [whole = "0", fraction = ""] = text.split(".");
  return BigInt(whole + fraction.padEnd(digits, "0").slice(0, digits));
}

/** A fixed-point integer back to its shortest decimal text. */
export function fromFixed(value: number, digits: number): string {
  const text = String(value).padStart(digits + 1, "0");
  const fraction = text.slice(text.length - digits).replace(/0+$/u, "");
  return text.slice(0, text.length - digits) + (fraction ? `.${fraction}` : "");
}

/** Counted minus book in micros, once the counted quantity is a valid decimal. */
export function difference(line: DraftLine): bigint | null {
  const counted = toFixed(line.counted, 6);
  return counted === null || line.book === null ? null : counted - BigInt(line.book);
}

/** §16.12: a manual surplus cost is only open when counted exceeds the book. */
export const isSurplus = (line: DraftLine) => (difference(line) ?? 0n) > 0n;

/**
 * The first field to fix, as the id of its input, or null when the line can be submitted. A line
 * without its book cannot be classified, so its manual surplus cost could be wrongly dropped.
 */
export function lineIssue(line: DraftLine, index: number): string | null {
  if (!decimal.test(line.counted) || line.book === null) return `count-counted-${index}`;
  if (isSurplus(line) && line.surplusCost !== "" && !decimal.test(line.surplusCost))
    return `count-cost-${index}`;
  return null;
}

export function toSubmit(company: string, draft: Draft): InventoryCountSubmitInput {
  return {
    company,
    countId: draft.countId,
    countDate: draft.countDate,
    note: draft.note,
    lines: draft.lines.map((line) => ({
      product: line.product,
      countedQuantity: line.counted,
      ...(isSurplus(line) && line.surplusCost ? { surplusCost: line.surplusCost } : {}),
    })),
  };
}
