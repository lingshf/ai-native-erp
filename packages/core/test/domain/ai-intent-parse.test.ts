import { expect, it } from "vitest";
import { parseAiIntent } from "@erp/core/domain";

// AI-02 (D851): the strict parse of the narrow model output; every bad field is its own issue.
it("parses a valid journal and invoice, accepting finite numbers as decimal strings", () => {
  const journal = {
    kind: "journal",
    memo: "Rent",
    lines: [
      { account: "5000", side: "debit", amount: "3000", dimensions: { DEPT: "OPS" } },
      { account: "1000", side: "credit", amount: 3000 },
    ],
  };
  const parsed = parseAiIntent(JSON.stringify(journal));
  expect(parsed).toEqual({
    ok: true,
    output: {
      ...journal,
      lines: [journal.lines[0], { ...journal.lines[1], amount: "3000", dimensions: {} }],
      explanation: "",
    },
  });
  const invoice = {
    kind: "invoice",
    side: "AR",
    party: "C1",
    lines: [{ product: "G", quantity: 5, unitPrice: "30" }],
    explanation: "x",
  };
  expect(parseAiIntent(JSON.stringify(invoice))).toEqual({
    ok: true,
    output: { ...invoice, lines: [{ product: "G", quantity: "5", unitPrice: "30" }] },
  });
  // D853: an optional ISO currency; absent stays absent (the base currency is filled in later).
  const usd = parseAiIntent(JSON.stringify({ ...invoice, currency: "USD" }));
  expect(usd.ok && usd.output.kind === "invoice" && usd.output.currency).toBe("USD");
  const lower = parseAiIntent(JSON.stringify({ ...invoice, currency: "usd" }));
  expect(lower).toEqual({
    ok: false,
    kind: "invoice",
    issues: [{ path: ["currency"], code: "invalid" }],
  });
});

it("lists one issue per field instead of one vague failure (AC3)", () => {
  const issues = (value: unknown) => {
    const parsed = parseAiIntent(typeof value === "string" ? value : JSON.stringify(value));
    return parsed.ok ? null : { kind: parsed.kind, issues: parsed.issues };
  };
  expect(
    issues({
      kind: "invoice",
      side: "AP",
      party: null,
      lines: [{ product: null, quantity: "10", unitPrice: "20" }],
    }),
  ).toEqual({
    kind: "invoice",
    issues: [
      { path: ["party"], code: "required" },
      { path: ["lines", 0, "product"], code: "required" },
    ],
  });
  expect(
    issues({
      kind: "invoice",
      side: "XX",
      party: "V1",
      lines: [{ product: "G", quantity: "0", unitPrice: "1", price: 1 }],
      extra: 1,
    }),
  ).toEqual({
    kind: "invoice",
    issues: [
      { path: ["extra"], code: "unexpected" },
      { path: ["lines", 0, "price"], code: "unexpected" },
      { path: ["lines", 0, "quantity"], code: "invalid" },
      { path: ["side"], code: "invalid" },
    ],
  });
  expect(issues("not json")).toEqual({ kind: null, issues: [{ path: [], code: "invalid" }] });
  expect(issues({ kind: "stocktake" })).toEqual({
    kind: null,
    issues: [{ path: ["kind"], code: "invalid" }],
  });
  expect(issues({ memo: "x" })).toEqual({
    kind: null,
    issues: [{ path: ["kind"], code: "required" }],
  });
  expect(
    issues({
      kind: "journal",
      memo: "x",
      lines: [{ account: "5000", side: "debit", amount: "1" }],
    }),
  ).toEqual({
    kind: "journal",
    issues: [{ path: ["lines"], code: "invalid" }],
  });
});
