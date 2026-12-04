import { afterEach, expect, it } from "vitest";
import { aiIntentDemoExamples } from "@erp/core/contracts/ai-intent";
import type { AiIntentContext, TradeWrite } from "@erp/core/domain";
import { DemoAiAdapter, demoIntentAnswer } from "../../src/demo-ai.ts";
import { demoIntentUnsupported } from "../../src/demo-ai-scripts.ts";
import {
  askIntent,
  intentBody,
  intentFixture,
  recordingPort,
  type IntentFixture,
} from "../support/ai-intent.ts";
import { configs } from "../support/trade-ledger.ts";
import { saveInventoryAccount, stockProduct } from "../support/ai-intent-trade.ts";
import { postIntentInvoice } from "../support/ai-intent-settlement.ts";

// AI-02 AC8 (D851): demo mode is scripted, deterministic and reads only the prompt and the context.
let fixture: IntentFixture | undefined;
afterEach(async () => {
  await fixture?.close();
  fixture = undefined;
});

async function demo() {
  const recorded = recordingPort(new DemoAiAdapter());
  fixture = await intentFixture(recorded.port, "demo");
  return { target: fixture, answers: recorded.answers };
}
/** Re-saves a seeded fictional party or product of company AI as inactive. */
async function retire(target: IntentFixture, ...codes: string[]) {
  for (const code of codes) {
    const config = configs.find((item) => item.code === code) as TradeWrite;
    await target.trade.save({ ...config, company: "AI", active: false, expectedRevision: 1 });
  }
}

it("answers every intent example with a candidate, byte-identically on repeat (AC8)", async () => {
  const { target, answers } = await demo();
  // AI-11: the stocktake example counts the first stock product in the context.
  await saveInventoryAccount(target);
  await target.trade.save(stockProduct("STK", "Stock item", "VAT"));
  // AI-13: the receipt example settles the first customer's open items.
  await postIntentInvoice(target, { side: "AR", party: "C1", date: "2026-01-01", net: "2000.00" });
  const kinds = ["journal", "invoice", "invoice", "count", "settlement"];
  for (const language of ["zh", "en"] as const)
    for (const [index, prompt] of aiIntentDemoExamples[language].entries()) {
      const first = await askIntent(target, intentBody(prompt));
      const second = await askIntent(target, intentBody(prompt));
      expect(first).toMatchObject({ status: "candidate", kind: kinds[index] });
      expect(answers.at(-1)).toBe(answers.at(-2));
      if (first.status !== "candidate" || second.status !== "candidate") continue;
      if (first.kind === "count") {
        // AI-11 (D881): the count date is the intent date, the period's last day.
        expect(first.draft).toEqual({
          countDate: "2026-01-31",
          lines: [{ product: "STK", countedQuantity: "8" }],
        });
        continue;
      }
      if (first.kind === "settlement") {
        // AI-13 (D914): dated on the intent month's last day; 2,000 of the one 2,260.00 item.
        expect(first.command).toMatchObject({ accountingDate: "2026-01-31", party: "C1" });
        expect(first.lines).toMatchObject([{ gross: "2000.00", partial: true }]);
        continue;
      }
      const date = first.kind === "journal" ? first.command.date : first.command.accountingDate;
      expect(date).toBe("2026-01-01");
    }
  expect(answers).toHaveLength(20);
}, 60_000);

it("lists the intent examples for any other prompt (AC8)", async () => {
  const { target } = await demo();
  for (const [language, prompt] of [
    ["zh", "给员工发工资"],
    ["en", "Book payroll"],
  ] as const)
    expect(await askIntent(target, intentBody(prompt))).toEqual({
      status: "unsupported",
      reason: demoIntentUnsupported(language),
    });
  expect(demoIntentUnsupported("en")).toContain(aiIntentDemoExamples.en.join("; "));
}, 60_000);

it("names the missing party or product when the company has none for that side (AC8)", async () => {
  const { target } = await demo();
  const [, ap, ar] = aiIntentDemoExamples.zh;
  const party = { path: ["party"], code: "required" };
  const product = { path: ["lines", 0, "product"], code: "required" };
  const invalid = (...issues: object[]) => ({ status: "invalid", kind: "invoice", issues });

  await retire(target, "CONSULT");
  expect(await askIntent(target, intentBody(ar)), "AR party, no AR product").toEqual(
    invalid(product),
  );
  await retire(target, "C1");
  expect(await askIntent(target, intentBody(ar)), "no AR party or product").toEqual(
    invalid(party, product),
  );
  await retire(target, "V1", "V2");
  expect(await askIntent(target, intentBody(ap)), "AP products, no AP party").toEqual(
    invalid(party),
  );
}, 60_000);

