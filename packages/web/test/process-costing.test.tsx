// FAMA-17 (D937, D940 ①): the process costing page (MA-8), calculated in the browser; only the AI
// interpretation calls the API, with the nine inputs alone.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  type ProcessCostingIssueCode,
  processCostingFields,
} from "@erp/core/contracts/process-costing";
import { ma8NoUnitsCompleted, ma8ProcessCosting } from "@erp/core/textbook";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import {
  processCostingEn as en,
  processCostingZh as zh,
} from "../src/management/process-costing-labels.ts";
import { ma8Inputs } from "../src/management/use-process-costing.ts";
import { prefer } from "./bank-reconciliation-support.ts";
import { bodies, serve } from "./cvp-stub.ts";
import {
  at,
  cells,
  expectedCells,
  explain,
  field,
  fill,
  noTable,
  table,
} from "./process-costing-support.ts";

beforeEach(() => at("?sample=MA-8"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const { expected } = ma8ProcessCosting;

describe("process costing page: results (FAMA-17)", () => {
  it("keeps the page's MA-8 sample equal to the textbook's", () => {
    expect(ma8Inputs).toEqual(ma8ProcessCosting.inputs);
  });

  it("opens ?sample=MA-8 with every cell equal to the interpret JSON, reading nothing", async () => {
    const fetcher = serve();
    prefer("zh", true, "red");
    render(<App />);
    const group = await screen.findByRole("group", { name: "管理会计" });
    expect(
      within(group).getByRole("link", { name: "分步法（约当产量）" }).getAttribute("href"),
    ).toBe("#/management/process-costing");
    expect(cells(await table(zh))).toEqual(expectedCells(zh, "zh", expected));
    expect(cells(await table(zh))[3]?.slice(1, 3)).toEqual(["49.00", "48.53"]);
    expect(cells(await table(zh))[1]?.[2]).toBe("26.00 / 25.00 / 51.00");
    expect(screen.getByText("月末在产品数量：300")).toBeTruthy();
    const parts = within(await table(zh)).getByRole("list");
    expect(
      within(parts)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual([
      "月初在产品成本 5,480.00",
      "月初在产品续做加工 2,500.00",
      "本月投产并完工 35,700.00",
    ]);
    for (const key of ["noJournal", "assumptions", "rounding", "principles"] as const)
      expect(screen.getByText(zh[`processCosting.${key}`])).toBeTruthy();
    expect(screen.getByRole("heading", { name: "会计原理" })).toBeTruthy();
    // FLAKE-16: the sample is the first state; the address is cleaned by a later effect.
    await vi.waitFor(() => expect(window.location.hash).toBe("#/management/process-costing"));
    const paths = fetcher.mock.calls.map(([url]) => new URL(String(url), "http://x").pathname);
    expect(
      paths.filter((path) => !["/api/v1/companies", "/api/v1/ai/status"].includes(path)),
    ).toEqual([]);
  });

  it("shows English in the green theme and lets AI interpret only the inputs", async () => {
    const fetcher = serve();
    prefer("en", false, "green");
    render(<App />);
    expect(cells(await table(en))).toEqual(expectedCells(en, "en", expected));
    expect(
      screen.queryByRole("heading", { name: en["processCosting.principlesTitle"] }),
    ).toBeNull();
    fireEvent.click(explain(en));
    expect(await screen.findByText(interpretLabels.en.scopes.processCosting.summary)).toBeTruthy();
    fireEvent.click(
      await screen.findByRole("button", { name: `✦ ${interpretLabels.en.demoSend}` }),
    );
    await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(1));
    const [sent] = bodies(fetcher, "/api/v1/ai/interpret") as [{ month: string }];
    expect(sent).toEqual({
      company: "DEFAULT",
      month: sent.month,
      scope: { kind: "processCosting", inputs: ma8ProcessCosting.inputs },
      teaching: false,
      language: "en",
    });
  });
});

describe("process costing page: a method that does not apply (FAMA-17)", () => {
  it("says why FIFO does not apply instead of showing 0, and still lets AI interpret", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await table(zh);
    fireEvent.change(field(zh, "unitsCompleted"), { target: { value: "150" } });
    const rows = cells(await table(zh));
    for (const row of rows)
      expect(row[2]).toBe(zh["processCosting.notApplicable.openingNotCompleted"]);
    expect(rows.map((row) => row[3])).toEqual([
      "—",
      "—",
      zh["processCosting.notApplicable.fifoNotApplicable"],
      "—",
      zh["processCosting.notApplicable.fifoNotApplicable"],
    ]);
    expect(rows[2]?.[1]).toBe("10,192.11");
    expect(explain(zh).getAttribute("aria-disabled")).toBeNull();
  });

  it("shows no units completed in words, never 0.00, with every other cell as calculated", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await table(zh);
    fill(zh, ma8NoUnitsCompleted.inputs);
    const rows = cells(await table(zh));
    expect(rows).toEqual(expectedCells(zh, "zh", ma8NoUnitsCompleted.expected, ["same", "same"]));
    expect(rows[3]?.slice(1, 3)).toEqual(["本月无完工产品，不适用", "本月无完工产品，不适用"]);
  });
});

