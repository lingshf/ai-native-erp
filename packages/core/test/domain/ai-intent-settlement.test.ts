import { expect, it } from "vitest";
import {
  allocateIntentSettlement,
  intentAmountMinor,
  intentDuplicateRef,
  parseAiIntent,
  type OpenItem,
} from "@erp/core/domain";

// AI-13 (D906): the settlement output's parse and the deterministic allocation, on the hand-checked
// items INV-1 1,130.00 (due 01-10), INV-2 2,260.00 (01-20) and INV-3 565.00 (02-05).
const item = (externalNo: string, remainingGross: number, dueDate = "2026-01-10"): OpenItem =>
  ({ itemId: `id-${externalNo}`, externalNo, remainingGross, dueDate, revision: 1 }) as OpenItem;
const hand = [item("INV-1", 113_000), item("INV-2", 226_000), item("INV-3", 56_500)];
const settled = (result: ReturnType<typeof allocateIntentSettlement>) =>
  result.ok ? result.lines.map(({ item: open, gross }) => [open.externalNo, gross]) : result;
const allocate = (amount: string, refs: string[] = [], read = hand) =>
  settled(allocateIntentSettlement({ refs }, intentAmountMinor(amount, 2) ?? -1n, read, 2));
const many = (count: number) =>
  Array.from({ length: count }, (_, index) => item(`N-${index + 1}`, 100));

it("parses a settlement and refuses an 11th document number or a non-positive amount", () => {
  const output = { kind: "settlement", side: "AR", party: "C", amount: "2000" };
  expect(parseAiIntent(JSON.stringify(output))).toEqual({
    ok: true,
    output: { ...output, refs: [], explanation: "" },
  });
  const refs = (count: number) => Array.from({ length: count }, (_, index) => `INV-${index}`);
  expect(parseAiIntent(JSON.stringify({ ...output, refs: refs(10) })).ok).toBe(true);
  for (const [change, path] of [
    [{ refs: refs(11) }, ["refs"]],
    [{ amount: "0" }, ["amount"]],
    [{ amount: "-1" }, ["amount"]],
    [{ side: "XX" }, ["side"]],
  ] as const)
    expect(parseAiIntent(JSON.stringify({ ...output, ...change })), JSON.stringify(change)).toEqual(
      { ok: false, kind: "settlement", issues: [{ path, code: "invalid" }] },
    );
});

it("reads the amount from its text at the currency's scale, without rounding", () => {
  expect(intentAmountMinor("1.00", 2)).toBe(100n);
  expect(intentAmountMinor("1.001", 2)).toBeUndefined();
  expect(intentAmountMinor("1", 0)).toBe(1n);
  expect(intentAmountMinor("1.5", 0)).toBeUndefined();
  expect(intentAmountMinor("999999999999.99", 2)).toBe(99_999_999_999_999n);
});

it("rejects a repeated document number at its second place", () => {
  expect(intentDuplicateRef(["INV-1", "INV-2"])).toBeUndefined();
  expect(intentDuplicateRef(["INV-1", "INV-2", "INV-1"])).toEqual({
    path: ["refs", 2],
    code: "duplicate_ref",
  });
});

it("settles in due-date order, in full and the last in part, up to the open total", () => {
  expect(allocate("2000")).toEqual([
    ["INV-1", 113_000],
    ["INV-2", 87_000],
  ]);
  expect(allocate("0.01")).toEqual([["INV-1", 1]]);
  expect(allocate("3955.00")).toEqual([
    ["INV-1", 113_000],
    ["INV-2", 226_000],
    ["INV-3", 56_500],
  ]);
  expect(allocate("3955.01")).toEqual({
    ok: false,
    issues: [{ path: ["amount"], code: "exceeds_open", params: { total: "3955.00" } }],
  });
  expect(allocate("1", [], [])).toEqual({
    ok: false,
    issues: [{ path: ["party"], code: "no_open_items" }],
  });
});

it("settles named documents in their order and never fills from the others", () => {
  expect(allocate("1000", ["INV-3", "INV-1"])).toEqual([
    ["INV-3", 56_500],
    ["INV-1", 43_500],
  ]);
  expect(allocate("565.00", ["INV-3"])).toEqual([["INV-3", 56_500]]);
  expect(allocate("565.01", ["INV-3"])).toEqual({
    ok: false,
    issues: [{ path: ["amount"], code: "exceeds_selected_open", params: { total: "565.00" } }],
  });
  const twice = [...hand, item("INV-2", 100)];
  expect(allocate("1", ["INV-1", "INV-2", "INV-9"], twice)).toEqual({
    ok: false,
    issues: [
      { path: ["refs", 1], code: "ref_ambiguous" },
      { path: ["refs", 2], code: "ref_not_open" },
    ],
  });
});

it("uses 50 items, rejects (never truncates) when the 51st is needed, and reads past none", () => {
  expect(allocate("50.00", [], many(50))).toHaveLength(50);
  expect(allocate("50.01", [], many(50))).toMatchObject({ issues: [{ code: "exceeds_open" }] });
  expect(allocate("50.01", [], many(51))).toEqual({
    ok: false,
    issues: [{ path: ["amount"], code: "settlement_scope_too_large" }],
  });
  expect(allocate("50.00", [], many(51))).toHaveLength(50);
  expect(allocate("1.00", ["N-51"], many(51))).toEqual({
    ok: false,
    issues: [{ path: ["refs", 0], code: "ref_beyond_limit" }],
  });
  expect(allocate("1.00", ["N-50"], many(51))).toEqual([["N-50", 100]]);
});
