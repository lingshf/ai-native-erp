// FAMA-90 (D1340): FA-44 is listed as a calculator on the variable-consideration page, in FA's
// revenue group, whose figures are the sample's own hand-calculated constants; the full
// calculation and claims of the sample (the expected value 130,000 above the 100,000 limit:
// 30,000 left out), of a–k, z′, r, l, o, x1′, x2″ and w as the task book's 对照用例 table gives
// them; the textbook's own n1–n10 and x1, x2, x2′, x1+x2 raise exactly their issues; and an
// interpret round trip over HTTP shows the server recomputes the sample's whitelist. Every figure
// is asserted once more in the core tests; this layer checks the textbook's constants.
import { calculateVariableConsideration as calculate } from "@erp/core/application";
import {
  fa44Contrasts as contrasts,
  fa44FieldErrors,
  fa44Figures,
  fa44MethodErrors,
  fa44RuleBreaks,
  fa44VariableConsideration as sample,
  textbookSample,
  withFa44,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../../src/demo-ai.ts";
import { aiHttpFixture } from "../../support/ai-http.ts";
import { recordingPort } from "../../support/ai-intent.ts";
import { askInterpret } from "../../support/ai-interpret.ts";
import { fa44Cases, fa44Sample } from "../../support/variable-consideration-cases.ts";

let fixture: Awaited<ReturnType<typeof aiHttpFixture>> | undefined;
afterEach(async () => {
  await fixture?.close();
  fixture = undefined;
});

/** The sample's figures by hand, in the result's order: what the page shows. */
const sampleFigures = {
  weighted: { outcome1: "0.00", outcome2: "30000.00", outcome3: "100000.00" },
  expectedValue: "130000.00",
  mostLikely: "200000.00",
  estimate: "130000.00",
  included: "100000.00",
  constrained: "30000.00",
  transactionPrice: "1100000.00",
};
const sampleClaims = { constraint: "binding", methodGap: "mostLikelyHigher" };

it("FA-44 is a calculator on its own page quoting its hand-calculated figures", () => {
  expect(textbookSample("FA-44")).toEqual({
    id: "FA-44",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/variable-consideration",
    host: null,
    steps: [],
    figures: fa44Figures(sample),
  });
  expect(fa44Figures(sample)).toEqual([
    { key: "expectedValue", value: "130000.00" },
    { key: "mostLikely", value: "200000.00" },
    { key: "estimate", value: "130000.00" },
    { key: "included", value: "100000.00" },
    { key: "constrained", value: "30000.00" },
    { key: "transactionPrice", value: "1100000.00" },
    { key: "gap", value: "70000.00" },
  ]);
});

it("the sample's full calculation: the expected value above its limit, 30,000 left out", () => {
  expect(calculate(sample.inputs)).toEqual({
    status: "calculated",
    method: "expectedValue",
    ...sampleFigures,
    gap: "70000.00",
    claims: sampleClaims,
  });
  expect(sample.expected).toEqual(calculate(sample.inputs));
  expect(fa44Sample).toEqual(sample.inputs);
});

it("the contrasts are exactly the task book's a–k, z′, r, l, o, x1′, x2″ and w", () => {
  expect(Object.keys(contrasts)).toEqual("a b c d e f g h k z′ r l o x1′ x2″ w".split(" "));
  expect(Object.keys(fa44Cases)).toEqual(Object.keys(contrasts));
});

it.each(Object.entries(contrasts))("%s: the full calculation and claims", (name, contrast) => {
  expect(calculate(contrast.inputs)).toEqual(contrast.expected);
  const [constraint, methodGap] = fa44Cases[name as keyof typeof fa44Cases].claims;
  expect(contrast.expected.claims).toEqual({ constraint, methodGap });
  expect(fa44Cases[name as keyof typeof fa44Cases].input).toEqual(contrast.inputs);
});

it("the textbook's n1–n10 and x1, x2, x2′, x1+x2 raise exactly their issues", () => {
  const codesOf = (inputs: Parameters<typeof calculate>[0]) => {
    const result = calculate(inputs);
    if (result.status === "fieldIssues") return result.issues.map((i) => `${i.field} ${i.code}`);
    return result.status === "invalid" ? result.issues.map((i) => i.code) : [];
  };
  for (const { inputs, issues } of fa44FieldErrors) expect(codesOf(inputs)).toEqual(issues);
  for (const { method, issues } of fa44MethodErrors)
    expect(codesOf(withFa44({ method } as never))).toEqual(issues);
  expect(fa44RuleBreaks.map(({ inputs }) => codesOf(inputs))).toEqual([
    ["probability_sum"],
    ["most_likely_tie"],
    ["most_likely_tie"],
    ["probability_sum"],
  ]);
  for (const { inputs, issues } of fa44RuleBreaks) expect(codesOf(inputs)).toEqual(issues);
});

it("an interpret round trip carries the whitelist and the claims, never the status or gap", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "variableConsideration", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  const { weighted, ...figures } = sampleFigures;
  expect(JSON.stringify(result)).toBe(
    JSON.stringify({ ...figures, weighted, claims: sampleClaims }),
  );
});