describe("process costing page: inputs and errors (FAMA-17)", () => {
  it.each([
    ["unitsCompleted", "1201", "completed_exceeds_available"],
    ["openingUnits", "0", "opening_cost_without_units"],
    ["openingCompletion", "100.01", "too_large"],
  ] as const)(
    "puts %s's error beside it, hides the table and blocks ✦",
    async (key, value, code) => {
      serve();
      prefer("zh", false, "red");
      render(<App />);
      await table(zh);
      const input = field(zh, key);
      fireEvent.change(input, { target: { value } });
      const alert = screen.getByRole("alert");
      expect(alert.textContent).toBe(zh[`processCosting.issue.${code}`]);
      expect(input.getAttribute("aria-describedby")).toBe(alert.id);
      expect(input.getAttribute("aria-invalid")).toBe("true");
      expect(input.parentElement?.contains(alert)).toBe(true);
      expect(noTable(zh)).toBeNull();
      expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
      expect(
        screen.getByRole("button", {
          name: `✦ ${zh["processCosting.explain"]}`,
          description: `${zh["processCosting.incomplete"]} ${zh["processCosting.explainBlocked"]}`,
        }),
      ).toBe(explain(zh));
    },
  );

  it("says once which equivalent units are zero when nothing could carry the cost", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await table(zh);
    fill(zh, { ...ma8NoUnitsCompleted.inputs, endingCompletion: "0" });
    expect(screen.getByRole("alert").textContent).toBe("加工约当产量为 0，无法计算单位成本。");
    expect(noTable(zh)).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
  });

  it("starts empty without errors and fills MA-8 from the button", async () => {
    at("");
    serve();
    prefer("zh", false, "red");
    render(<App />);
    const sample = await screen.findByRole("button", { name: zh["processCosting.sample"] });
    expect(noTable(zh)).toBeNull();
    expect(document.querySelectorAll("[aria-invalid]")).toHaveLength(0);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(sample);
    expect(cells(await table(zh))).toEqual(expectedCells(zh, "zh", expected));
  });
});

describe("process costing page: labels (FAMA-17)", () => {
  it("has a label for every field, issue and reason in both languages", () => {
    expect(Object.keys(zh).sort()).toEqual(Object.keys(en).sort());
    const codes: ProcessCostingIssueCode[] = [
      "invalid_decimal",
      "too_large",
      "completed_exceeds_available",
      "opening_cost_without_units",
      "zero_equivalent_units",
    ];
    const reasons = [
      "openingNotCompleted",
      "zeroEquivalentUnits",
      "fifoNotApplicable",
      "noUnitsCompleted",
    ];
    const keys = [
      ...processCostingFields.map((key) => `field.${key}`),
      ...codes.map((code) => `issue.${code}`),
      ...reasons.map((reason) => `notApplicable.${reason}`),
    ].map((key) => `processCosting.${key}`);
    for (const labels of [zh, en] as Record<string, string>[])
      for (const key of keys) expect(labels[key], key).toBeTruthy();
    for (const language of ["zh", "en"] as const)
      expect(interpretLabels[language].scopes.processCosting.detail).toBeTruthy();
  });
});
