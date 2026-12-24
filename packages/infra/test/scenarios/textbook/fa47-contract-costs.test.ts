// FAMA-96 (D1361): FA-47 is listed as a calculator on the contract-costs page, in FA's revenue
// group right after FA-46, whose figures are the sample's own hand-calculated constants; the full
// calculation and claims of the sample (both tables' 18 values: the capitalisation table's 12 and
// the impairment test's 6), of a–h, a′, b′, z, x1′, r1, r2 and w as the task book's 对照用例
// table gives them; the textbook's own n1–n10 and x1, x1″ and x1‴ raise exactly their issues; and
// an interpret round trip over HTTP shows the server recomputes the sample's whitelist. Every
// figure is asserted once more in the core tests; this layer checks the textbook's constants.
import { calculateContractCosts as calculate } from "@erp/core/application";
import {
  fa47ContractCosts as sample,
  fa47Contrasts as contrasts,
  fa47FieldErrors,
  fa47Figures,
  fa47RuleBreaks,
  textbookSample,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { askInterpret } from "../../support/ai-interpret.ts";
import {
  startInterpretFixture,
  stopInterpretFixture,
} from "../../support/interpret-http-fixture.ts";

afterEach(stopInterpretFixture);

/** The sample's calculated figures by hand, in the result's order. */
const sampleFigures = {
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
};
const sampleClaims = { expedient: "capitalised", impairment: "partial" };

it("FA-47 is a calculator on its own page quoting its hand-calculated figures", () => {
  expect(textbookSample("FA-47")).toEqual({
    id: "FA-47",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/contract-costs",
    host: null,
    steps: [],
    figures: fa47Figures(sample),
  });
  expect(fa47Figures(sample)).toEqual([
    { key: "monthlyToObtain", value: "2000.00" },
    { key: "carryingTotal", value: "384000.00" },
    { key: "difference", value: "300000.00" },
    { key: "impairmentLoss", value: "84000.00" },
    { key: "carryingAfter", value: "300000.00" },
  ]);
});

it("the sample's full calculation: capitalised over 60 months, partly impaired", () => {
  const result = calculate(sample.inputs);
  expect(result).toEqual({ status: "calculated", ...sampleFigures, claims: sampleClaims });
  expect(sample.expected).toEqual(result);
});

it("the sample's two tables: capitalisation's 12 values and the impairment test's 6", () => {
  const result = calculate(sample.inputs);
  if (result.status !== "calculated") throw new Error("the sample is calculated");
  expect([
    [result.costsIncurredToObtain, result.costsIncurredToFulfil],
    [result.expensedToObtain, result.expensedToFulfil],
    [result.assetToObtain, result.assetToFulfil],
    [result.monthlyToObtain, result.monthlyToFulfil],
    [result.amortisedToObtain, result.amortisedToFulfil],
    [result.carryingToObtain, result.carryingToFulfil],
  ]).toEqual([
    ["145000.00", "410000.00"],
    ["25000.00", "50000.00"],
    ["120000.00", "360000.00"],
    ["2000.00", "6000.00"],
    ["24000.00", "72000.00"],
    ["96000.00", "288000.00"],
  ]);
  expect([
    result.carryingTotal,
    result.considerationLeft,
    result.costsToComeShown,
    result.difference,
    result.impairmentLoss,
    result.carryingAfter,
  ]).toEqual(["384000.00", "1000000.00", "700000.00", "300000.00", "84000.00", "300000.00"]);
});

it("the contrasts are exactly the task book's a–h, a′, b′, z, x1′, r1, r2 and w", () => {
  expect(Object.keys(contrasts)).toEqual("a a′ b b′ c d e f g h z x1′ r1 r2 w".split(" "));
});

it.each(Object.entries(contrasts))("%s: the full calculation and claims", (_, contrast) => {
  expect(calculate(contrast.inputs)).toEqual(contrast.expected);
});

it("a–h with the sample witness all eight claim combinations", () => {
  const witnesses = [sample, ..."abcdefgh".split("").map((name) => contrasts[name])];
  const pairs = witnesses.map((witness) => {
    const claims = witness?.expected.claims;
    return `${claims?.expedient}/${claims?.impairment}`;
  });
  expect([...new Set(pairs)].sort()).toEqual([
    "applied/full",
    "applied/none",
    "applied/nothingToTest",
    "applied/partial",
    "capitalised/full",
    "capitalised/none",
    "capitalised/nothingToTest",
    "capitalised/partial",
  ]);
});

it("the textbook's n1–n10 and x1, x1″ and x1‴ raise exactly their issues", () => {
  const codesOf = (inputs: Parameters<typeof calculate>[0]) => {
    const result = calculate(inputs);
    if (result.status === "fieldIssues") return result.issues.map((i) => `${i.field} ${i.code}`);
    return result.status === "invalid" ? result.issues.map((i) => i.code) : [];
  };
  for (const { inputs, issues } of [...fa47FieldErrors, ...fa47RuleBreaks])
    expect(codesOf(inputs)).toEqual(issues);
  expect(fa47RuleBreaks.map(({ inputs }) => codesOf(inputs))).toEqual([
    ["elapsed_exceeds_period"],
    ["elapsed_exceeds_period"],
    ["elapsed_exceeds_period"],
  ]);
});

it("an interpret round trip carries the whitelist and the claims, never the status", async () => {
  const { target, adapter } = await startInterpretFixture();
  const answer = await askInterpret(target, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "contractCosts", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(JSON.stringify(result)).toBe(JSON.stringify({ ...sampleFigures, claims: sampleClaims }));
});
