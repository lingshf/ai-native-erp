// AI-08 (D866): pure checks for a `match` suggestion. The model proposes only `{itemId, gross}`;
// everything else (revision, discount, dates) comes from the first read, never from the model.

/** One open item the suggestion may settle, as read before the model call. */
export interface SettlementMatchItem {
  readonly itemId: string;
  readonly externalNo: string;
  readonly dueDate: string;
  readonly revision: number;
  readonly remainingGross: number;
}
export type SettlementMatchCode =
  | "unknown_item"
  | "duplicate_item"
  | "exceeds_remaining"
  | "exceeds_amount"
  | "empty";
export interface SettlementMatchIssue {
  readonly path: (string | number)[];
  readonly code: SettlementMatchCode;
}
export interface SettlementMatchReply {
  readonly items: readonly { readonly itemId: string; readonly gross: string }[];
  readonly explanation: string;
}
export type SettlementMatchLine = SettlementMatchItem & { readonly gross: number };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const exactKeys = (value: Record<string, unknown>, keys: readonly string[]) =>
  Object.keys(value).length === keys.length && keys.every((key) => Object.hasOwn(value, key));

/** A non-negative decimal with at most `scale` places, in minor units; undefined otherwise. */
export function settlementMinor(value: string, scale: number): number | undefined {
  const match = /^(\d{1,16})(?:\.(\d{1,4}))?$/u.exec(value);
  if (!match || (match[2]?.length ?? 0) > scale) return undefined;
  const minor = BigInt(`${match[1]}${(match[2] ?? "").padEnd(scale, "0")}`);
  return minor <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(minor) : undefined;
}

/** The model's reply in its narrow shape; anything else is undefined. */
export function parseSettlementMatch(reply: string): SettlementMatchReply | undefined {
  let value: unknown;
  try {
    value = JSON.parse(reply);
  } catch {
    return undefined;
  }
  if (!isRecord(value) || !exactKeys(value, ["items", "explanation"])) return undefined;
  const { items, explanation } = value;
  if (typeof explanation !== "string" || !explanation.trim() || explanation.length > 2000)
    return undefined;
  if (!Array.isArray(items) || items.length > 100) return undefined;
  const shaped = items.every(
    (item) =>
      isRecord(item) &&
      exactKeys(item, ["itemId", "gross"]) &&
      typeof item.itemId === "string" &&
      item.itemId.length <= 100 &&
      typeof item.gross === "string" &&
      item.gross.length <= 24,
  );
  return shaped ? { items: items as SettlementMatchReply["items"], explanation } : undefined;
}

/**
 * Checks the reply against the first read: each item known and once, `0 < gross ≤ remaining`,
 * the total within `amount`, at least one item. Lines keep the reply's order.
 */
export function checkSettlementMatch(
  reply: SettlementMatchReply,
  context: readonly SettlementMatchItem[],
  amount: number,
  scale: number,
): { lines: SettlementMatchLine[]; issues: SettlementMatchIssue[] } {
  if (!reply.items.length) return { lines: [], issues: [{ path: ["items"], code: "empty" }] };
  const known = new Map(context.map((item) => [item.itemId, item]));
  const seen = new Set<string>();
  const lines: SettlementMatchLine[] = [];
  const issues: SettlementMatchIssue[] = [];
  for (const [index, entry] of reply.items.entries()) {
    const item = known.get(entry.itemId);
    if (!item) {
      issues.push({ path: ["items", index, "itemId"], code: "unknown_item" });
      continue;
    }
    if (seen.has(entry.itemId)) {
      issues.push({ path: ["items", index, "itemId"], code: "duplicate_item" });
      continue;
    }
    seen.add(entry.itemId);
    const gross = settlementMinor(entry.gross, scale);
    if (gross === undefined || gross < 1 || gross > item.remainingGross) {
      issues.push({ path: ["items", index, "gross"], code: "exceeds_remaining" });
      continue;
    }
    lines.push({ ...item, gross });
  }
  const total = lines.reduce((sum, line) => sum + line.gross, 0);
  if (!issues.length && total > amount) issues.push({ path: ["items"], code: "exceeds_amount" });
  return { lines, issues };
}
