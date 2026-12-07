import { randomUUID } from "node:crypto";
import { interpretInstruction } from "@erp/core/application";
import { expect, it } from "vitest";
import type { AiCall } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import {
  draftLines,
  fa1Journal,
  journalBody,
  payInvoice,
  postCorrection,
  postLines,
  rentLines,
  replaceChain,
  wideJournal,
} from "../support/ai-interpret-journal.ts";
import {
  account,
  journalInterpretHarness,
  sentContext,
} from "../support/ai-interpret-journal-http.ts";
import { expectNoWritesTo } from "../support/company-db-snapshot.ts";

// AI-14 (D981) AC 1–5: one posted journal summarised per account; never its source ref, memo,
// dimensions, FX details or any id; unknown, other-company and draft ids are the detail's 404.
const start = journalInterpretHarness();

/** Hand-written from the AI-14 whitelist and FA-1 step A2 (depreciation 200.00). */
const a2Call = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: interpretInstruction(true, "journalEntry"),
  context: {
    scope: "journalEntry",
    teaching: true,
    language: "zh",
    currency: "CNY",
    entry: {
      date: "2026-01-31",
      kind: "adjusting",
      role: "normal",
      module: null,
      debit: "200.00",
      credit: "200.00",
      lineCount: 2,
    },
    accounts: [
      {
        ...account("1610", "累计折旧 / Accumulated depreciation", "0.00", "200.00"),
        category: "ASSET",
        normalSide: "CREDIT",
        contraOf: "1600",
      },
      {
        ...account("5300", "管理费用 / Administrative expense", "200.00", "0.00"),
        category: "EXPENSE",
        normalSide: "DEBIT",
        contraOf: null,
      },
    ],
    omittedAccounts: 0,
    chain: [],
    chainTotal: 0,
    hasBusinessEvent: false,
  },
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: FA-1 A2 sends exactly the whitelist and writes nothing`, async () => {
    const { target, adapter } = await start(mode);
    const journalId = await fa1Journal(target, "A2");
    const body = journalBody(journalId, { company: "TB01", question: "这张凭证记了什么？" });
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, body);
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["200.00", "1610", "5300", "累计折旧增加记贷方", "期末调整分录"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([a2Call("这张凭证记了什么？")]);
    expect(adapter.sent()).toEqual(a2Call("这张凭证记了什么？"));
  }, 60_000);

it("cuts 45 accounts to 40 by code, adds same-account lines and counts 90 lines", async () => {
  const { target, adapter, call } = await start();
  const { codes, id } = await wideJournal(target, call, 45);
  await askInterpret(target, journalBody(id));
  const sent = sentContext(adapter);
  expect(sent.entry).toMatchObject({ debit: "45.00", credit: "45.00", lineCount: 90 });
  expect(sent.accounts.map(({ code, debit, credit }) => [code, debit, credit])).toEqual(
    codes.slice(0, 40).map((code) => [code, "1.00", "1.00"]),
  );
  expect(sent.omittedAccounts).toBe(5);
});

it("names a reversal's role and its own reverse link, the original's and 10 of a 12-link chain", async () => {
  const { target, adapter, call } = await start();
  const original = await postLines(call, rentLines("300.00"));
  const [reversal = ""] = await postCorrection(call, "reverse", original);
  const answers = [
    await askInterpret(target, journalBody(reversal)),
    await askInterpret(target, journalBody(reversal, { language: "en" })),
  ];
  expect(answers.map((answer) => answer.status === "answer" && answer.text)).toEqual([
    expect.stringContaining("凭证链共 1 条。"),
    expect.stringContaining("Its correction chain has 1 link."),
  ]);
  for (const answer of answers) expect(JSON.stringify(answer)).not.toMatch(/之后|afterwards/u);
  expect(sentContext(adapter)).toMatchObject({
    entry: { role: "reversal" },
    chain: [{ operation: "reverse", date: "2026-01-20" }],
    chainTotal: 1,
  });
  expect(sentContext(adapter).accounts.map(({ code, debit }) => [code, debit])).toEqual([
    ["1000", "300.00"],
    ["5000", "0.00"],
  ]);
  await askInterpret(target, journalBody(original));
  expect(sentContext(adapter)).toMatchObject({
    chain: [{ operation: "reverse", date: "2026-01-20" }],
    chainTotal: 1,
  });
  const replaced = await postLines(call, rentLines("300.00"));
  await replaceChain(call, replaced, 6);
  await askInterpret(target, journalBody(replaced));
  expect(sentContext(adapter).chain).toEqual(
    Array.from({ length: 10 }, () => ({ operation: "replace", date: "2026-01-20" })),
  );
  expect(sentContext(adapter).chainTotal).toBe(12);
});

it("never sends an external or TRADE-PAY source ref, the memo or any id", async () => {
  const { target, adapter, call } = await start("copilot");
  const paymentId = randomUUID();
  const payment = await payInvoice(target, paymentId);
  expect(payment.sourceRef).toBe(`TRADE-PAY:${paymentId}`);
  const memo = "MEMO-LEAK 客户张三的私人备注";
  const manual = await postLines(call, rentLines("300.00"), {
    sourceRef: "EXT-INV-7Q3Z-0042",
    memo,
  });
  await askInterpret(target, journalBody(payment.id));
  expect(adapter.sent()?.context).toEqual({
    scope: "journalEntry",
    teaching: true,
    language: "zh",
    currency: "CNY",
    entry: {
      date: "2026-01-25",
      kind: "normal",
      role: "normal",
      module: "TRADE",
      debit: "1130.00",
      credit: "1130.00",
      lineCount: 2,
    },
    accounts: [
      {
        ...account("1000", "现金 / Cash", "1130.00", "0.00"),
        category: "ASSET",
        normalSide: "DEBIT",
        contraOf: null,
      },
      {
        ...account("1300", "Control 1300", "0.00", "1130.00"),
        category: "ASSET",
        normalSide: "DEBIT",
        contraOf: null,
      },
    ],
    omittedAccounts: 0,
    chain: [],
    chainTotal: 0,
    hasBusinessEvent: false,
  });
  await askInterpret(target, journalBody(manual));
  const payloads = adapter.calls.map((sent) => JSON.stringify(sent));
  for (const secret of [
    paymentId,
    payment.id,
    manual,
    "TRADE-PAY",
    "EXT-INV-7Q3Z-0042",
    "MEMO-LEAK",
    "张三",
    target.items.inv1,
  ])
    for (const payload of payloads) expect(payload).not.toContain(secret);
  for (const payload of payloads) {
    expect(payload).not.toMatch(
      /"(id|\w*Id|\w*Ref|memo|description|\w*[dD]imensions|fx\w*|rate)":/,
    );
    expect(payload).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/);
  }
});

it("answers 404 for an unknown, other-company or draft id and 400 for a malformed scope, without AI", async () => {
  const { target, adapter, call } = await start();
  const posted = await postLines(call, rentLines("300.00"));
  await target.master.createCompany({
    code: "OT",
    name: "Other",
    currency: "CNY",
    scale: 2,
    year: 2026,
    closeMode: "annual",
  });
  const draft = await draftLines(call, rentLines("300.00"));
  for (const body of [
    journalBody(randomUUID()),
    journalBody(posted, { company: "OT" }),
    journalBody(draft),
  ])
    expect((await target.send("interpret", body)).status).toBe(404);
  const malformed = [
    journalBody(`${randomUUID()}0`),
    journalBody("not-a-journal-id"),
    { ...journalBody(posted), scope: { kind: "journalEntry", journalId: posted, sourceRef: "x" } },
    { ...journalBody(posted), scope: { kind: "journalEntry" } },
  ];
  for (const body of malformed) expect((await target.send("interpret", body)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});
