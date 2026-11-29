import { describe, expect, it } from "vitest";
import type { FastifyReply, FastifyRequest } from "fastify";
import { DomainError, TradeInventoryError } from "@erp/core/application";
import { sendHttpError } from "../../src/http/errors.ts";

// INV-03: inventory rejections carry their INV-A reason and message values in `params`.
function send(error: unknown) {
  const sent: { status?: number; body?: unknown } = {};
  const reply = {
    sent: false,
    hasHeader: () => false,
    header: () => reply,
    code: (status: number) => {
      sent.status = status;
      return reply;
    },
    send: (body: unknown) => {
      sent.body = body;
      return reply;
    },
  };
  sendHttpError(
    error,
    { id: "00000000-0000-4000-8000-000000000001" } as FastifyRequest,
    reply as unknown as FastifyReply,
    () => {},
  );
  return sent;
}

describe("INV-03 inventory error params", () => {
  it("returns reason, earliestDate and the field error for an inventory rejection", () => {
    const error = new TradeInventoryError("INVENTORY_DATE_ORDER", "accountingDate", {
      earliestDate: "2026-02-05",
    });
    expect(send(error)).toEqual({
      status: 400,
      body: expect.objectContaining({
        code: "INVALID_REQUEST",
        params: { reason: "INVENTORY_DATE_ORDER", earliestDate: "2026-02-05" },
        fieldErrors: [
          { path: "accountingDate", messageKey: "api.error.tradeDocument.inventoryDateOrder" },
        ],
      }),
    });
  });

  it("keeps params empty for other domain rejections", () => {
    const error = new DomainError("INVALID_INPUT", {
      scope: "tradeDocument",
      path: "itemId",
      rule: "reference",
    });
    expect(send(error).body).toMatchObject({ params: {} });
  });
});
