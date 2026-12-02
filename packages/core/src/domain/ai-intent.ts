import type { JournalDraft } from "./journals.ts";
import type { TradeInvoiceCommand } from "./trade-documents.ts";
import type { AiIntentContext, IntentSide } from "./ai-intent-context.ts";

// AI-02 (D850): the model only writes this narrow shape; everything else is filled in below.
export type AiIntentPath = readonly (string | number)[];
export interface AiIntentIssue {
  readonly path: AiIntentPath;
  readonly code: string;
}
export interface AiIntentJournal {
  readonly kind: "journal";
  readonly memo: string;
  readonly lines: readonly {
    readonly account: string;
    readonly side: "debit" | "credit";
    readonly amount: string;
    readonly dimensions: Readonly<Record<string, string>>;
  }[];
  readonly explanation: string;
}
export interface AiIntentInvoice {
  readonly kind: "invoice";
  readonly side: IntentSide;
  readonly party: string;
  readonly lines: readonly {
    readonly product: string;
    readonly quantity: string;
    readonly unitPrice: string;
  }[];
  readonly explanation: string;
}
export type AiIntentOutput =
  | AiIntentJournal
  | AiIntentInvoice
  | { readonly kind: "unsupported"; readonly reason: string };
export type AiIntentParse =
  | { readonly ok: true; readonly output: AiIntentOutput }
  | {
      readonly ok: false;
      readonly kind: "journal" | "invoice" | null;
      readonly issues: readonly AiIntentIssue[];
    };

type Json = Record<string, unknown>;
const isRecord = (value: unknown): value is Json =>
  value !== null && typeof value === "object" && !Array.isArray(value);
const code = /^[A-Z0-9][A-Z0-9_.:-]{0,59}$/u;
const account = /^[1-9]\d{3}$/u;
const positive = /^(?:0|[1-9]\d{0,11})(?:\.\d{1,6})?$/u;
const dimensionCode = /^[A-Z][A-Z0-9_]{0,31}$/u;
const dimensionValue = /^[A-Z0-9][A-Z0-9_-]{0,39}$/u;

/** Collects one issue per field: `required` (absent or null), `unexpected` (extra key), `invalid`. */
class Fields {
  readonly issues: AiIntentIssue[] = [];
  object(value: unknown, path: AiIntentPath, required: string[], optional: string[] = []) {
    if (!isRecord(value)) return this.fail(path, "invalid");
    for (const key of Object.keys(value))
      if (!required.includes(key) && !optional.includes(key))
        this.fail([...path, key], "unexpected");
    for (const key of required) if (value[key] == null) this.fail([...path, key], "required");
    return value;
  }
  text(value: unknown, path: AiIntentPath, max: number, pattern?: RegExp) {
    if (value == null) return undefined;
    const text = typeof value === "number" && Number.isFinite(value) ? String(value) : value;
    if (
      typeof text === "string" &&
      text.trim() &&
      text.length <= max &&
      (!pattern || pattern.test(text))
    )
      return text;
    return this.fail(path, "invalid");
  }
  amount(value: unknown, path: AiIntentPath) {
    const text = this.text(value, path, 19, positive);
    return text !== undefined && /[1-9]/u.test(text) ? text : text && this.fail(path, "invalid");
  }
  list(value: unknown, path: AiIntentPath, min: number, max: number): unknown[] {
    if (value == null) return [];
    if (Array.isArray(value) && value.length >= min && value.length <= max) return value;
    this.fail(path, "invalid");
    return [];
  }
  oneOf<T extends string>(value: unknown, path: AiIntentPath, allowed: readonly T[]) {
    if (value == null) return undefined;
    return allowed.includes(value as T) ? (value as T) : this.fail(path, "invalid");
  }
  fail(path: AiIntentPath, issue: string): undefined {
    this.issues.push({ path, code: issue });
    return undefined;
  }
}

function journal(value: Json, fields: Fields): AiIntentJournal {
  fields.object(value, [], ["kind", "memo", "lines"], ["explanation"]);
  const lines = fields.list(value.lines, ["lines"], 2, 100).map((raw, index) => {
    const path = ["lines", index];
    const line = fields.object(raw, path, ["account", "side", "amount"], ["dimensions"]) ?? {};
    const dimensions: Record<string, string> = {};
    if (line.dimensions != null) {
      if (!isRecord(line.dimensions) || Object.keys(line.dimensions).length > 32)
        fields.fail([...path, "dimensions"], "invalid");
      else
        for (const [key, item] of Object.entries(line.dimensions))
          if (dimensionCode.test(key) && typeof item === "string" && dimensionValue.test(item))
            dimensions[key] = item;
          else fields.fail([...path, "dimensions", key], "invalid");
    }
    return {
      account: fields.text(line.account, [...path, "account"], 4, account) ?? "",
      side: fields.oneOf(line.side, [...path, "side"], ["debit", "credit"] as const) ?? "debit",
      amount: fields.amount(line.amount, [...path, "amount"]) ?? "",
      dimensions,
    };
  });
  return {
    kind: "journal",
    memo: fields.text(value.memo, ["memo"], 200) ?? "",
    lines,
    explanation:
      (value.explanation != null && fields.text(value.explanation, ["explanation"], 2000)) || "",
  };
}

