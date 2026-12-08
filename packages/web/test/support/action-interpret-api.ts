import type { TradeActionCommandDto } from "@erp/core/contracts";
import { vi } from "vitest";
import { failure, json } from "./settlement-interpret-api.ts";

// AI-24 (D1079): the adjustments page's fake API for action-interpret.test.tsx. Every preview is
// an AR advance with its own fingerprint (`fingerprintOf(n)` for the n-th preview, from 1).
export { answer, failure, json } from "./settlement-interpret-api.ts";

const company = {
  code: "DEFAULT",
  name: "Fictional",
  currency: "CNY",
  scale: 2,
  year: 2026,
  closeMode: "annual",
  revision: 1,
};
export const fingerprintOf = (n: number) => String(n).padStart(64, "a");
export const internal = () => failure(500, "INTERNAL", [], "api.error.internal");
export const invalid = () => failure(400, "INVALID_REQUEST", [], "api.error.invalidRequest");
export const revision = () =>
  failure(
    409,
    "CONFLICT",
    [{ path: "items.0.revision", messageKey: "api.error.tradeDocument.stale" }],
    "api.error.conflict",
  );
/** The real 409 fingerprint / stale body (infra/test/http/ai-interpret-trade-action.test.ts). */
export const staleBody = () =>
  failure(
    409,
    "CONFLICT",
    [{ path: "fingerprint", messageKey: "api.error.tradeDocument.stale" }],
    "api.error.conflict",
  );

/** The n-th preview of advance `command`: one new AR item of its gross, one journal. */
function preview(command: TradeActionCommandDto, n: number) {
  if (command.kind !== "advance") throw new Error(`Unexpected ${command.kind}`);
  const { gross, actionId: itemId } = command;
  const item = {
    ...{ kind: "advance", itemId, side: command.side, party: command.party, externalNo: "ADV-1" },
    ...{ controlAccount: "2205", dimensions: {}, currency: "CNY", accountingDate: "2026-01-20" },
    ...{ documentDate: "2026-01-20", dueDate: "2026-01-20", discountDate: "2026-01-20" },
    ...{ discountPercent: "0", allowPartialDiscount: false, gross, net: gross, tax: 0 },
    ...{ remainingGross: gross, remainingNet: gross, remainingTax: 0, status: "open" },
    segments: [{ dimensions: {}, gross, remainingGross: gross }],
    revision: 1,
  };
  const line = (account: string, debit: number, credit: number) => ({
    ...{ account, debit, credit, dimensions: {}, dimensionOrigins: {}, role: "business" },
    ...{ suspense: null, historical: null, balancing: null, group: null },
  });
  const journal = {
    ...{ version: 1, company: "DEFAULT", currency: "CNY", scale: 2, draftId: itemId },
    ...{ draftRevision: 0, sourceRef: `TRADE-ADVANCE:${itemId}`, date: command.accountingDate },
    ...{ documentDate: command.documentDate, taxDate: command.taxDate, module: "TRADE" },
    ...{ memo: "Fictional action", operation: "journal", originalId: null },
    journals: [
      {
        ...{ kind: "normal", role: "normal", debit: gross, credit: gross },
        lines: [line("1000", gross, 0), line("2205", 0, gross)],
      },
    ],
  };
  return {
    ...{ fingerprint: fingerprintOf(n), kind: "advance", gross },
    ...{ changes: [{ before: null, after: item }], creditLines: [], links: [], journal },
  };
}

/** A reply, a network error, or a request held in flight. */
type Reply = Response | "network" | "hold";
export type ActionApi = {
  /** The n-th preview's reply (from 1); the fake preview by default. */
  preview?: (n: number) => Reply | undefined;
  /** The n-th confirmation's reply; the posted receipt by default. */
  confirm?: (n: number) => Reply | undefined;
  /** The interpret reply; a demo answer by default. */
  interpret?: () => Response;
};

const settle = (reply: Reply | undefined, fallback: () => Response) => {
  if (reply === "network") throw new TypeError("Fictional network failure");
  if (reply === "hold") return new Promise<Response>(() => {});
  return reply ?? fallback();
};

/** Stubs fetch with the fake API; returns the preview, confirm and interpret bodies it received. */
export function mockActionApi(api: ActionApi = {}) {
  const sent = {
    previews: [] as TradeActionCommandDto[],
    confirms: [] as unknown[],
    interprets: [] as unknown[],
  };
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>().mockImplementation(async (path, init) => {
      const url = String(path);
      const body = init?.body ? JSON.parse(String(init.body)) : undefined;
      if (url.startsWith("/api/v1/companies")) return json({ items: [company], nextCursor: null });
      if (url.startsWith("/api/v1/trade/open-items")) return json({ items: [], nextCursor: null });
      if (url === "/api/v1/ai/status") return json({ provider: "demo", modes: ["interpret"] });
      if (url === "/api/v1/ai/interpret") {
        sent.interprets.push(body);
        return api.interpret?.() ?? json({ status: "answer", text: "演示解读：合成回答" });
      }
      if (url === "/api/v1/trade/actions/preview") {
        const n = sent.previews.push(body);
        return settle(api.preview?.(n), () => json(preview(body, n)));
      }
      if (url === "/api/v1/trade/actions") {
        const n = sent.confirms.push(body);
        return settle(api.confirm?.(n), () => json(receipt(body, n), 201));
      }
      throw new Error(`Unexpected request ${url}`);
    }),
  );
  return sent;
}

/** The posted receipt of the confirm envelope. */
function receipt(envelope: { command: TradeActionCommandDto; idempotencyKey: string }, n: number) {
  const { journal, ...result } = preview(envelope.command, n);
  return {
    ...result,
    ...{ company: "DEFAULT", actionId: envelope.command.actionId },
    ...{ idempotencyKey: envelope.idempotencyKey, sourceRef: journal.sourceRef },
    ...{ journalIds: [envelope.command.actionId], postedAt: "2026-01-25T10:00:00.000Z" },
  };
}
