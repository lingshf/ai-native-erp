import { interpretInstruction } from "@erp/core/application";
import type { AccountInput } from "@erp/core/domain";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";

// AI-27 `chartAccount` (D1104) AC1–AC3: the request contract, the single read and the whitelist,
// key by key, over company AI (annual) and DEFAULT (monthly-teaching).
type Fixture = Awaited<ReturnType<typeof aiHttpFixture>>;
let fixture: Fixture | undefined;
afterEach(async () => {
  await fixture?.close();
  fixture = undefined;
});
async function start() {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  return { target: fixture, adapter };
}

const body = (code: string, revision = 1, company = "AI") => ({
  company,
  month: "2026-01",
  scope: { kind: "chartAccount", code, revision },
  teaching: true,
  language: "zh",
});
const asset = (
  code: string,
  name: string,
  overrides: Partial<AccountInput> = {},
): AccountInput => ({
  code,
  name,
  category: "ASSET",
  reportGroup: "otherAssets",
  normalSide: "DEBIT",
  purpose: "general",
  controlModule: null,
  contraOf: null,
  manualAllowed: true,
  active: true,
  ...overrides,
});
const contra = (code: string, parent: string) =>
  asset(code, `Contra ${code}`, { normalSide: "CREDIT", contraOf: parent });
/** The context keys every case shares, from the saved input. */
const sent = (input: AccountInput) => ({
  scope: "chartAccount",
  teaching: true,
  language: "zh",
  code: input.code,
  name: input.name,
  category: input.category,
  reportGroup: input.reportGroup,
  normalSide: input.normalSide,
  purpose: input.purpose,
  controlModule: input.controlModule,
  manualAllowed: input.manualAllowed,
  active: input.active,
  builtin: false,
  defaultSide: "DEBIT",
  cashFlowClassOverride: input.cashFlowClass ?? null,
  editableHere: true,
  contraOf: null,
  contraChildren: [],
  omittedChildren: 0,
});

const general = asset("1300", "General asset", { cashFlowClass: "investing" });
const receivables = asset("1400", "Receivables", {
  reportGroup: "receivables",
  purpose: "control",
  controlModule: "AR",
  manualAllowed: false,
});
const clearing = asset("1900", "Clearing", { purpose: "clearing" });
const suspense = asset("1910", "Suspense", { purpose: "suspense", active: false });
const child = contra("1310", "1300");
const parent = asset("1500", "Parent");
/** Saved out of code order, so the reader's sort is what lists them. */
const children = Array.from({ length: 25 }, (_, index) => contra(String(1525 - index), "1500"));

async function context({ target, adapter }: Awaited<ReturnType<typeof start>>, request: object) {
  await askInterpret(target, request);
  return adapter.calls.at(-1)?.context as Record<string, unknown>;
}

it("AC1: sends each account's whitelist, key by key", async () => {
  const started = await start();
  const { master } = started.target;
  for (const input of [general, receivables, clearing, suspense, child, parent, ...children])
    await master.saveAccount("AI", input, 0);
  expect(await context(started, body("1300"))).toStrictEqual({
    ...sent(general),
    contraChildren: [{ code: "1310", name: "Contra 1310", normalSide: "CREDIT", active: true }],
  });
  expect(await context(started, body("1400"))).toStrictEqual(sent(receivables));
  expect(await context(started, body("1900"))).toStrictEqual(sent(clearing));
  expect(await context(started, body("1910"))).toStrictEqual(sent(suspense));
  expect(await context(started, body("1310"))).toStrictEqual({
    ...sent(child),
    contraOf: { code: "1300", name: "General asset", category: "ASSET", normalSide: "DEBIT" },
  });
  const listed = children
    .map(({ code }) => code)
    .sort()
    .slice(0, 20);
  expect(await context(started, body("1500"))).toStrictEqual({
    ...sent(parent),
    contraChildren: listed.map((code) => ({
      code,
      name: `Contra ${code}`,
      normalSide: "CREDIT",
      active: true,
    })),
    omittedChildren: 5,
  });
  expect(started.adapter.calls.at(-1)?.instruction).toBe(
    interpretInstruction(true, "chartAccount"),
  );
});

it("AC1: the serialized context has no revision, balance or company name", async () => {
  const started = await start();
  await started.target.master.saveAccount("AI", general, 0);
  const text = JSON.stringify(await context(started, body("1300")));
  for (const hidden of ["revision", "balance", "Synthetic", "closeMode", "annual"])
    expect(text).not.toContain(hidden);
});

it("AC2: 404 for an unknown account, 409 for another revision, 400 for a bad scope, no AI", async () => {
  const { target, adapter } = await start();
  const status = async (request: object) => (await target.send("interpret", request)).status;
  expect(await status(body("1999"))).toBe(404);
  expect(await status(body("1000", 2))).toBe(409);
  for (const scope of [
    { kind: "chartAccount", code: "abc", revision: 1 },
    { kind: "chartAccount", code: "1000", revision: 0 },
    { kind: "chartAccount", code: "1000" },
    { kind: "chartAccount", code: "1000", revision: 1, extra: 1 },
  ])
    expect(await status({ ...body("1000"), scope })).toBe(400);
  expect(adapter.calls).toEqual([]);
});

it("AC3: editableHere is false only for a built-in account of a monthly-teaching company", async () => {
  const started = await start();
  const { master } = started.target;
  await master.saveAccount("AI", general, 0);
  await master.saveAccount("DEFAULT", general, 0);
  const editable = async (code: string, company: string) =>
    (await context(started, body(code, 1, company))).editableHere;
  expect(await editable("1000", "AI")).toBe(true);
  expect(await editable("1300", "AI")).toBe(true);
  expect(await editable("1000", "DEFAULT")).toBe(false);
  expect(await editable("1300", "DEFAULT")).toBe(true);
});
