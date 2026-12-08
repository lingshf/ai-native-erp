import type { TradeSettlementCommandDto } from "@erp/core/contracts";
import { vi } from "vitest";
import { company, ids, items, preview } from "./settlement-ai.ts";

// AI-23: the settlement page's fake API for settlement-interpret.test.tsx.
export const answer = "演示解读：合成回答";
export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
export const failure = (status: number, code: string, fieldErrors: object[], messageKey: string) =>
  json(
    {
      ...{ code, messageKey, params: {}, fieldErrors },
      ...{ requestId: "00000000-0000-4000-8000-000000000099", retryable: false },
    },
    status,
  );

export type Api = {
  /** The interpret reply; a demo answer by default. */
  interpret?: () => Response;
  /** The preview reply; undefined holds the preview, a function replaces the fake preview. */
  preview?: ((command: TradeSettlementCommandDto) => Response) | "hold";
  /** The confirm reply, or null for the posted receipt. */
  confirm?: () => Response | null;
};
/** Stubs fetch with the fake API; returns the preview and interpret bodies it received. */
export function mockApi(api: Api = {}) {
  const sent = { previews: [] as TradeSettlementCommandDto[], interprets: [] as unknown[] };
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>().mockImplementation(async (path, init) => {
      const url = String(path);
      const body = init?.body ? JSON.parse(String(init.body)) : undefined;
      if (url.startsWith("/api/v1/companies")) return json({ items: [company], nextCursor: null });
      if (url.startsWith("/api/v1/trade/open-items")) return json({ items, nextCursor: null });
      if (url === "/api/v1/ai/status") return json({ provider: "demo", modes: ["interpret"] });
      if (url === "/api/v1/ai/interpret") {
        sent.interprets.push(body);
        return api.interpret?.() ?? json({ status: "answer", text: answer });
      }
      if (url === "/api/v1/trade/settlements/preview") {
        sent.previews.push(body);
        if (api.preview === "hold") return new Promise<Response>(() => {});
        return api.preview?.(body) ?? json(preview(body));
      }
      if (url === "/api/v1/trade/settlements") return api.confirm?.() ?? json(receipt(body), 201);
      throw new Error(`Unexpected request ${url}`);
    }),
  );
  return sent;
}

/** The confirm reply: the preview's amounts posted under the envelope's key. */
function receipt({
  command,
  idempotencyKey,
}: {
  command: TradeSettlementCommandDto;
  idempotencyKey: string;
}) {
  const { journal: _, ...amounts } = preview(command);
  const sourceRef = `TRADE-PAY:${command.paymentId}`;
  return {
    ...amounts,
    company: "DEFAULT",
    paymentId: command.paymentId,
    journalIds: [ids[0]],
    ...{ idempotencyKey, sourceRef, postedAt: "2026-01-25T10:00:00.000Z" },
  };
}
