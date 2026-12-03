import { expect, it } from "vitest";
import { closeChecklist } from "@erp/core/domain";

// AI-09 AC1 (D867): fixed order, deep links, and only the blockers above zero.
it("lists prior periods, drafts then queue with their links", () => {
  const state = { priorPeriods: 2, drafts: 3, queue: 1, earliestPrior: "2025-11" };
  expect(closeChecklist(state, "M&N")).toEqual([
    {
      key: "priorPeriods",
      count: 2,
      earliestPrior: "2025-11",
      href: "/period-close?company=M%26N&month=2025-11",
    },
    { key: "drafts", count: 3, href: "/journals?company=M%26N" },
    { key: "queue", count: 1, href: "/events?company=M%26N&view=queue" },
  ]);
});

it("drops zero rows and is empty when nothing blocks", () => {
  const queueOnly = { priorPeriods: 0, drafts: 0, queue: 4, earliestPrior: null };
  expect(closeChecklist(queueOnly, "M").map((item) => item.key)).toEqual(["queue"]);
  const clear = { priorPeriods: 0, drafts: 0, queue: 0, earliestPrior: null };
  expect(closeChecklist(clear, "M")).toEqual([]);
});

it("refuses prior periods counted without their earliest month", () => {
  const broken = { priorPeriods: 1, drafts: 0, queue: 0, earliestPrior: null };
  expect(() => closeChecklist(broken, "M")).toThrow(TypeError);
});
