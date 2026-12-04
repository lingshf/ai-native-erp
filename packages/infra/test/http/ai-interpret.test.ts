import { afterEach, beforeEach, expect, it } from "vitest";
import { AiInterpretService, type AiInterpretContext, type AiPort } from "@erp/core/application";
import { aiDemoExamples, errorSchema } from "@erp/core/contracts";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture, holdable } from "../support/ai-http.ts";
import { askInterpret, interpretBody, postTwoMonths } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";

// AI-04 AC3/AC5 (D832, D836, D852): read-only, validated, demo answers fixed text.
let tracker: ReturnType<typeof trackSqliteConnections>;
let fixture: Awaited<ReturnType<typeof aiHttpFixture>> | undefined;
beforeEach(() => {
  tracker = trackSqliteConnections();
});
afterEach(async () => {
  await fixture?.close();
  fixture = undefined;
  tracker.stop();
});

it("demo answers fixed text per language, adds principles only when teaching and writes nothing (AC3, AC5)", async () => {
  const demo = await aiHttpFixture(new DemoAiAdapter(), "demo");
  fixture = demo;
  await postTwoMonths(demo);
  await expectNoWritesTo(demo.filename, async () => {
    const zh = await askInterpret(demo, interpretBody({ teaching: true }));
    expect(zh).toMatchObject({ status: "answer", text: expect.stringMatching(/^演示解读：/u) });
    expect(zh.status === "answer" && zh.text).toContain("会计原理：");
    const en = await askInterpret(demo, interpretBody({ language: "en", question: "Why?" }));
    expect(en).toMatchObject({
      status: "answer",
      text: expect.stringMatching(/^Demo interpretation:/u),
    });
    expect(en.status === "answer" && en.text).not.toContain("Accounting principles");
    expect(await askInterpret(demo, interpretBody({ language: "en" }))).toEqual(en);
  });
});

it("rejects unknown scopes and malformed bodies with 400 before any AI call (AC3)", async () => {
  const calls: unknown[] = [];
  const port: AiPort = { complete: async (input) => (calls.push(input), "unused") };
  const target = await aiHttpFixture(port, "copilot");
  fixture = target;
  for (const body of [
    interpretBody({ scope: { kind: "insight" } }),
    interpretBody({ scope: { kind: "statements", stage: "closing" } }),
    interpretBody({ scope: { kind: "statements", stage: "adjusted", extra: 1 } }),
    interpretBody({ question: "问".repeat(501) }),
    interpretBody({ teaching: "yes" }),
    interpretBody({ language: "fr" }),
    interpretBody({ prompt: "x" }),
    { ...interpretBody(), teaching: undefined },
  ])
    expect((await target.send("interpret", body)).status, JSON.stringify(body)).toBe(400);
  const unknownCompany = await target.send("interpret", interpretBody({ company: "NOPE" }));
  expect(unknownCompany.status).toBe(404);
  expect(calls).toHaveLength(0);
});

it("shares the single call slot with draft both ways (409 busy)", async () => {
  const slot = holdable();
  const demo = await aiHttpFixture(slot.adapter, "demo");
  fixture = demo;
  const draft = { company: "AI", month: "2026-01", prompt: aiDemoExamples.en[0] };
  const expectBusy = async (response: Response) => {
    expect(response.status).toBe(409);
    expect(errorSchema.parse(await response.json()).messageKey).toBe("api.error.ai.busy");
  };
  let running = slot.holdNext();
  const heldDraft = demo.send("draft", draft);
  await running;
  await expectBusy(await demo.send("interpret", interpretBody()));
  slot.release();
  expect((await heldDraft).status).toBe(200);
  running = slot.holdNext();
  const heldInterpret = demo.send("interpret", interpretBody());
  await running;
  await expectBusy(await demo.send("draft", draft));
  slot.release();
  expect((await heldInterpret).status).toBe(200);
});

it("fails an answer over 1,200 characters as a bad response instead of truncating it", async () => {
  const calls: unknown[] = [];
  const port: AiPort = { complete: async (input) => (calls.push(input), "长".repeat(1201)) };
  const target = await aiHttpFixture(port, "copilot");
  fixture = target;
  const response = await target.send("interpret", interpretBody());
  expect(response.status).toBe(502);
  expect(errorSchema.parse(await response.json()).messageKey).toBe("api.error.ai.response");
  expect(calls).toHaveLength(1);
});

const context = (groups: number, name = "Synthetic"): AiInterpretContext => ({
  scope: "statements",
  teaching: false,
  language: "zh",
  company: { code: "AI", name, currency: "CNY", scale: 2 },
  month: "2026-02",
  previousMonth: null,
  stage: "adjusted",
  groups: Array.from({ length: groups }, (_, index) => ({
    reportGroup: `group${index}`,
    opening: 0,
    activity: 0,
    closing: 0,
  })),
  profit: { month: 0, previousMonth: null },
});
it("returns scope_too_large over 30 groups or 64 KB without calling the adapter", async () => {
  let calls = 0;
  const port: AiPort = { complete: async () => (calls++, "Synthetic answer") };
  const request = {
    ...interpretBody(),
    scope: { kind: "statements" as const, stage: "adjusted" as const },
    language: "zh" as const,
  };
  const tooLarge = { status: "invalid", issues: [{ path: [], code: "scope_too_large" }] };
  for (const read of [context(31), context(1, "名".repeat(22000))])
    expect(
      await new AiInterpretService({ context: async () => read }, port).interpret(request),
    ).toEqual(tooLarge);
  expect(calls).toBe(0);
  const fits = new AiInterpretService({ context: async () => context(30) }, port);
  expect(await fits.interpret(request)).toEqual({ status: "answer", text: "Synthetic answer" });
  expect(calls).toBe(1);
});

// FAMA-11 (D902) AC9: reading the cash flow statement (with its indirect method) and interpreting it
// once each writes nothing.
it("reads the indirect cash flow and interprets it without writing (FAMA-11 AC9)", async () => {
  const demo = await aiHttpFixture(new DemoAiAdapter(), "demo");
  fixture = demo;
  await postTwoMonths(demo);
  await expectNoWritesTo(demo.filename, async () => {
    const query = "company=AI&month=2026-02&stage=adjusted";
    const response = await fetch(`${demo.base}/api/v1/reports/cash-flow?${query}`);
    expect(response.status).toBe(200);
    const { cashFlow } = await response.json();
    expect(cashFlow.indirect).toMatchObject({ operating: -300000, difference: 0 });
    const answer = await askInterpret(demo, interpretBody());
    expect(answer.status === "answer" && answer.text).toContain("间接法");
    expect(answer.status === "answer" && answer.text).not.toContain("会计原理");
  });
});
