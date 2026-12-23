// FAMA-29 (D1031): the job order costing page (MA-15), calculated in the browser; only the AI
// interpretation calls the API, with the inputs alone.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type JobCostingContrast, ma15Contrasts, ma15JobCosting as ma15 } from "@erp/core/textbook";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { jobCostingEn as en } from "../src/management/job-costing-labels-en.ts";
import { jobCostingZh as zh } from "../src/management/job-costing-labels.ts";
import { ma15Inputs } from "../src/management/use-job-costing.ts";
import { prefer } from "./bank-reconciliation-support.ts";
import { bodies, serve } from "./cvp-stub.ts";
import {
  addButton,
  at,
  cell,
  costSheets,
  expectedPage,
  explain,
  fill,
  rows,
  table,
  type Text,
  whole,
} from "./job-costing-support.ts";

beforeEach(() => at("?sample=MA-15"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const effectIcon = { under: "▲", over: "▼", zero: "=" } as const;

/** Every table cell, the rate line, the cost-flow sum and the difference block. */
async function expectPage(t: Text, language: "zh" | "en", scenario: JobCostingContrast) {
  const shown = expectedPage(t, language, scenario);
  expect(rows(await costSheets(t))).toEqual(shown.sheets);
  expect(rows(table(t, "flowTable"))).toEqual(shown.flow);
  expect(screen.getByText(shown.flowSum)).toBeTruthy();
  expect(screen.getByText(shown.rate)).toBeTruthy();
  expect(screen.getByText(t["jobCosting.rateNote"])).toBeTruthy();
  expect(document.querySelector(".job-costing-effect")?.textContent).toBe(
    `${effectIcon[scenario.expected.differenceEffect]} ${shown.effect}`,
  );
  expect(screen.getByText(shown.difference)).toBeTruthy();
}

describe("job-costing page: results (FAMA-29)", () => {
  it("keeps the page's MA-15 sample equal to the textbook's", () => {
    expect(ma15Inputs).toEqual(ma15.inputs);
  });

  it("opens ?sample=MA-15 after process costing, every figure equal to the JSON, reading nothing", async () => {
    const fetcher = serve();
    prefer("zh", true, "red");
    render(<App />);
    const group = await screen.findByRole("group", { name: "管理会计" });
    const links = within(group).getAllByRole("link");
    const index = links.findIndex((link) => link.textContent === "分批法");
    expect(links[index]?.getAttribute("href")).toBe("#/management/job-costing");
    expect(links[index - 1]?.getAttribute("href")).toBe("#/management/process-costing");
    await expectPage(zh, "zh", ma15);
    expect(rows(table(zh, "compareTable"))).toEqual(
      (["object", "industry", "wip"] as const).map((key) => [
        zh[`jobCosting.compare.${key}`],
        zh[`jobCosting.compare.${key}.jobOrder`],
        zh[`jobCosting.compare.${key}.process`],
      ]),
    );
    for (const key of ["description", "noJournal", "exactNote", "principlesCompare"] as const)
      expect(screen.getByText(zh[`jobCosting.${key}`])).toBeTruthy();
    // FLAKE-16: the sample is the first state; the address is cleaned by a later effect.
    await vi.waitFor(() => expect(window.location.hash).toBe("#/management/job-costing"));
    const paths = fetcher.mock.calls.map(([url]) => new URL(String(url), "http://x").pathname);
    expect(
      paths.filter((path) => !["/api/v1/companies", "/api/v1/ai/status"].includes(path)),
    ).toEqual([]);
  });

  it("shows English in the green theme and lets AI interpret only the inputs", async () => {
    const fetcher = serve();
    prefer("en", false, "green");
    render(<App />);
    await expectPage(en, "en", ma15);
    expect(screen.queryByRole("heading", { name: en["jobCosting.principlesTitle"] })).toBeNull();
    fireEvent.click(explain(en));
    expect(await screen.findByText(interpretLabels.en.scopes.jobCosting.summary)).toBeTruthy();
    fireEvent.click(
      await screen.findByRole("button", { name: `✦ ${interpretLabels.en.demoSend}` }),
    );
    await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(1));
    const [sent] = bodies(fetcher, "/api/v1/ai/interpret") as [{ month: string }];
    expect(sent).toEqual({
      company: "DEFAULT",
      month: sent.month,
      scope: { kind: "jobCosting", inputs: ma15.inputs },
      teaching: false,
      language: "en",
    });
  });
});

describe("job-costing page: the contrasts (FAMA-29)", () => {
  it.each(["overApplied", "exactlyApplied", "allInProcess", "exactRate", "halfCent"] as const)(
    "shows the %s contrast cell by cell",
    async (name) => {
      serve();
      prefer("zh", false, "red");
      render(<App />);
      await costSheets(zh);
      fill(zh, ma15Contrasts[name].inputs);
      await expectPage(zh, "zh", ma15Contrasts[name]);
      expect(explain(zh).getAttribute("aria-disabled")).toBeNull();
    },
  );
});

describe("job-costing page: the rate beside the budget (FAMA-29)", () => {
  const rateText = (rate: string) => zh["jobCosting.rate"].replace("{rate}", rate);

  // AC11 QA: on a blank page, 480000.00 and 16000.00 alone must show 30.0000.
  it.each([
    ["sample", ma15],
    ["exactRate", ma15Contrasts.exactRate],
  ])(
    "shows the %s rate from the two budget fields alone, before any job is entered",
    async (_, c) => {
      at("");
      serve();
      prefer("zh", false, "red");
      render(<App />);
      expect(await screen.findByText(zh["jobCosting.rateWaiting"])).toBeTruthy();
      const { budgetedOverhead, budgetedLabourHours } = c.inputs;
      fireEvent.change(whole(zh, "budgetedOverhead"), { target: { value: budgetedOverhead } });
      expect(screen.getByText(zh["jobCosting.rateWaiting"])).toBeTruthy();
      fireEvent.change(whole(zh, "budgetedLabourHours"), {
        target: { value: budgetedLabourHours },
      });
      expect(screen.getByText(rateText(c.expected.predeterminedRate))).toBeTruthy();
      expect(table(zh, "costTable")).toBeNull();
      fireEvent.change(whole(zh, "budgetedLabourHours"), { target: { value: "0" } });
      expect(screen.getByText(zh["jobCosting.rateWaiting"])).toBeTruthy();
    },
  );

  it("keeps the rate when the actual overhead or a new blank job holds the results back", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await costSheets(zh);
    fireEvent.change(whole(zh, "actualOverhead"), { target: { value: "abc" } });
    fireEvent.click(addButton(zh));
    expect(table(zh, "costTable")).toBeNull();
    expect(screen.getByText(rateText("30.0000"))).toBeTruthy();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
  });
});

describe("job-costing page: inputs and labels (FAMA-29)", () => {
  it("puts a fractional unit count's error in its own cell and hides the results", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await costSheets(zh);
    const units = cell(zh, 2, "units");
    fireEvent.change(units, { target: { value: "1.5" } });
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toBe(zh["jobCosting.issue.invalid_integer"]);
    expect(units.getAttribute("aria-describedby")?.split(" ")).toContain(alert.id);
    expect(units.getAttribute("aria-invalid")).toBe("true");
    expect(units.closest("tr")?.contains(alert)).toBe(true);
    expect(table(zh, "costTable")).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
    expect(document.getElementById("job-costing-blocked")?.textContent).toBe(
      `${zh["jobCosting.incomplete"]} ${zh["jobCosting.explainBlocked"]}`,
    );
  });

  it("has the same keys in both languages and an interpret label for the scope", () => {
    expect(Object.keys(zh).sort()).toEqual(Object.keys(en).sort());
    for (const language of ["zh", "en"] as const)
      expect(interpretLabels[language].scopes.jobCosting.detail).toBeTruthy();
  });
});
