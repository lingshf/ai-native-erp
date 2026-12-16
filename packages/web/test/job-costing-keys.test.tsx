// FAMA-29 (D1031 AC3): the job-costing page by keyboard alone, the five-job limit, and every
// field's bound N passing and N+1 refused on the page — the same rule the unit tests hold.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type JobCostingWholeField, jobCostingWholeFields } from "@erp/core/contracts/job-costing";
import { ma15JobCosting as ma15 } from "@erp/core/textbook";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { jobCostingEn as en } from "../src/management/job-costing-labels-en.ts";
import { jobCostingZh as zh } from "../src/management/job-costing-labels.ts";
import {
  type BlockedExplain,
  expectActivationIgnored,
  expectBlockedAndDescribed,
  expectPanelClosesWhenBlocked,
  type Language,
} from "./asset-interpret-blocked-support.ts";
import { prefer, press, tabTo, type } from "./bank-reconciliation-support.ts";
import { bodies, serve } from "./cvp-stub.ts";
import {
  addButton,
  at,
  cell,
  cellName,
  costSheets,
  explain,
  removeName,
  type Text,
  table,
  whole,
} from "./job-costing-support.ts";

beforeEach(() => at("?sample=MA-15"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const adjusted = () => document.querySelector(".job-costing-effect + p")?.textContent ?? "";

describe("job costing by keyboard (FAMA-29)", () => {
  it("Tabs to a field, types, adds and removes a job, and opens ✦ with Enter", async () => {
    const fetcher = serve();
    prefer("zh", false, "red");
    render(<App />);
    await costSheets(zh);
    tabTo(zh["jobCosting.field.actualOverhead"]);
    type("58000.00");
    expect(adjusted()).toContain("96,500.00");
    tabTo(zh["jobCosting.addRow"]);
    press("Enter");
    expect(document.activeElement).toBe(cell(zh, 4, "status"));
    expect(table(zh, "costTable")).toBeNull();
    tabTo(removeName(zh, 4));
    press("Enter");
    expect(document.activeElement).toBe(addButton(zh));
    expect(adjusted()).toContain("96,500.00");
    tabTo(`✦ ${zh["jobCosting.explain"]}`);
    press("Enter");
    expect(await screen.findByText(interpretLabels.zh.scopes.jobCosting.summary)).toBeTruthy();
    await screen.findByRole("button", { name: `✦ ${interpretLabels.zh.demoSend}` });
    tabTo(`✦ ${interpretLabels.zh.demoSend}`);
    press("Enter");
    await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(1));
    const [sent] = bodies(fetcher, "/api/v1/ai/interpret") as [{ scope: unknown }];
    expect(sent.scope).toEqual({
      kind: "jobCosting",
      inputs: { ...ma15.inputs, actualOverhead: "58000.00" },
    });
    const panel = () => screen.queryByRole("complementary", { name: interpretLabels.zh.title });
    await vi.waitFor(() => expect(panel()).toBeTruthy());
    fireEvent.keyDown(panel() as HTMLElement, { key: "Escape" });
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain(zh));
  });

  it("stops adding at 5 jobs and says so", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await costSheets(zh);
    fireEvent.click(addButton(zh));
    fireEvent.click(addButton(zh));
    expect(screen.getByLabelText(cellName(zh, 5, "status"))).toBeTruthy();
    expect(addButton(zh).disabled).toBe(true);
    expect(screen.getByText(zh["jobCosting.maxRows"])).toBeTruthy();
  });

  it("asks for at least one job once every row is removed", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await costSheets(zh);
    for (let row = 3; row >= 1; row -= 1)
      fireEvent.click(screen.getByRole("button", { name: removeName(zh, row) }));
    expect(screen.getByRole("alert").textContent).toBe(zh["jobCosting.issue.jobs_out_of_range"]);
    expect(table(zh, "costTable")).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
  });
});

const tooLarge = (limit: string) => zh["jobCosting.issue.too_large"].replace("{limit}", limit);
const amountMax = tooLarge("999,999,999.99");
const negative = zh["jobCosting.issue.too_small"];

const isWholeField = (key: string): key is JobCostingWholeField =>
  (jobCostingWholeFields as readonly string[]).includes(key);

/** [field, the bound N, N+1, the message N+1 gets]; every field appears. */
const bounds = [
  ["budgetedOverhead", "999999999.99", "1000000000.00", amountMax],
  ["budgetedOverhead", "0", "-0.01", negative],
  ["budgetedLabourHours", "0.01", "0.00", zh["jobCosting.issue.too_small_hours"]],
  ["budgetedLabourHours", "999999999.99", "1000000000.00", amountMax],
  ["actualOverhead", "0", "-0.01", negative],
  ["actualOverhead", "1.23", "1.234", zh["jobCosting.issue.invalid_decimal"]],
  ["units", "1", "0", zh["jobCosting.issue.too_small_units"]],
  ["units", "1000000000", "1000000001", tooLarge("1,000,000,000")],
  ["directMaterials", "999999999.99", "1000000000.00", amountMax],
  ["directLabour", "0", "-0.01", negative],
  ["labourHours", "999999999.99", "1000000000.00", amountMax],
] as const;

describe("job costing field bounds (FAMA-29)", () => {
  it.each(bounds)("%s takes %s and refuses %s", async (key, n, over, message) => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await costSheets(zh);
    const input = isWholeField(key) ? whole(zh, key) : cell(zh, 2, key);
    input.focus();
    type(n);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(await costSheets(zh)).toBeTruthy();
    type(over);
    expect(screen.getByRole("alert").textContent).toBe(message);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(table(zh, "costTable")).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
  });

  it("shows no result while a job has no status chosen", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await costSheets(zh);
    fireEvent.change(cell(zh, 1, "status"), { target: { value: "" } });
    expect(table(zh, "costTable")).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
  });
});

const blockedExplain = (language: Language, t: Text): BlockedExplain => ({
  language,
  label: t["jobCosting.explain"],
  reasonId: "job-costing-blocked",
  reason: `${t["jobCosting.incomplete"]} ${t["jobCosting.explainBlocked"]}`,
});

describe.each([
  ["zh", zh],
  ["en", en],
] as const)("job costing's blocked ✦ in %s (UI-18)", (language, t) => {
  it("is reached by Tab, described by its reason, and ignores Enter and click", async () => {
    at("");
    serve();
    prefer(language, false, "red");
    render(<App />);
    await screen.findByRole("button", { name: t["jobCosting.sample"] });
    const page = blockedExplain(language, t);
    expectActivationIgnored(page, expectBlockedAndDescribed(page));
  });

  it("gives the same reason when a field is out of range", async () => {
    serve();
    prefer(language, false, "red");
    render(<App />);
    await costSheets(t);
    fireEvent.change(whole(t, "actualOverhead"), { target: { value: "-0.01" } });
    expect(screen.getByRole("alert")).toBeTruthy();
    expectBlockedAndDescribed(blockedExplain(language, t));
  });

  it("closes the open panel when an input is cleared", async () => {
    serve();
    prefer(language, false, "red");
    render(<App />);
    await costSheets(t);
    await expectPanelClosesWhenBlocked(blockedExplain(language, t), () =>
      fireEvent.change(whole(t, "actualOverhead"), { target: { value: "" } }),
    );
  });
});
