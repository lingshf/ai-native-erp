import { expect, it } from "vitest";
import { insightCategories } from "../src/contracts/insights.ts";
import {
  defaultInsightMonth,
  insightCategoryOrder,
  insightHref,
} from "../src/application/insights.ts";

it("keeps the contract's categories in the service's display order", () => {
  expect(insightCategories).toEqual(insightCategoryOrder);
});

it("defaults to the earliest open month, else the latest month, else none", () => {
  const period = (month: string, status: "open" | "frozen" | "closed") => ({ month, status });
  expect(
    defaultInsightMonth([
      period("2026-03", "open"),
      period("2026-01", "closed"),
      period("2026-02", "open"),
    ]),
  ).toBe("2026-02");
  expect(defaultInsightMonth([period("2026-02", "closed"), period("2026-03", "frozen")])).toBe(
    "2026-03",
  );
  expect(defaultInsightMonth([])).toBeNull();
});

it("encodes link parameters", () => {
  expect(insightHref("/trade-reports", { company: "A&B", month: "2026-01" })).toBe(
    "/trade-reports?company=A%26B&month=2026-01",
  );
});