function invoice(value: Json, fields: Fields): AiIntentInvoice {
  fields.object(value, [], ["kind", "side", "party", "lines"], ["explanation"]);
  const lines = fields.list(value.lines, ["lines"], 1, 20).map((raw, index) => {
    const path = ["lines", index];
    const line = fields.object(raw, path, ["product", "quantity", "unitPrice"]) ?? {};
    return {
      product: fields.text(line.product, [...path, "product"], 60, code) ?? "",
      quantity: fields.amount(line.quantity, [...path, "quantity"]) ?? "",
      unitPrice: fields.text(line.unitPrice, [...path, "unitPrice"], 19, positive) ?? "",
    };
  });
  return {
    kind: "invoice",
    side: fields.oneOf(value.side, ["side"], ["AP", "AR"] as const) ?? "AP",
    party: fields.text(value.party, ["party"], 60, code) ?? "",
    lines,
    explanation:
      (value.explanation != null && fields.text(value.explanation, ["explanation"], 2000)) || "",
  };
}

export function parseAiIntent(text: string): AiIntentParse {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return { ok: false, kind: null, issues: [{ path: [], code: "invalid" }] };
  }
  const fields = new Fields();
  if (!isRecord(value)) return { ok: false, kind: null, issues: [{ path: [], code: "invalid" }] };
  if (value.kind === "unsupported") {
    fields.object(value, [], ["kind", "reason"]);
    const reason = fields.text(value.reason, ["reason"], 2000);
    return fields.issues.length || reason === undefined
      ? { ok: false, kind: null, issues: fields.issues }
      : { ok: true, output: { kind: "unsupported", reason } };
  }
  if (value.kind !== "journal" && value.kind !== "invoice") {
    fields.fail(["kind"], value.kind == null ? "required" : "invalid");
    return { ok: false, kind: null, issues: fields.issues };
  }
  const output = value.kind === "journal" ? journal(value, fields) : invoice(value, fields);
  return fields.issues.length
    ? { ok: false, kind: output.kind, issues: fields.issues }
    : { ok: true, output };
}

/** D849 ②: the candidate is dated on the first day of the requested (open) month. */
export const intentDate = (month: string) => `${month}-01`;

export function intentJournalDraft(
  output: AiIntentJournal,
  id: string,
  month: string,
): JournalDraft {
  return {
    id,
    revision: 0,
    sourceRef: `AI-${id}`,
    date: intentDate(month),
    memo: output.memo,
    kind: "normal",
    operation: "journal",
    originalId: null,
    headerDimensions: {},
    lines: output.lines.map((line) => ({
      account: line.account,
      debit: line.side === "debit" ? line.amount : "0",
      credit: line.side === "credit" ? line.amount : "0",
      dimensions: { ...line.dimensions },
      suspense: null,
    })),
  };
}

/**
 * The AI-02 completion table. D850: `externalInvoice` is `AI-<documentId>` (like the journal
 * `sourceRef`) because the invoice rules reject an empty external invoice number.
 */
export function intentInvoiceCommand(
  output: AiIntentInvoice,
  documentId: string,
  context: Pick<AiIntentContext, "company" | "period" | "products">,
): TradeInvoiceCommand {
  const date = context.period.date;
  const taxCode = (product: string) =>
    context.products.find((item) => item.code === product)?.taxCode ?? null;
  return {
    company: context.company.code,
    documentId,
    side: output.side,
    party: output.party,
    externalInvoice: `AI-${documentId}`,
    currency: context.company.currency,
    accountingDate: date,
    documentDate: date,
    taxDate: date,
    orderId: null,
    priceIncludesTax: false,
    rounding: "document",
    headerDimensions: {},
    matchingException: null,
    lines: output.lines.map((line, index) => ({
      lineId: String(index + 1),
      product: line.product,
      taxCode: taxCode(line.product),
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      discountPercent: "0",
      taxableCharge: "0",
      orderLineId: null,
      dimensions: {},
    })),
  };
}