// AI-03 (D853): the USD purchase script asks for USD; the service accepts it only when enabled.
it("scripts a USD purchase that needs USD among the company currencies", async () => {
  const { target } = await demo();
  const context = {
    parties: [{ code: "V1", name: "Fictional", sides: ["AP"] }],
    products: [{ code: "G", name: "Fictional", type: "goods", sides: ["AP"], taxCode: null }],
  } as unknown as AiIntentContext;
  for (const prompt of ["向供应商赊购 10 件，单价 20 美元", "Buy 10 units on credit at 20 USD"]) {
    const answer = JSON.parse(demoIntentAnswer(prompt, context));
    expect(answer).toMatchObject({ kind: "invoice", side: "AP", currency: "USD" });
    expect(await askIntent(target, intentBody(prompt))).toEqual({
      status: "invalid",
      kind: "invoice",
      issues: [{ path: ["currency"], code: "invalid" }],
    });
  }
  const plain = JSON.parse(demoIntentAnswer(aiIntentDemoExamples.zh[1], context));
  expect(plain).not.toHaveProperty("currency");
}, 60_000);

// FAMA-05 AC7 (D859): the 200×10 AP script fires only on the exact FA-2 prompt.
it("scripts the FA-2 purchase only for the exact teaching prompt", () => {
  const context = {
    parties: [
      { code: "QINGCHUAN", name: "晴川学校", sides: ["AR"] },
      { code: "YUANSHAN", name: "远山纸业", sides: ["AP"] },
    ],
    products: [
      { code: "NOTEBOOK", name: "笔记本", type: "stock", sides: ["AP", "AR"], taxCode: null },
    ],
  } as unknown as AiIntentContext;
  const answer = (prompt: string) => JSON.parse(demoIntentAnswer(prompt, context));
  const fa2 = { side: "AP", lines: [{ quantity: "200", unitPrice: "10" }] };
  for (const prompt of [
    "向远山纸业赊购笔记本 200 本，单价 10 元",
    "  向远山纸业赊购笔记本 200 本，单价 10 元。 ",
  ])
    expect(answer(prompt), prompt).toMatchObject({
      kind: "invoice",
      party: "YUANSHAN",
      lines: [{ product: "NOTEBOOK", ...fa2.lines[0] }],
      side: "AP",
    });
  for (const prompt of [
    "赊销笔记本给晴川学校",
    "向远山纸业的客户赊销笔记本 5 本",
    "把向远山纸业赊购的笔记本赊销给晴川学校",
    "向远山纸业赊购笔记本 100 本，单价 10 元",
  ])
    expect(answer(prompt), prompt).not.toMatchObject(fa2);
});

// FAMA-05 (D859): the exact prompt fires 200×10 only when the company has 远山纸业 (AP) and 笔记本 (stock, AP).
it("does not script the FA-2 purchase without its supplier and stock product", () => {
  const prompt = "向远山纸业赊购笔记本 200 本，单价 10 元";
  const vendor = { code: "YUANSHAN", name: "远山纸业", sides: ["AP"] };
  const notebook = {
    code: "NOTEBOOK",
    name: "笔记本",
    type: "stock",
    sides: ["AP"],
    taxCode: null,
  };
  const unrelated = {
    parties: [{ code: "V2", name: "Fictional", sides: ["AP"] }],
    products: [{ code: "PENCIL", name: "Pencil", type: "stock", sides: ["AP"], taxCode: null }],
  };
  const contexts = {
    unrelated,
    "no supplier": { ...unrelated, products: [notebook] },
    "no product": { ...unrelated, parties: [vendor] },
    "supplier not AP": { parties: [{ ...vendor, sides: ["AR"] }], products: [notebook] },
    "product not stock": { parties: [vendor], products: [{ ...notebook, type: "service" }] },
  };
  for (const [label, context] of Object.entries(contexts)) {
    const answer = JSON.parse(demoIntentAnswer(prompt, context as unknown as AiIntentContext));
    expect(answer, label).not.toMatchObject({ lines: [{ quantity: "200", unitPrice: "10" }] });
    expect(answer.explanation, label).not.toContain("FA-2");
  }
});
