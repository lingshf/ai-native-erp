import {
  tradeActionCommandSchema,
  type TradeActionCommandDto,
  type TradeActionPreviewDto,
} from "@erp/core/contracts/trade-documents";
import type { OpenItem } from "./fx-interim-fixtures.ts";
import { usdRate } from "./fx-amounts-fixtures.ts";
import { uuid } from "./trade-invoice-fixtures.ts";

// FX-08a: the result a foreign item action previews and posts, shaped as the API answers each
// kind (D737 signs; negative realized = loss) — a cancel or reversal mirrors the item's shares,
// an apply splits shares between source and target, a credit carries only its totals at a rate.

type Find = (id: string) => OpenItem;
/** FX-14: the fixtures pair a negative realized amount with the `loss` the server marks. */
const share = (item: OpenItem, realized: number) => ({
  itemId: item.itemId,
  histAccMinor: 0,
  unrealizedAccMinor: 0,
  realizedAccMinor: realized,
  realizedEffect: realized === 0 ? "none" : realized < 0 ? "loss" : "gain",
});
type Status = TradeActionPreviewDto["changes"][number]["after"]["status"];
const settle = (item: OpenItem, paid: number, status: Status) => {
  const remainingGross = item.remainingGross - paid;
  const segments = item.segments.map((segment) => ({ ...segment, remainingGross }));
  return { ...item, status, segments, remainingGross, remainingNet: remainingGross };
};
const foreign = (item: OpenItem, fx: object) => (item.currency === "EUR" ? {} : { fx });
const creditNet = 1000;

function creditResult(invoice: OpenItem) {
  const amount = { gross: creditNet, net: creditNet, tax: 0 };
  const remaining = { remainingGross: creditNet, remainingNet: creditNet, remainingTax: 0 };
  const segments = [{ dimensions: {}, gross: creditNet, remainingGross: creditNet }];
  const note = { itemId: uuid(91), externalNo: "CN-USD", kind: "credit" as const, segments };
  const totals = { rate: usdRate, netAccMinor: 912, taxAccMinor: 0, grossAccMinor: 912 };
  return {
    gross: creditNet,
    changes: [{ before: null, after: { ...invoice, ...note, ...amount, ...remaining } }],
    creditLines: [{ sourceLineId: "L1", quantity: "1", net: creditNet, tax: 0, deductibleTax: 0 }],
    links: [invoice.itemId, note.itemId],
    ...foreign(invoice, totals),
  };
}

/** FX-08b: a new advance; `template` (any item) lends the fields an advance shares. */
function advanceResult(
  command: Extract<TradeActionCommandDto, { kind: "advance" }>,
  template: OpenItem,
) {
  const { gross, currency, side, party } = command;
  const segments = [{ dimensions: {}, gross, remainingGross: gross }];
  const amounts = { gross, net: gross, tax: 0, remainingGross: gross, remainingNet: gross };
  const after = { ...template, ...amounts, kind: "advance" as const, itemId: command.actionId };
  const advance = { ...after, segments, currency, side, party, externalNo: "ADV-NEW" };
  const fx = { rate: usdRate, grossAccMinor: Math.round(gross * Number(usdRate.rate)) };
  return {
    gross,
    changes: [{ before: null, after: advance }],
    creditLines: [],
    links: [command.actionId],
    ...(currency === "EUR" ? {} : { fx }),
  };
}

function itemResult(command: TradeActionCommandDto, find: Find, realized: number) {
  switch (command.kind) {
    case "apply": {
      const [source, target] = [find(command.sourceId), find(command.targetId)];
      const fx = { settingsRevision: 1, items: [share(source, 0), share(target, realized)] };
      return {
        gross: command.gross,
        changes: [source, target].map((item) => ({
          before: item,
          after: settle(item, command.gross, "open"),
        })),
        creditLines: [],
        links: [source.itemId, target.itemId],
        ...foreign(target, fx),
      };
    }
    case "credit":
      return creditResult(find(command.invoiceId));
    case "cancel":
    case "reverse": {
      const item = find(
        command.kind === "cancel" ? command.itemId : (command.items[0]?.itemId ?? ""),
      );
      const after =
        command.kind === "cancel" ? settle(item, item.remainingGross, "cancelled") : item;
      const before =
        command.kind === "cancel" ? item : settle(item, item.remainingGross, "settled");
      return {
        gross: item.gross,
        changes: [{ before, after: { ...after, revision: item.revision + 1 } }],
        creditLines: [],
        links: [item.itemId],
        ...foreign(item, { items: [share(item, realized)] }),
      };
    }
    case "advance":
      return advanceResult(command, find(command.actionId));
  }
}

const journalLine = (account: string, debit: number, credit: number) => ({
  ...{ account, debit, credit, dimensions: {}, dimensionOrigins: {}, role: "business" },
  ...{ suspense: null, historical: null, balancing: null, group: null },
});

/** The preview the API answers for a command body; `realized` lands on the settled item. */
export function actionPreview(body: string, find: Find, realized: number) {
  const command = tradeActionCommandSchema.parse(JSON.parse(body));
  return {
    fingerprint: "a".repeat(64),
    kind: command.kind,
    ...itemResult(command, find, realized),
    journal: {
      ...{ version: 1, company: "DEFAULT", currency: "EUR", scale: 2, draftId: command.actionId },
      ...{ draftRevision: 0, sourceRef: `TRADE-${command.kind.toUpperCase()}:${command.actionId}` },
      ...{ date: command.accountingDate, documentDate: command.documentDate },
      ...{ taxDate: command.taxDate, module: "TRADE", memo: "Fictional action" },
      ...{ operation: "journal", originalId: null },
      journals: [
        {
          ...{ kind: "normal", role: "normal", debit: 4321, credit: 4321 },
          lines: [journalLine("2100", 4321, 0), journalLine("1000", 0, 4321)],
        },
      ],
    },
  };
}
