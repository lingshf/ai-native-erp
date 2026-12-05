import { afterEach, expect, it } from "vitest";
import { fa2Merchandising, fa5RatioAnalysis as fa5 } from "@erp/core/textbook";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { recordingPort } from "../support/ai-intent.ts";
import { askInterpret, interpretBody } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import { httpCall } from "../support/textbook-http.ts";
import { setupTradeCompany } from "../support/textbook-trade.ts";
import { runTradeSteps } from "../support/textbook-trade-steps.ts";

// FAMA-14 (D922) AC4/AC6: the `statements` context's `ratios` key is recomputed on the server from
// the groups it reads; it equals FA-5's hand-calculated JSON (D841) and is null after closing.
let fixture: Awaited<ReturnType<typeof aiHttpFixture>> | undefined;
let tracking: { stop(): void } | undefined;
afterEach(async () => {
  await fixture?.close();
  tracking?.stop();
  fixture = tracking = undefined;
});

const { month } = fa2Merchandising.company;
const body = (stage: string, overrides: object = {}) =>
  interpretBody({ company: "FA5", month, scope: { kind: "statements", stage }, ...overrides });

async function start() {
  tracking = trackSqliteConnections();
  const recorded = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(recorded.port, "demo");
  const call = httpCall(fixture.base);
  await setupTradeCompany(call, "FA5", fa2Merchandising);
  await runTradeSteps(call, "FA5", fa2Merchandising);
  const sentRatios = () => {
    const context = recorded.calls.at(-1)?.context;
    if (!context || !("ratios" in context)) throw new Error("no statements context was sent");
    return context.ratios;
  };
  return { target: fixture, sentRatios };
}

it("sends FA-5's ratios key for key and value, recomputed on the server, without writing (AC4, AC6)", async () => {
  const { target, sentRatios } = await start();
  await expectNoWritesTo(target.filename, async () => {
    const query = `company=FA5&month=${month}&stage=adjusted`;
    expect((await fetch(`${target.base}/api/v1/reports/balance-sheet?${query}`)).status).toBe(200);
    const answer = await askInterpret(target, body("adjusted", { teaching: true }));
    expect(answer).toMatchObject({ status: "answer" });
    const ratios = sentRatios();
    expect(ratios).toEqual({ ...fa5.expected.ratios, dupont: fa5.expected.dupont });
    expect(Object.keys(ratios ?? {})).toEqual([...Object.keys(fa5.expected.ratios), "dupont"]);
    expect(JSON.stringify(ratios)).not.toContain("exact");
  });
}, 60_000);

it("sends ratios: null at the post-closing stage, and the key is still there", async () => {
  const { target, sentRatios } = await start();
  await askInterpret(target, body("postClosing"));
  expect(sentRatios()).toBeNull();
}, 60_000);

it("keeps the request schema: a page-sent ratios field is a 400", async () => {
  const { target } = await start();
  for (const extra of [
    { scope: { kind: "statements", stage: "adjusted", ratios: fa5.expected.ratios } },
    { ratios: fa5.expected.ratios },
  ])
    expect((await target.send("interpret", body("adjusted", extra))).status).toBe(400);
}, 60_000);
