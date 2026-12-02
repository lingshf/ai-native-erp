import { afterEach, expect, it } from "vitest";
import type { AiPort } from "@erp/core/application";
import { askIntent, intentBody, intentFixture, type IntentFixture } from "../support/ai-intent.ts";

// AI-02 AC2/AC3/AC4 (D851): every bad model answer or preview rejection is a 200 `invalid` with one
// `{path, code}` per field, and a document type the slice does not support is `unsupported`.
let fixture: IntentFixture | undefined;
afterEach(async () => {
  await fixture?.close();
  fixture = undefined;
});

/** A fake model that answers with the queued strings in order (copilot mode). */
async function scripted(...answers: string[]) {
  const port: AiPort = {
    complete: async () => {
      const answer = answers.shift();
      if (answer === undefined) throw new Error("no scripted answer left");
      return answer;
    },
  };
  fixture = await intentFixture(port, "copilot");
  return fixture;
}
const ask = (target: IntentFixture) => askIntent(target, intentBody("任意提示"));
const invoice = (party: unknown, product: unknown, extra: object = {}) =>
  JSON.stringify({
    kind: "invoice",
    side: "AP",
    party,
    lines: [{ product, quantity: "10", unitPrice: "20" }],
    ...extra,
  });

it("keeps the preview's own path and code when it rejects the completed command (AC2)", async () => {
  const target = await scripted(invoice("VONLY", "RENT"));
  // RENT's default tax code is EXEMPT (ascending order); VONLY only allows VAT.
  await target.save("AI", "tradeParty", "VONLY", {
    role: "vendor",
    apProfile: "PAY",
    arProfile: null,
    terms: "N30",
    allowedTaxCodes: ["VAT"],
  });
  expect(await ask(target)).toEqual({
    status: "invalid",
    kind: "invoice",
    issues: [{ path: ["lines", 0, "taxCode"], code: "api.error.trade.reference" }],
  });
}, 60_000);

it("lists one issue per field for non-JSON, extra, missing and unknown answers, never a 500 (AC3)", async () => {
  const target = await scripted(
    "这不是 JSON",
    invoice("V1", "RENT", { total: "200" }),
    invoice(null, null),
    JSON.stringify({ kind: "payroll" }),
  );
  expect(await ask(target)).toEqual({
    status: "invalid",
    kind: null,
    issues: [{ path: [], code: "invalid" }],
  });
  expect(await ask(target)).toEqual({
    status: "invalid",
    kind: "invoice",
    issues: [{ path: ["total"], code: "unexpected" }],
  });
  expect(await ask(target)).toEqual({
    status: "invalid",
    kind: "invoice",
    issues: [
      { path: ["party"], code: "required" },
      { path: ["lines", 0, "product"], code: "required" },
    ],
  });
  expect(await ask(target)).toEqual({
    status: "invalid",
    kind: null,
    issues: [{ path: ["kind"], code: "invalid" }],
  });
}, 60_000);

it("keeps the AC3 issue list serializable at its bounds over HTTP (D851)", async () => {
  const longKey = "x".repeat(61);
  const journal = (lines: object[], extra: object = {}) =>
    JSON.stringify({ kind: "journal", memo: "房租", lines, ...extra });
  const crowded = { a: 1, b: 1, c: 1, d: 1, e: 1, f: 1 };
  const target = await scripted(
    invoice("V1", "RENT", { [longKey]: 1 }),
    journal(Array.from({ length: 34 }, () => ({}))),
    journal(Array.from({ length: 100 }, () => crowded)),
  );
  expect(await ask(target)).toEqual({
    status: "invalid",
    kind: "invoice",
    issues: [{ path: [`${"x".repeat(59)}…`], code: "unexpected" }],
  });
  const empty = await ask(target);
  expect(empty.status === "invalid" && empty.issues).toEqual(
    Array.from({ length: 34 }, (_, index) =>
      ["account", "side", "amount"].map((field) => ({
        path: ["lines", index, field],
        code: "required",
      })),
    ).flat(),
  );
  const overflow = await ask(target);
  const issues = overflow.status === "invalid" ? overflow.issues : [];
  expect(issues).toHaveLength(500);
  expect(issues[0]).toEqual({ path: ["lines", 0, "a"], code: "unexpected" });
  expect(issues[499]).toEqual({ path: [], code: "too_many_issues" });
}, 60_000);

it("returns unsupported for a quote or an order request (AC4)", async () => {
  const reason = "本切片只支持凭证与 AP/AR 发票，报价与订单尚不支持。";
  const target = await scripted(
    JSON.stringify({ kind: "unsupported", reason }),
    JSON.stringify({ kind: "unsupported", reason }),
  );
  for (const prompt of ["给客户报价 5 件", "下一张采购订单"])
    expect(await askIntent(target, intentBody(prompt))).toEqual({ status: "unsupported", reason });
}, 60_000);
