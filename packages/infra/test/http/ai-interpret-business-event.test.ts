import { randomUUID } from "node:crypto";
import { interpretInstruction } from "@erp/core/application";
import { expect, it } from "vitest";
import type { AiCall } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import {
  businessEventHarness,
  cashEvent,
  eventBase,
  eventBody,
  secrets,
  sentContext,
} from "../support/ai-interpret-business-event.ts";
import { expectNoWritesTo } from "../support/company-db-snapshot.ts";

// AI-26 (D1092) AC 1 and 4: the stored preview of one event, exactly the §3 whitelist and never its
// source ref, memo, service / party / rule codes or any id; malformed 400, unknown 404, no AI.
const start = businessEventHarness();

const cash = { code: "1000", name: "现金 / Cash", category: "ASSET", normalSide: "DEBIT" };
const consulting = { code: "4100", name: "咨询收入", category: "REVENUE", normalSide: "CREDIT" };
const general = { objectScope: "all", partyScope: "all", count: 1 };
const exact = { objectScope: "exact", partyScope: "exact", count: 1 };

/** Hand-written from the §3 whitelist: 1,000.00 received for the service from the party. */
const receiptCall: AiCall = {
  mode: "interpret",
  prompt: "",
  instruction: interpretInstruction(false, "businessEvent"),
  context: {
    scope: "businessEvent",
    teaching: false,
    language: "zh",
    operation: "cash_service",
    status: "posted",
    date: "2026-01-15",
    direction: "receive",
    currency: "CNY",
    amount: "1000.00",
    matches: [
      {
        meaning: "cash",
        ruleRevision: 1,
        account: cash,
        candidates: [general],
        chosen: { objectScope: "all", partyScope: "all" },
      },
      {
        meaning: "offset",
        ruleRevision: 1,
        account: consulting,
        candidates: [general, exact],
        chosen: { objectScope: "exact", partyScope: "exact" },
      },
    ],
    journals: [
      {
        role: "normal",
        accounts: [
          { ...cash, debit: "1000.00", credit: "0.00" },
          { ...consulting, debit: "0.00", credit: "1000.00" },
        ],
        omittedAccounts: 0,
        debit: "1000.00",
        credit: "1000.00",
      },
    ],
    postedJournalCount: 1,
    hasGl: true,
  },
};

/** Fails on any secret code, source ref, memo or id of `ids` in the serialized context. */
function expectNothingSecret(context: unknown, ids: readonly string[]) {
  const sent = JSON.stringify(context);
  for (const secret of [...Object.values(secrets).flat(), ...ids])
    expect(sent).not.toContain(secret);
}

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: a posted receipt sends exactly the whitelist and writes nothing`, async () => {
    const { target, adapter, accept } = await start(mode);
    const { event } = await accept(cashEvent());
    await expectNoWritesTo(target.filename, async () => {
      expect(await askInterpret(target, eventBody(event.id))).toMatchObject({ status: "answer" });
    });
    expect(adapter.calls).toEqual([receiptCall]);
    if (mode === "copilot") expect(adapter.sent()).toEqual(receiptCall);
    expectNothingSecret(adapter.calls, [event.id, event.sourceRef]);
  }, 60_000);

const keys = (...only: string[]) =>
  [
    "scope",
    "teaching",
    "language",
    "operation",
    "status",
    "date",
    "matches",
    "journals",
    "postedJournalCount",
    "hasGl",
    ...only,
  ].sort();

it("sends only the operation's own keys for a cancel, statistics, clearing and queued journal", async () => {
  const { target, adapter, accept, enqueue, clearing } = await start();
  const sale = await accept(cashEvent());
  const cancel = await accept({
    ...eventBase(),
    operation: "cash_service.cancel",
    originalId: sale.event.id,
  });
  const hours = await accept({
    ...eventBase(),
    operation: "statistics",
    code: "HOURS_SECRET",
    quantity: "1.25",
    unit: "hours",
    dimensions: {},
  });
  const cases = [
    [cancel, keys(), { operation: "cash_service.cancel", status: "posted", hasGl: true }],
    [hours, keys("statistics"), { statistics: { quantity: "1.250000" }, journals: [] }],
    [await clearing(), keys("clearingLineCount"), { clearingLineCount: 2, journals: [] }],
    [await enqueue(), keys(), { operation: "journal", status: "pending", hasGl: false }],
  ] as const;
  for (const [result, expected, facts] of cases) {
    await askInterpret(target, eventBody(result.event.id));
    const context = sentContext(adapter);
    expect(Object.keys(context).sort()).toEqual(expected);
    expect(context).toMatchObject(facts);
    expect(JSON.stringify(context)).not.toMatch(/HOURS_SECRET|"hours"|1250000/);
    expectNothingSecret(context, [sale.event.id, result.event.id, result.event.sourceRef]);
  }
  expect(sentContext(adapter).journals.map(({ role }) => role)).toEqual(["normal"]);
});

it("answers 400 for a malformed event id and 404 for an unknown or other-company one, without AI", async () => {
  const { target, adapter, accept } = await start();
  await target.master.createCompany({
    code: "B",
    name: "B",
    currency: "CNY",
    scale: 2,
    year: 2026,
    closeMode: "annual",
  });
  const { event } = await accept(cashEvent());
  for (const eventId of ["not-an-id", `${randomUUID()}x`])
    expect((await target.send("interpret", eventBody(eventId))).status).toBe(400);
  for (const body of [eventBody(randomUUID()), { ...eventBody(event.id), company: "B" }])
    expect((await target.send("interpret", body)).status).toBe(404);
  expect(adapter.calls).toEqual([]);
});
