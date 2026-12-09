import { interpretInstruction } from "@erp/core/application";
import { expect, it } from "vitest";
import { askInterpret } from "../support/ai-interpret.ts";
import {
  expectHidden,
  februaryContext,
  ledgerAccountBody,
  pinLedger,
  postLedgerEntry,
  postMaterials,
  saveDepartment,
} from "../support/ai-interpret-ledger-account.ts";
import { expectNoWritesTo } from "../support/company-db-snapshot.ts";
import { useCostingAi } from "../support/costing-posting-ai.ts";

// AI-25 `ledgerAccount` (D1088) AC1, AC2, AC4, AC5: the request contract, the page's own snapshot
// and the whitelist, key by key.
const start = useCostingAi();
type Started = Awaited<ReturnType<typeof start>>;

async function sentFor({ target, adapter }: Started, body: object) {
  await askInterpret(target, body);
  return adapter.calls.at(-1)?.context as Record<string, unknown>;
}

it("AC1: 400 without a snapshot number, with an unpaired filter or an unknown key, no AI", async () => {
  const { target, adapter } = await start();
  await postMaterials(target);
  const snapshot = await pinLedger(target);
  const status = async (scope: object, drop?: string) => {
    const body = ledgerAccountBody(snapshot, scope);
    if (drop) delete (body.scope as Record<string, unknown>)[drop];
    return (await target.send("interpret", body)).status;
  };
  expect(await status({}, "watermark")).toBe(400);
  expect(await status({}, "accountRevision")).toBe(400);
  expect(await status({ dimension: "DEPT" })).toBe(400);
  expect(await status({ value: "OPS1" })).toBe(400);
  expect(await status({ memo: "x" })).toBe(400);
  expect(await status({ watermark: -1 })).toBe(400);
  expect(await status({ account: "abc" })).toBe(400);
  expect(adapter.calls).toEqual([]);
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode} AC2, AC4: sends the whitelist at the page's snapshot, never later entries`, async () => {
    const started = await start(mode);
    const { target, adapter } = started;
    await postMaterials(target);
    const snapshot = await pinLedger(target);
    await postLedgerEntry(target, "LATE", "2026-02-25", ["1403", "2211", "999.00"]);
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, ledgerAccountBody(snapshot));
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        expect(result.text).toContain("期初余额 500.00");
    });
    const call = adapter.calls.at(-1);
    expect(call?.instruction).toBe(interpretInstruction(true, "ledgerAccount"));
    expect(call?.context).toStrictEqual(februaryContext);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(call);
    expectHidden(call?.context, ["999", "LATE", "2211"]);
  }, 60_000);

it("AC5: sends at most 3 rows of exactly 4 keys, while total counts every row", async () => {
  const started = await start();
  await postMaterials(started.target);
  for (const day of ["21", "22", "23"])
    await postLedgerEntry(started.target, `D${day}`, `2026-02-${day}`, ["1403", "2211", "1.00"]);
  const sent = await sentFor(started, ledgerAccountBody(await pinLedger(started.target)));
  const excerpt = sent.excerpt as Record<string, unknown>[];
  expect(sent.total).toBe(5);
  expect(excerpt).toHaveLength(3);
  for (const row of excerpt)
    expect(Object.keys(row)).toEqual(["date", "debit", "credit", "balance"]);
});

it("AC5: an empty month sends an empty excerpt and zero rows", async () => {
  const started = await start();
  await postLedgerEntry(started.target, "JAN", "2026-01-10", ["1403", "2211", "500.00"]);
  const sent = await sentFor(started, ledgerAccountBody(await pinLedger(started.target)));
  expect(sent).toMatchObject({ opening: "500.00", closing: "500.00", total: 0, excerpt: [] });
});

it("AC4: a dimension filter says filtered: true and sends neither the dimension nor its value", async () => {
  const started = await start();
  const { target } = started;
  await saveDepartment(target);
  await postMaterials(target);
  await postLedgerEntry(target, "OPS", "2026-02-12", ["1403", "2211", "30.00"], { DEPT: "OPS1" });
  const filter = { dimension: "DEPT", value: "OPS1" };
  const snapshot = await pinLedger(target, "&dimension=DEPT&value=OPS1");
  const sent = await sentFor(started, ledgerAccountBody(snapshot, filter));
  expect(Object.keys(sent)).toEqual(Object.keys(februaryContext));
  expect(sent).toMatchObject({ filtered: true, opening: "0.00", debit: "30.00", total: 1 });
  expectHidden(sent, ["DEPT", "OPS1", "Department", "Ops"]);
  const unassigned = await sentFor(started, ledgerAccountBody(snapshot, { ...filter, value: "~" }));
  expect(unassigned).toMatchObject({ filtered: true, debit: "200.00", credit: "120.00", total: 2 });
});

it("AC2: follows the request's teaching and language", async () => {
  const started = await start();
  await postMaterials(started.target);
  const snapshot = await pinLedger(started.target);
  const choice = { teaching: false, language: "en" };
  const sent = await sentFor(started, ledgerAccountBody(snapshot, {}, choice));
  expect(sent).toStrictEqual({ ...februaryContext, ...choice });
  expect(started.adapter.calls.at(-1)?.instruction).toBe(
    interpretInstruction(false, "ledgerAccount"),
  );
});
