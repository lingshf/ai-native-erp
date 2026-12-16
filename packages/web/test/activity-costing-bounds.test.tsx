// FAMA-15 (D923 AC3): each field's limits on the activity-based costing page, N calculated and N+1
// shown beside its row, read out by role="alert", with no result and the ✦ button disabled.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { activityCostingZh as zh } from "../src/management/activity-costing-labels.ts";
import { preferenceStorageKey } from "../src/ui/index.ts";
import { serve } from "./cvp-stub.ts";

beforeEach(() => {
  window.history.replaceState(null, "", "/#/management/activity-costing?sample=MA-7");
  window.localStorage.setItem(
    preferenceStorageKey,
    JSON.stringify({ language: "zh", theme: "red", teaching: false }),
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const issue = (code: "invalid_name" | "invalid_decimal" | "too_large" | "not_positive") =>
  zh[`activityCosting.issue.${code}`];
const name40 = "名".repeat(40);
const boundaries: readonly [string, string, string, string][] = [
  ["A（标准款）：产品", name40, `${name40}名`, issue("invalid_name")],
  ["A（标准款）：产量", "0.000001", "0", issue("not_positive")],
  ["A（标准款）：产量", "1000000000", "1000000000.000001", issue("too_large")],
  ["A（标准款）：产量", "1.123456", "1.1234567", issue("invalid_decimal")],
  ["A（标准款）：单位直接成本", "1000000000000", "1000000000000.01", issue("too_large")],
  ["A（标准款）：单位直接成本", "0", "-1", issue("invalid_decimal")],
  ["A（标准款）：单位直接成本", "70.25", "70.255", issue("invalid_decimal")],
  ["A（标准款）：直接人工工时", "0", "-1", issue("invalid_decimal")],
  ["A（标准款）：直接人工工时", "1000000000", "1000000000.000001", issue("too_large")],
  ["生产准备：作业", name40, `${name40}名`, issue("invalid_name")],
  ["生产准备：成本动因", name40, `${name40}名`, issue("invalid_name")],
  [
    "生产准备：成本动因",
    ` ${"名".repeat(39)}`.padEnd(80),
    ` ${"名".repeat(39)}`.padEnd(81),
    issue("invalid_name"),
  ],
  ["生产准备：作业成本", "1000000000000", "1000000000000.01", issue("too_large")],
  ["生产准备：作业成本", "0", "-0.01", issue("invalid_decimal")],
  ["生产准备：A（标准款）动因量", "0", "-1", issue("invalid_decimal")],
  ["生产准备：A（标准款）动因量", "10.123456", "10.1234567", issue("invalid_decimal")],
  ["生产准备：A（标准款）动因量", "1000000000", "1000000000.000001", issue("too_large")],
];
const compareTable = () =>
  screen.queryByRole("table", { name: zh["activityCosting.compareTable"] });
const explain = () =>
  screen.getByRole("button", { name: `✦ ${zh["activityCosting.explain"]}` }) as HTMLButtonElement;

describe("activity-based costing field limits (FAMA-15)", () => {
  it.each(boundaries)(
    "%s: %s is calculated, %s shows its issue beside the row",
    async (label, valid, invalid, text) => {
      serve();
      render(<App />);
      // The element is kept: a row's labels follow its name, which some cases change.
      const field = (await screen.findByLabelText(label)) as HTMLInputElement;
      fireEvent.change(field, { target: { value: valid } });
      expect(compareTable()).toBeTruthy();
      expect(field.getAttribute("aria-invalid")).toBeNull();
      expect(explain().getAttribute("aria-disabled")).toBeNull();
      fireEvent.change(field, { target: { value: invalid } });
      expect(compareTable()).toBeNull();
      expect(field.getAttribute("aria-invalid")).toBe("true");
      const alert = screen.getByRole("alert");
      expect(alert.id).toBe(field.getAttribute("aria-describedby"));
      expect(alert.textContent).toBe(text);
      expect(explain().getAttribute("aria-disabled")).toBe("true");
    },
  );

  it("refuses a product or activity name already in its table", async () => {
    serve();
    render(<App />);
    for (const [label, name] of [
      ["B（定制款）：产品", "A（标准款）"],
      ["质量检验：作业", " 生产准备 "],
    ] as const) {
      const field = (await screen.findByLabelText(label)) as HTMLInputElement;
      const before = field.value;
      fireEvent.change(field, { target: { value: name } });
      expect(compareTable()).toBeNull();
      expect(screen.getByRole("alert").textContent).toBe(
        zh["activityCosting.issue.duplicate_name"],
      );
      fireEvent.change(field, { target: { value: before } });
      expect(compareTable()).toBeTruthy();
    }
  });
});
