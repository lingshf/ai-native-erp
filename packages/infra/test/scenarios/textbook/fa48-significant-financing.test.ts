// FAMA-98 (D1364): FA-48 is listed as a calculator on the significant-financing page, in FA's
// revenue group right after FA-47, whose figures are the sample's own hand-calculated constants;
// the full calculation and claims of the sample (table 1's three values and table 2's two years)
// and of a, b, b′, c, c′, d, d′, e, r1, r2, r3, w and w′ as the task book's 对照用例 table gives
// them; the textbook's own n1–n14 raise exactly their issues; and an interpret round trip over
// HTTP shows the server recomputes the sample's 7-key whitelist without the yearly rows. Every
// figure is asserted once more in the core tests; this layer checks the textbook's constants.
import { calculateSignificantFinancing } from "@erp/core/application";
import {
  fa48Contrasts as contrasts,
  fa48FieldErrors,
  fa48Figures,
  fa48SignificantFinancing as sample,
  type SignificantFinancingSampleInputs,
  textbookSample,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { askInterpret } from "../../support/ai-interpret.ts";
import { sfcInput } from "../../support/demo-answer-cases-significant-financing.ts";
import {
  startInterpretFixture,
  stopInterpretFixture,
} from "../../support/interpret-http-fixture.ts";

afterEach(stopInterpretFixture);

const calculate = (inputs: SignificantFinancingSampleInputs) =>
  calculateSignificantFinancing(sfcInput(inputs));

/** The sample's two tables by hand: table 1, then table 2 year by year. */
const sampleTables = {
  consideration: "1210000.00",
  transactionPrice: "1000000.00",
  financingComponent: "210000.00",
  schedule: [
    { opening: "1000000.00", interest: "100000.00", closing: "1100000.00" },
    { opening: "1100000.00", interest: "110000.00", closing: "1210000.00" },
  ],
};
const sampleClaims = { expedient: "notApplied", price: "below" };

it("FA-48 is a calculator on its own page quoting its hand-calculated figures", () => {
  expect(textbookSample("FA-48")).toEqual({
    id: "FA-48",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/significant-financing",
    host: null,
    steps: [],
    figures: fa48Figures(sample),
  });
  expect(fa48Figures(sample)).toEqual([
    { key: "firstYearInterest", value: "100000.00" },
    { key: "lastYearInterest", value: "110000.00" },
    { key: "transactionPrice", value: "1000000.00" },
    { key: "financingComponent", value: "210000.00" },
  ]);
});

it("the sample's full calculation: deferred two years at 10%, the price below", () => {
  const result = calculate(sample.inputs);
  expect(result).toEqual({ status: "calculated", ...sampleTables, claims: sampleClaims });
  expect(sample.expected).toEqual(result);
});

it("the sample's two tables: table 1's three values and table 2's two years", () => {
  const result = calculate(sample.inputs);
  if (result.status !== "calculated") throw new Error("the sample is calculated");
  expect([result.consideration, result.transactionPrice, result.financingComponent]).toEqual([
    "1210000.00",
    "1000000.00",
    "210000.00",
  ]);
  const rows = result.schedule.map((year) => [year.opening, year.interest, year.closing]);
  expect(rows).toEqual([
    ["1000000.00", "100000.00", "1100000.00"],
    ["1100000.00", "110000.00", "1210000.00"],
  ]);
});

it("the contrasts are exactly the task book's a, b, b′, c, c′, d, d′, e, r1–r3, w and w′", () => {
  expect(Object.keys(contrasts)).toEqual("a b b′ c c′ d d′ e r1 r2 r3 w w′".split(" "));
});

it.each(Object.entries(contrasts))("%s: the full calculation and claims", (_, contrast) => {
  expect(calculate(contrast.inputs)).toEqual(contrast.expected);
});

it("the sample with a, b, b′, c and c′ witness all six reachable combinations", () => {
  const witnesses = [sample, ..."a b b′ c c′".split(" ").map((name) => contrasts[name])];
  const triples = witnesses.map((witness) => {
    const claims = witness?.expected.claims;
    return `${witness?.inputs.timing}/${claims?.expedient}/${claims?.price}`;
  });
  expect([...new Set(triples)].sort()).toEqual([
    "advance/applied/equal",
    "advance/notApplied/above",
    "advance/notApplied/equal",
    "deferred/applied/equal",
    "deferred/notApplied/below",
    "deferred/notApplied/equal",
  ]);
});

it("the textbook's n1–n14 raise exactly their issues", () => {
  const codesOf = (inputs: SignificantFinancingSampleInputs) => {
    const result = calculate(inputs);
    return result.status === "fieldIssues"
      ? result.issues.map((issue) => `${issue.field} ${issue.code}`)
      : [];
  };
  expect(fa48FieldErrors).toHaveLength(14);
  for (const { inputs, issues } of fa48FieldErrors) expect(codesOf(inputs)).toEqual(issues);
});

it("an interpret round trip carries the whitelist and the claims, never the rows", async () => {
  const { target, adapter } = await startInterpretFixture();
  const answer = await askInterpret(target, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "significantFinancing", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(JSON.stringify(result)).toBe(
    JSON.stringify({
      transactionPrice: "1000000.00",
      financingComponent: "210000.00",
      firstYearInterest: "100000.00",
      firstYearClosing: "1100000.00",
      lastYearInterest: "110000.00",
      lastYearClosing: "1210000.00",
      claims: sampleClaims,
    }),
  );
});
