// FX-14: the trade service calls the example builders make, sent over the production worker executor
// and HTTP API instead, so the same E1–E12 commands cross the routes. Every reply must carry the
// route's success status and parse by its contract.
import {
  openItemPageSchema,
  tradeActionPreviewSchema,
  tradeActionReceiptSchema,
  tradeInvoicePreviewSchema,
  tradeInvoiceReceiptSchema,
  tradeSettlementPreviewSchema,
  tradeSettlementReceiptSchema,
} from "@erp/core/contracts";
import { expect } from "vitest";
import type { z } from "zod";
import { type Call, overApi } from "./fx-worker-api.ts";
import type { InventoryTestLedger } from "./inventory-ledger.ts";
import type { TradeLedger } from "./trade-ledger.ts";

type Service = TradeLedger["service"];

/** The service methods the builders use, each one HTTP request checked by status and contract. */
function httpService(call: Call) {
  const sent =
    <S extends z.ZodType>(method: "GET" | "POST", url: string, status: number, schema: S) =>
    async (body?: unknown): Promise<z.output<S>> => {
      const reply = await call(method, url, body);
      expect(reply.status, `${url} ${JSON.stringify(reply.body)}`).toBe(status);
      return schema.parse(reply.body);
    };
  const route = "/api/v1/trade";
  return {
    preview: sent("POST", `${route}/invoices/preview`, 200, tradeInvoicePreviewSchema),
    confirm: sent("POST", `${route}/invoices`, 201, tradeInvoiceReceiptSchema),
    previewSettlement: sent(
      "POST",
      `${route}/settlements/preview`,
      200,
      tradeSettlementPreviewSchema,
    ),
    confirmSettlement: sent("POST", `${route}/settlements`, 201, tradeSettlementReceiptSchema),
    previewAction: sent("POST", `${route}/actions/preview`, 200, tradeActionPreviewSchema),
    confirmAction: sent("POST", `${route}/actions`, 201, tradeActionReceiptSchema),
    openItems: (company: string, { limit }: { limit: number }) =>
      sent(
        "GET",
        `${route}/open-items?company=${company}&limit=${limit}`,
        200,
        openItemPageSchema,
      )(),
  };
}

/**
 * Runs `scenario` with `env.ledger.service` answering through HTTP; any other service call fails.
 * Settings and rates must be saved before, since the test's own store is closed meanwhile; the
 * direct service stays on that closed store afterwards, so only file reads may follow.
 */
export async function overHttpService(env: InventoryTestLedger, scenario: () => Promise<void>) {
  const direct = env.ledger.service;
  await overApi(env, async (call) => {
    env.ledger.service = httpService(call) as unknown as Service;
    try {
      await scenario();
    } finally {
      env.ledger.service = direct;
    }
  });
}
