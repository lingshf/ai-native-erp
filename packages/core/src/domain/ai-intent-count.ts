// AI-11 (D881 ①): the stocktake shape the model writes. Only products and counted quantities; the
// server dates the count on the month's last day (D888) and the user fills any surplus cost (§16.5).
import { code, type Fields, type Json } from "./ai-intent-fields.ts";

export interface AiIntentCountLine {
  readonly product: string;
  readonly countedQuantity: string;
}
export interface AiIntentCount {
  readonly kind: "count";
  readonly lines: readonly AiIntentCountLine[];
  readonly explanation: string;
}

/** D888: a stocktake is dated on the last day of the intent month (月末盘点), e.g. 2026-01-31. */
export function intentCountDate(month: string): string {
  const last = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0));
  return last.toISOString().slice(0, 10);
}

/** 1 to 20 lines, the context's product limit; a count's own limit is 2,000 (INV-17). */
export const intentCountLineLimit = 20;

/**
 * The quantity is only bounded here: its format is the submit check's, so a malformed quantity
 * returns the same path and code a direct submit would (AI-11 AC3).
 */
export function intentCount(value: Json, fields: Fields): AiIntentCount {
  fields.object(value, [], ["kind", "lines"], ["explanation"]);
  const lines = fields.list(value.lines, ["lines"], 1, intentCountLineLimit).map((raw, index) => {
    const path = ["lines", index];
    const line = fields.object(raw, path, ["product", "countedQuantity"]) ?? {};
    return {
      product: fields.text(line.product, [...path, "product"], 60, code) ?? "",
      countedQuantity: fields.text(line.countedQuantity, [...path, "countedQuantity"], 40) ?? "",
    };
  });
  return {
    kind: "count",
    lines,
    explanation:
      (value.explanation != null && fields.text(value.explanation, ["explanation"], 2000)) || "",
  };
}
