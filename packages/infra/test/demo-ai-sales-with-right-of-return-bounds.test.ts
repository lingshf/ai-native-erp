import {
  aiInterpretLimits,
  type SalesWithRightOfReturnInput,
  salesWithRightOfReturnClaimText,
  salesWithRightOfReturnClaimValues,
  salesWithRightOfReturnFactsText,
  salesWithRightOfReturnMethodText,
  salesWithRightOfReturnTotalText,
} from "@erp/core/application";
import { fa46SalesWithRightOfReturn } from "@erp/core/textbook";
import { expect, it } from "vitest";
import { salesWithRightOfReturnResult } from "./support/demo-answer-cases-sales-with-right-of-return.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";
import {
  answer,
  answered,
  opening,
  principles,
} from "./support/sales-with-right-of-return-demo.ts";

// FAMA-94 (D1352) D990: all nine claim combinations (reestimate × settlement) have a fixed witness
// and a search start; the task book's structural bounds (zh 512, zh + principles 637, en 797,
// en + principles 1,172 — 28 under the answer limit) are the longest answer with every placeholder
// at its widest, and every fixed answer is within them.
const { reestimate, settlement } = salesWithRightOfReturnClaimValues;
const nine = reestimate.flatMap((r) => settlement.map((s) => `${r}/${s}`)).sort();
const combinationOf = (input: SalesWithRightOfReturnInput) => {
  const { claims } = salesWithRightOfReturnResult(input);
  return `${claims.reestimate}/${claims.settlement}`;
};
const bounds = { "zh+principles": 637, zh: 512, "en+principles": 1172, en: 797 };
const boundOf = (language: "zh" | "en", teaching: boolean) =>
  bounds[`${language}${teaching ? "+principles" : ""}` as keyof typeof bounds];

type Figures = Parameters<typeof salesWithRightOfReturnFactsText>[1];
const { status: _, claims: __, ...sampleFigures } = fa46SalesWithRightOfReturn.expected;
/** Every placeholder at its widest: amounts 14, price and cost 8, rates 6, units 6 characters. */
const widest = {
  ...Object.fromEntries(Object.keys(sampleFigures).map((key) => [key, "999,999,999.99"])),
  quantitySold: "99,999",
  unitsReturned: "99,999",
  unitPrice: "9,999.99",
  unitCost: "9,999.99",
  expectedReturnRate: "100.00",
  revisedReturnRate: "100.00",
} as Figures;
/** The demo answer's structure filled with `widest`, for one claim combination. */
function widestAnswer(language: "zh" | "en", teaching: boolean, r: string, s: string) {
  const claims = { reestimate: r, settlement: s } as Parameters<
    typeof salesWithRightOfReturnClaimText
  >[1];
  const body = [
    opening[language],
    salesWithRightOfReturnFactsText(language, widest),
    salesWithRightOfReturnMethodText(language, widest),
    ...salesWithRightOfReturnClaimText(language, claims, widest),
    salesWithRightOfReturnTotalText(language, widest),
  ].join(language === "zh" ? "" : " ");
  return `${body}${teaching ? principles[language] : ""}`;
}

it("the nine claim combinations each have a fixed witness", () => {
  expect([...new Set(answered.map(([, input]) => combinationOf(input)))].sort()).toEqual(nine);
});

it("D990: the search's starts cover all nine claim combinations", () => {
  const entry = searchEntries.find(({ scope }) => scope === "salesWithRightOfReturn");
  if (!entry?.claim) throw new Error("salesWithRightOfReturn is not registered with its claims");
  const seen = startsOf(entry).map(({ inputs }) =>
    combinationOf(inputs as SalesWithRightOfReturnInput),
  );
  expect([...new Set(seen)].sort()).toEqual(nine);
});

it("D990: the structural bounds are the widest answer, lower/more, 28 under the limit", () => {
  for (const language of ["zh", "en"] as const)
    for (const teaching of [true, false]) {
      const lengths = nine.map((pair) => {
        const [r = "", s = ""] = pair.split("/");
        return widestAnswer(language, teaching, r, s).length;
      });
      expect(Math.max(...lengths)).toBe(boundOf(language, teaching));
      expect(lengths[nine.indexOf("lower/more")]).toBe(boundOf(language, teaching));
    }
  expect(aiInterpretLimits.answer - bounds["en+principles"]).toBe(28);
});

it("D990: every fixed answer is within the task book's structural bounds", () => {
  for (const [, input] of answered)
    for (const language of ["zh", "en"] as const)
      for (const teaching of [true, false])
        expect(answer(language, input, teaching).length).toBeLessThanOrEqual(
          boundOf(language, teaching),
        );
});
