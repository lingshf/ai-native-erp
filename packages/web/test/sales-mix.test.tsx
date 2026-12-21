// FAMA-53 (D1174): the sales-mix page — MA-22's deep link with its figures, what the page
// discloses, the field rules (case 10 and the bounds of F and T) with no stale result, and the
// English page. The claim notes are in -claims, the three state-changing operations in -keys, the
// ✦ state table in -state and the async events in -races and -loading.
import { salesMixInputSchema } from "@erp/core/contracts/sales-mix-schema";
import { ma22FieldErrors, ma22Inputs } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { salesMixEn as en } from "../src/sales-mix/sales-mix-labels-en.ts";
import { salesMixZh as zh } from "../src/sales-mix/sales-mix-labels.ts";
import {
  breakEvenRevenue,
  column,
  explain,
  expectNoResult,
  field,
  figure,
  fill,
  issueOf,
  open,
  openAndSend,
  sentBodies,
  shown,
  type Text,
  type,
  usable,
} from "./sales-mix-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const unitRange = "须在 0.00 到 999,999.99 之间。";
const mixRange = "须在 1 到 999 之间。";
const amountRange = "须在 0.00 到 999,999,999.99 之间。";

describe("FAMA-53 sales-mix page", () => {
  it("opens MA-22 from ?sample=MA-22: W 245.00, break-even 600.00 and 414,000.00", async () => {
    await open("?sample=MA-22");
    expect(column(zh["sm.figure.margin"])).toEqual(["40.00", "30.00", "15.00"]);
    expect(column(zh["sm.figure.breakEvenUnits"])).toEqual(["1,200.00", "1,800.00", "3,000.00"]);
    expect(column(zh["sm.figure.targetUnits"])).toEqual(["1,600.00", "2,400.00", "4,000.00"]);
    expect(figure(zh["sm.figure.compositeMargin"])).toBe("245.00");
    expect(figure(zh["sm.figure.compositePrice"])).toBe("690.00");
    expect(figure(zh["sm.figure.ratio"])).toBe("35.51%");
    expect(figure(zh["sm.figure.breakEvenComposite"])).toBe("600.00");
    expect(breakEvenRevenue()).toBe("414,000.00");
    expect(figure(zh["sm.figure.targetComposite"])).toBe("800.00");
    expect(figure(zh["sm.figure.targetRevenue"])).toBe("552,000.00");
    await vi.waitFor(() => expect(window.location.hash).toBe("#/management/sales-mix"));
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=MA-22", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.salesMix;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["sm.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["sm.privacy"])).toBeTruthy();
  });

  it("10: a price of three places and mixes of 0 and 1,000 are marked in red", async () => {
    await open("?sample=MA-22");
    fill(ma22FieldErrors);
    expect(issueOf("products.0.price")).toBe(zh["sm.issue.amount"]);
    expect(issueOf("products.1.mix")).toBe(mixRange);
    expect(issueOf("products.2.mix")).toBe(mixRange);
    expect(field("products.0.variableCost").getAttribute("aria-invalid")).toBeNull();
    expect(field("products.1.mix").getAttribute("aria-invalid")).toBe("true");
    expect(
      field("products.0.price").closest(".sm-field")?.querySelector(".ui-error-text"),
    ).toBeTruthy();
    expectNoResult();
  });

  it("a price, a cost, F and T out of range say their bounds; a mix of 1.5 is not whole", async () => {
    await open("?sample=MA-22");
    type(field("products.0.price"), "1000000.00");
    expect(issueOf("products.0.price")).toBe(unitRange);
    type(field("products.1.variableCost"), "-1");
    expect(issueOf("products.1.variableCost")).toBe(unitRange);
    type(field("products.2.mix"), "1.5");
    expect(issueOf("products.2.mix")).toBe(zh["sm.issue.whole"]);
    type(field("fixedCosts"), "1000000000");
    expect(issueOf("fixedCosts")).toBe(amountRange);
    type(field("targetProfit"), "1000000000");
    expect(issueOf("targetProfit")).toBe(amountRange);
    expectNoResult();
  });

  it("a blank field is not marked; it only hides the result until filled", async () => {
    await open("?sample=MA-22");
    type(field("products.1.price"), "");
    expect(field("products.1.price").getAttribute("aria-invalid")).toBeNull();
    expect(breakEvenRevenue()).toBeUndefined();
    expect(explain().title).toBe(zh["sm.incomplete"]);
    type(field("products.1.price"), "80");
    expect(breakEvenRevenue()).toBe("414,000.00");
  });

  it("an empty page asks for every input and shows no result", async () => {
    await open();
    expect(figure(zh["sm.figure.compositeMargin"])).toBeUndefined();
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["sm.incomplete"]);
  });

  it("a price typed as 100 is sent as typed, and the server's schema accepts it", async () => {
    const fetcher = await open("?sample=MA-22");
    type(field("products.0.price"), "100");
    expect(breakEvenRevenue()).toBe("414,000.00");
    expect(usable()).toBe(true);
    await openAndSend(fetcher);
    const [first, ...rest] = ma22Inputs.products;
    const input = { ...ma22Inputs, products: [{ ...first, price: "100" }, ...rest] };
    expect(sentBodies(fetcher)[0]?.scope).toEqual({ kind: "salesMix", input });
    expect(salesMixInputSchema.safeParse(input).success).toBe(true);
  });

  it("speaks English with the same figures and claim wording", async () => {
    await open("?sample=MA-22", [], en);
    expect(screen.getByRole("heading", { name: en["sm.results"], level: 3 })).toBeTruthy();
    expect(figure(en["sm.figure.compositeMargin"])).toBe("245.00");
    expect(figure(en["sm.figure.breakEvenRevenue"])).toBe("414,000.00");
    expect(shown()).toContain(
      "With the sales mix 2 : 3 : 5, break-even is 600.00 mix units and revenue of 414,000.00",
    );
    type(field("products.0.mix"), "0");
    expect(issueOf("products.0.mix")).toBe("Must be between 1 and 999.");
  });
});
