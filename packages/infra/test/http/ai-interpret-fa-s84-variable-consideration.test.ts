import { interpretInstruction, type VariableConsiderationInput } from "@erp/core/application";
import { aiInterpretScopeSchema } from "@erp/core/contracts/ai-interpret";
import { afterEach, expect, it } from "vitest";
import type { AiCall } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo } from "../support/company-db-snapshot.ts";
import {
  NEVER,
  variableConsiderationResult,
} from "../support/demo-answer-cases-variable-consideration.ts";
import { fa44Cases, fa44Sample } from "../support/variable-consideration-cases.ts";
import { claimExpectations } from "../support/variable-consideration-claim-patterns.ts";
import {
  expectPrivate,
  variableConsiderationBody as body,
  sentContext,
  startVariableConsideration as start,
  stopVariableConsideration,
} from "../support/variable-consideration-http.ts";

// S84 `variableConsideration` (FAMA-90, D1340) AC 4 and 6: only the nine raw inputs are sent, by
// both the demo and the Copilot adapter; the server recomputes the result and sends only its
// eight-key whitelist (the six figures, the three weighted rows and the two claims), never
// `status`, `method` or the gap. The sample, a–k, z′, r, l, o, x1′, x2″ and w are answered with
// their own claims only. Nothing is written. The rules, field issues and page spellings:
// ai-interpret-fa-s84-variable-consideration-rules.test.ts.
afterEach(stopVariableConsideration);

/** The sample's claims: the 100,000.00 limit binds, the most likely amount is 70,000.00 higher. */
const sampleClaims =
  "Claims allowed for this result: The estimate 130000.00 exceeds the constraint limit 100000.00: only 100000.00 enters the transaction price, 30000.00 stays out, and the price is 1100000.00. The most likely amount exceeds the expected value by 70000.00.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "variableConsideration")} ${sampleClaims}`,
  context: {
    scope: "variableConsideration",
    teaching: true,
    language: "zh",
    input: fa44Sample,
    result: variableConsiderationResult(fa44Sample),
  },
});

it("variableConsideration is the 109th interpret scope, right after managerialStatementAnalysis", () => {
  const kinds = aiInterpretScopeSchema.options.map((option) => option.shape.kind.value);
  expect(kinds).toHaveLength(114);
  expect(kinds[108]).toBe("variableConsideration");
  expect(kinds[107]).toBe("managerialStatementAnalysis");
});

const sampleQuoted = ["130,000.00", "200,000.00", "100,000.00", "1,100,000.00", "会计原理"];
for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: variableConsideration sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么只计入 100,000.00？";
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
    expectPrivate(sentContext(adapter.calls[0]), fa44Sample, serialized);
  }, 60_000);

it("copilot: the sample's whitelist is exactly its eight keys, nothing written", async () => {
  const { target, adapter } = await start("copilot");
  await expectNoWritesTo(target.filename, async () => {
    expect(await askInterpret(target, body())).toMatchObject({ status: "answer" });
  });
  const context = sentContext(adapter.calls[0]);
  expect(JSON.stringify(context.result)).toBe(
    JSON.stringify({
      expectedValue: "130000.00",
      mostLikely: "200000.00",
      estimate: "130000.00",
      included: "100000.00",
      constrained: "30000.00",
      transactionPrice: "1100000.00",
      weighted: { outcome1: "0.00", outcome2: "30000.00", outcome3: "100000.00" },
      claims: { constraint: "binding", methodGap: "mostLikelyHigher" },
    }),
  );
});

/** The sample, a–k, z′, r, l, o, x1′, x2″ and w: all six claim combinations and the edges. */
const answered: [string, VariableConsiderationInput][] = [
  ["sample", fa44Sample],
  ...Object.entries(fa44Cases).map(([name, { input }]): [string, VariableConsiderationInput] => [
    name,
    input,
  ]),
];
it.each(["demo", "copilot"] as const)(
  "%s: the sample, a–k, z′, r, l, o, x1′, x2″ and w say only their own claims",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of answered) {
      const result = await askInterpret(target, body(input));
      expect(result, name).toMatchObject({ status: "answer" });
      const instruction = adapter.calls.at(-1)?.instruction ?? "";
      const allowed = instruction.slice(instruction.indexOf("Claims allowed for this result:"));
      const said = mode === "demo" && result.status === "answer" ? result.text : allowed;
      const { said: own, unsaid } = claimExpectations(variableConsiderationResult(input));
      for (const pattern of own) expect(said, name).toMatch(pattern);
      for (const pattern of unsaid) expect(said, name).not.toMatch(pattern);
      expect(said, name).not.toMatch(NEVER);
    }
    expect(adapter.calls).toHaveLength(answered.length);
  },
);
