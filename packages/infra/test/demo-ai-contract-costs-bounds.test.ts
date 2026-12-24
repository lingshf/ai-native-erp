import {
  aiInterpretLimits,
  type ContractCostsClaimFigures,
  type ContractCostsClaims,
  type ContractCostsInput,
  contractCostsClaimText,
  contractCostsClaimValues,
  contractCostsFactsText,
  contractCostsFields,
  contractCostsMethodText,
  contractCostsTotalText,
} from "@erp/core/application";
import { fa47ContractCosts } from "@erp/core/textbook";
import { expect, it } from "vitest";
import { answer, answered, opening, principles } from "./support/contract-costs-demo.ts";
import { contractCostsResult } from "./support/demo-answer-cases-contract-costs.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";

// FAMA-96 (D1361) D990: all eight claim combinations (expedient × impairment) have a fixed witness
// and a search start; the task book's structural bounds (zh 515, zh + principles 686, en 720,
// en + principles 1,166 — 34 under the answer limit) are the longest answer with every
// placeholder at its widest, and every fixed answer is within them.
const { expedient, impairment } = contractCostsClaimValues;
const eight = expedient.flatMap((e) => impairment.map((i) => `${e}/${i}`)).sort();
const combinationOf = (input: ContractCostsInput) => {
  const { claims } = contractCostsResult(input);
  return `${claims.expedient}/${claims.impairment}`;
};
const bounds = { "zh+principles": 686, zh: 515, "en+principles": 1166, en: 720 };
const boundOf = (language: "zh" | "en", teaching: boolean) =>
  bounds[`${language}${teaching ? "+principles" : ""}` as keyof typeof bounds];

const { status: _, claims: __, ...sampleFigures } = fa47ContractCosts.expected;
/** Every placeholder at its widest: results 13, input amounts 12, months 3 characters. */
const widest = {
  ...Object.fromEntries(Object.keys(sampleFigures).map((key) => [key, "99,999,999.99"])),
  ...Object.fromEntries(contractCostsFields.map((field) => [field, "9,999,999.99"])),
  amortisationMonths: "120",
  elapsedMonths: "120",
} as ContractCostsClaimFigures;
/** The demo answer's structure filled with `widest`, for one claim combination. */
function widestAnswer(language: "zh" | "en", teaching: boolean, e: string, i: string) {
  const claims = { expedient: e, impairment: i } as ContractCostsClaims;
  const body = [
    opening[language],
    contractCostsFactsText(language, widest),
    contractCostsMethodText(language, widest),
    ...contractCostsClaimText(language, claims, widest),
    contractCostsTotalText(language, widest),
  ].join(language === "zh" ? "" : " ");
  return `${body}${teaching ? principles[language] : ""}`;
}

it("the eight claim combinations each have a fixed witness", () => {
  expect([...new Set(answered.map(([, input]) => combinationOf(input)))].sort()).toEqual(eight);
});

it("D990: the search's starts cover all eight claim combinations", () => {
  const entry = searchEntries.find(({ scope }) => scope === "contractCosts");
  if (!entry?.claim) throw new Error("contractCosts is not registered with its claims");
  const seen = startsOf(entry).map(({ inputs }) => combinationOf(inputs as ContractCostsInput));
  expect([...new Set(seen)].sort()).toEqual(eight);
});

it("D990: the structural bounds are the widest answer, capitalised/partial, 34 under", () => {
  for (const language of ["zh", "en"] as const)
    for (const teaching of [true, false]) {
      const lengths = eight.map((pair) => {
        const [e = "", i = ""] = pair.split("/");
        return widestAnswer(language, teaching, e, i).length;
      });
      expect(Math.max(...lengths)).toBe(boundOf(language, teaching));
      expect(lengths[eight.indexOf("capitalised/partial")]).toBe(boundOf(language, teaching));
    }
  expect(aiInterpretLimits.answer - bounds["en+principles"]).toBe(34);
});

it("D990: every fixed answer is within the task book's structural bounds", () => {
  for (const [, input] of answered)
    for (const language of ["zh", "en"] as const)
      for (const teaching of [true, false])
        expect(answer(language, input, teaching).length).toBeLessThanOrEqual(
          boundOf(language, teaching),
        );
});
