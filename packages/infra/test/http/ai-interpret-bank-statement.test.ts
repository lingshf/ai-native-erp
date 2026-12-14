// FG26-C (§10): the `bankStatement` ✦ scope over a seeded statement — the whitelist key by key,
// nothing that names the account, statement, lines or vouchers, and the statuses that never reach
// the model: a loose scope (400), an unknown or voided statement (404) and a figure past ±MAX (422).
import {
  BankAmountRangeError,
  type BankStatementSummary,
  interpretInstruction,
} from "@erp/core/application";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { restoreWorkerError, safeWorkerError } from "../../src/workers/protocol.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { idCounter, seedBankStatements } from "../support/bank-statement-seed.ts";

const UNKNOWN_STATEMENT = "00000000-0000-4000-8000-00000000ffff";
const body = (statementId: string, scope: object = {}) => ({
  company: "DEFAULT",
  month: "2026-03",
  scope: { kind: "bankStatement", statementId, ...scope },
  teaching: true,
  language: "en",
});

describe("bankStatement interpret scope", () => {
  let fixture: Awaited<ReturnType<typeof aiHttpFixture>>;
  let adapter: ReturnType<typeof recordingPort>;
  let march: string;
  beforeAll(async () => {
    adapter = recordingPort(new DemoAiAdapter());
    fixture = await aiHttpFixture(adapter.port, "demo");
    const seeded = await seedBankStatements(fixture.store, {
      today: "2026-04-30",
      nextId: idCounter(),
    });
    [march = ""] = seeded.statementIds;
  }, 60_000);
  afterAll(() => fixture.close());

  it("sends only the status, counts and figures, amounts in the company's scale", async () => {
    const result = await askInterpret(fixture, body(march));
    expect(result.status).toBe("answer");
    const call = adapter.calls.at(-1)!;
    const context = call.context as Record<string, unknown>;
    expect(Object.keys(context).sort()).toEqual(
      ["counts", "figures", "hasInvalidated", "language", "scope", "status", "teaching"].sort(),
    );
    expect(context).toMatchObject({
      status: "open",
      hasInvalidated: false,
      counts: { lines: 3, unmatched: 3, invalidated: 0 },
      figures: { opening: "0.00", closing: "1150.00", deposits: "1500.00", withdrawals: "350.00" },
    });
    const sent = JSON.stringify(context);
    for (const secret of [march, "Main current", '"1000"', "2026-03", "INV-", "PAY-", "BR-03"])
      expect(sent).not.toContain(secret);
    for (const secret of ["Customer", "Supplier", "Bank fee"]) expect(sent).not.toContain(secret);
    expect(call.instruction).toContain(interpretInstruction(true, "bankStatement"));
    // Nothing is booked yet, so the whole closing balance is the difference.
    expect(call.instruction).toContain("The difference is 1150.00, not zero");
  });

  it("rejects a loose scope with 400 and an unknown statement with 404, calling no model", async () => {
    const calls = adapter.calls.length;
    const notV4 = `${march.slice(0, 14)}1${march.slice(15)}`;
    const loose = [body("not-a-uuid"), body(march, { extra: 1 }), body(notV4)];
    for (const request of loose) {
      const response = await fixture.send("interpret", request);
      expect(response.status, JSON.stringify(request.scope)).toBe(400);
    }
    expect((await fixture.send("interpret", body(UNKNOWN_STATEMENT))).status).toBe(404);
    expect(adapter.calls.length).toBe(calls);
  });
});

it("keeps amount_range across the worker boundary", () => {
  const crossed = restoreWorkerError(safeWorkerError(new BankAmountRangeError()));
  expect(crossed).toBeInstanceOf(BankAmountRangeError);
});

/** Interprets UNKNOWN_STATEMENT through a fixture whose statement reader is `summaryOn`. */
async function interpretThrough(summaryOn: () => Promise<BankStatementSummary>) {
  const adapter = recordingPort(new DemoAiAdapter());
  const fixture = await aiHttpFixture(adapter.port, "demo", undefined, undefined, {
    bankStatement: { bankStatementSummaryOn: summaryOn },
  });
  try {
    const response = await fixture.send("interpret", body(UNKNOWN_STATEMENT));
    return { status: response.status, json: await response.json(), calls: adapter.calls.length };
  } finally {
    await fixture.close();
  }
}

it("answers 422 amount_range for a figure past ±MAX, calling no model", async () => {
  const result = await interpretThrough(() => Promise.reject(new BankAmountRangeError()));
  expect(result).toMatchObject({
    status: 422,
    json: {
      code: "UNPROCESSABLE",
      messageKey: "api.error.unprocessable",
      params: { reason: "amount_range" },
    },
    calls: 0,
  });
}, 60_000);

it("answers 404 for a voided statement, calling no model", async () => {
  const matchedBy = { reference: 0, amountDate: 0, manual: 0, adjustment: 0, correction: 0 };
  const counts = { lines: 1, matchedBy, unmatched: 1, ambiguous: 0, contended: 0, invalidated: 0 };
  const figures = {
    opening: 0n,
    closing: 0n,
    deposits: 0n,
    withdrawals: 0n,
    bEnd: 0n,
    tOut: 0n,
    tAhead: 0n,
    difference: 0n,
  };
  const result = await interpretThrough(() =>
    Promise.resolve({ status: "voided", counts, figures }),
  );
  expect(result).toMatchObject({ status: 404, calls: 0 });
}, 60_000);
