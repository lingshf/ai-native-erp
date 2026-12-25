import { interpretInstruction } from "@erp/core/application";
import { aiInterpretScopeSchema } from "@erp/core/contracts/ai-interpret";
import { fa47ContractCosts } from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import type { AiCall } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo } from "../support/company-db-snapshot.ts";
import { claimExpectations } from "../support/contract-costs-claim-patterns.ts";
import { answered } from "../support/contract-costs-demo.ts";
import {
  contractCostsBody as body,
  expectPrivate,
  sentContext,
} from "../support/contract-costs-http.ts";
import { contractCostsResult, NEVER } from "../support/demo-answer-cases-contract-costs.ts";
import {
  startInterpretFixture as start,
  stopInterpretFixture,
} from "../support/interpret-http-fixture.ts";

// S87 `contractCosts` (FAMA-96, D1361): only the eight raw inputs are sent, by both the demo and
// the Copilot adapter; the server recomputes the result and sends only its whitelist (the 18
// figures and the two claims), never `status`. The sample, a–h, a′, b′, z, x1′, r1, r2 and w are
// answered with their own claims only. Nothing is written. The rule, field issues and page
// spellings: ai-interpret-fa-s87-contract-costs-rules.test.ts.
afterEach(stopInterpretFixture);

const sample = fa47ContractCosts.inputs;

/** The sample's method, claims and total: capitalised over 60 months, partly impaired. */
const sampleClaims =
  "Claims allowed for this result: Expensed 25000.00 and 50000.00; assets 120000.00 and " +
  "360000.00, amortised so far 24000.00 and 72000.00. 60 months is over a year: the " +
  "incremental cost 120000.00 is an asset, amortised 2000.00 a month. The carrying amount " +
  "384000.00 exceeds 1000000.00 less 700000.00, which is 300000.00: an impairment of " +
  "84000.00 leaves 300000.00. After impairment the assets total 300000.00.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "contractCosts")} ${sampleClaims}`,
  context: {
    scope: "contractCosts",
    teaching: true,
    language: "zh",
    input: sample,
    result: contractCostsResult(sample),
  },
});

it("contractCosts is the 115th interpret scope, right after gradualSupply", () => {
  const kinds = aiInterpretScopeSchema.options.map((option) => option.shape.kind.value);
  expect(kinds).toHaveLength(118);
  expect(kinds[114]).toBe("contractCosts");
  expect(kinds[113]).toBe("gradualSupply");
});

const sampleQuoted = ["2,000.00", "384,000.00", "84,000.00", "300,000.00", "会计原理"];
for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: contractCosts sends the raw input and the server's result, no writes`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么计提减值 84,000.00？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of sampleQuoted) expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    const serialized = [adapter.calls[0]?.context, ...sent].map((value) => JSON.stringify(value));
    expectPrivate(sentContext(adapter.calls[0]), sample, serialized);
  }, 60_000);

it("copilot: the sample's whitelist is exactly its keys, nothing written", async () => {
  const { target, adapter } = await start("copilot");
  await expectNoWritesTo(target.filename, async () => {
    expect(await askInterpret(target, body())).toMatchObject({ status: "answer" });
  });
  expect(JSON.stringify(sentContext(adapter.calls[0]).result)).toBe(
    JSON.stringify({
      costsIncurredToObtain: "145000.00",
      costsIncurredToFulfil: "410000.00",
      expensedToObtain: "25000.00",
      expensedToFulfil: "50000.00",
      assetToObtain: "120000.00",
      assetToFulfil: "360000.00",
      monthlyToObtain: "2000.00",
      monthlyToFulfil: "6000.00",
      amortisedToObtain: "24000.00",
      amortisedToFulfil: "72000.00",
      carryingToObtain: "96000.00",
      carryingToFulfil: "288000.00",
      carryingTotal: "384000.00",
      considerationLeft: "1000000.00",
      costsToComeShown: "700000.00",
      difference: "300000.00",
      impairmentLoss: "84000.00",
      carryingAfter: "300000.00",
      claims: { expedient: "capitalised", impairment: "partial" },
    }),
  );
});

it.each(["demo", "copilot"] as const)(
  "%s: the sample, a–h, a′, b′, z, x1′, r1, r2 and w say only their own claims",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of answered) {
      const result = await askInterpret(target, body(input));
      expect(result, name).toMatchObject({ status: "answer" });
      const instruction = adapter.calls.at(-1)?.instruction ?? "";
      const allowed = instruction.slice(instruction.indexOf("Claims allowed for this result:"));
      const said = mode === "demo" && result.status === "answer" ? result.text : allowed;
      const { said: own, unsaid } = claimExpectations(contractCostsResult(input));
      for (const pattern of own) expect(said, name).toMatch(pattern);
      for (const pattern of unsaid) expect(said, name).not.toMatch(pattern);
      expect(said, name).not.toMatch(NEVER);
    }
    expect(adapter.calls).toHaveLength(answered.length);
  },
);
