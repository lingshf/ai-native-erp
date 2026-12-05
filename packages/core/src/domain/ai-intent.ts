import type { JournalDraft } from "./journals.ts";
import type { TradeInvoiceCommand } from "./trade-documents.ts";
import type { AiIntentContext, IntentSide } from "./ai-intent-context.ts";
import {
  account,
  bounded,
  code,
  currencyCode,
  dimensionCode,
  dimensionValue,
  Fields,
  isRecord,
  type Json,
} from "./ai-intent-fields.ts";
import {
  type AiIntentOrder,
  type AiIntentQuote,
  intentOrder,
  intentQuote,
  intentTradeLines,
} from "./ai-intent-trade.ts";
import { type AiIntentCount, intentCount } from "./ai-intent-count.ts";
import { type AiIntentSettlement, intentSettlement } from "./ai-intent-settlement.ts";

export { aiIntentIssueLimits } from "./ai-intent-fields.ts";
export * from "./ai-intent-trade.ts";
export * from "./ai-intent-count.ts";
export * from "./ai-intent-settlement.ts";

// AI-02 (D851): the model only writes this narrow shape; everything else is filled in below.
export type AiIntentPath = readonly (string | number)[];
export interface AiIntentIssue {
  readonly path: AiIntentPath;
  readonly code: string;
  /**
   * D887: an inventory rejection's reason and product state, as the direct HTTP error's params;
   * AI-13 (D915): the open total an intent settlement amount exceeded.
   */
  readonly params?:
    | { readonly reason: string; readonly productState?: string }
    | { readonly total: string };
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
  /** D853: optional; absent means the company base currency. */
  readonly currency?: string;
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
  | AiIntentOrder
  | AiIntentQuote
  | AiIntentCount
  | AiIntentSettlement
  | { readonly kind: "unsupported"; readonly reason: string };
export type AiIntentKind = Exclude<AiIntentOutput["kind"], "unsupported">;
export type AiIntentParse =
  | { readonly ok: true; readonly output: AiIntentOutput }
  | {
      readonly ok: false;
      readonly kind: AiIntentKind | null;
      readonly issues: readonly AiIntentIssue[];
    };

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
  fields.object(value, [], ["kind", "side", "party", "lines"], ["currency", "explanation"]);
  const lines = intentTradeLines(value, fields);
  return {
    kind: "invoice",
    side: fields.oneOf(value.side, ["side"], ["AP", "AR"] as const) ?? "AP",
    party: fields.text(value.party, ["party"], 60, code) ?? "",
    ...(value.currency != null && {
      currency: fields.text(value.currency, ["currency"], 3, currencyCode) ?? "",
    }),
    lines,
    explanation:
      (value.explanation != null && fields.text(value.explanation, ["explanation"], 2000)) || "",
  };
}

const parsers: Record<
  AiIntentKind,
  (value: Json, fields: Fields) => Exclude<AiIntentOutput, { kind: "unsupported" }>
> = {
  journal,
  invoice,
  order: intentOrder,
  quote: intentQuote,
  count: intentCount,
  settlement: intentSettlement,
};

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
      ? { ok: false, kind: null, issues: bounded(fields.issues) }
      : { ok: true, output: { kind: "unsupported", reason } };
  }
  const parse = Object.hasOwn(parsers, String(value.kind))
    ? parsers[value.kind as AiIntentKind]
    : undefined;
  if (!parse) {
    fields.fail(["kind"], value.kind == null ? "required" : "invalid");
    return { ok: false, kind: null, issues: fields.issues };
  }
  const output = parse(value, fields);
  return fields.issues.length
    ? { ok: false, kind: output.kind, issues: bounded(fields.issues) }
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
 * The AI-02 completion table. D851: `externalInvoice` is `AI-<documentId>` (like the journal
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
    currency: output.currency ?? context.company.currency,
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
