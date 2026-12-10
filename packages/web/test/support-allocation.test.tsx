// FAMA-42 (D1120): the support allocation page — MA-17's deep link and its three columns, what the
// page discloses, the field rules and the department bounds. The ✦ state table is in the -state
// file, the async events in -races and the panel's first load in -loading.
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { supportAllocationEn as en } from "../src/management/support-allocation-labels-en.ts";
import { supportAllocationZh as zh } from "../src/management/support-allocation-labels.ts";
import {
  breakRow,
  comparison,
  cost,
  moveUp,
  open,
  share,
  shownText,
  type Text,
  type,
} from "./support-allocation-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** The comparison table's row for production department `name`: its three amounts. */
function amounts(name: RegExp) {
  const row = within(comparison() as HTMLElement).getByRole("row", { name });
  return within(row)
    .getAllByRole("cell")
    .map((cell) => cell.textContent);
}
const issueOf = (element: HTMLElement) =>
  document.getElementById(element.getAttribute("aria-describedby") ?? "")?.textContent;

describe("FAMA-42 support allocation page", () => {
  it("opens MA-17 from ?sample=MA-17 with the three methods side by side, then drops the parameter", async () => {
    await open("?sample=MA-17");
    expect(cost(0).value).toBe("60000.00");
    expect((document.getElementById("support-s0-name") as HTMLInputElement).value).toBe("机修");
    expect(amounts(/^P1 一车间/u)).toEqual(["55,277.78", "53,111.11", "53,877.55"]);
    expect(amounts(/^P2 二车间/u)).toEqual(["44,722.22", "46,888.89", "46,122.45"]);
    expect(amounts(new RegExp(`^${zh["support.total"]}`, "u"))).toEqual([
      "100,000.00",
      "100,000.00",
      "100,000.00",
    ]);
    expect(shownText()).toContain(zh["support.identity"].replace("{total}", "100,000.00"));
    expect(shownText()).toContain("S2 供电 待分配 52,000.00");
    expect(shownText()).toContain("S2 供电 向已分配完的部门提供的 10.00 % 不再计入");
    expect(shownText()).toContain("S1 机修 交互后总成本 65,306.12");
    expect(shownText()).toContain("S2 供电 交互后总成本 53,061.22");
    await vi.waitFor(() => expect(window.location.hash).toBe("#/management/support-allocation"));
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=MA-17", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.supportAllocation;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["support.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["support.privacy"])).toBeTruthy();
  });

  it("case 2: moving power up changes only the step-down column; the first row has no move up", async () => {
    await open("?sample=MA-17");
    expect(screen.queryByRole("button", { name: /^上移 S1/u })).toBeNull();
    moveUp("S2 供电");
    expect((document.getElementById("support-s0-name") as HTMLInputElement).value).toBe("供电");
    expect(share(0, "toServices", 1).value).toBe("10");
    expect(share(1, "toServices", 0).value).toBe("20");
    expect(amounts(/^P1 一车间/u)).toEqual(["55,277.78", "56,000.00", "53,877.55"]);
    expect(shownText()).toContain("S2 机修 待分配 64,000.00");
  });

  it("a row that does not add up to 100 % names the row and shows no result", async () => {
    await open("?sample=MA-17");
    breakRow();
    expect(screen.getByRole("alert").textContent).toBe(
      zh["support.issue.sum_not_100"].replace("{code}", "S1 机修"),
    );
    expect(comparison()).toBeNull();
  });

  it("a row that serves no production department says so", async () => {
    await open("?sample=MA-17");
    type(share(0, "toServices", 1), "100");
    type(share(0, "toProduction", 0), "0");
    type(share(0, "toProduction", 1), "0");
    expect(screen.getByRole("alert").textContent).toBe(
      zh["support.issue.production_share_required"].replace("{code}", "S1 机修"),
    );
    expect(comparison()).toBeNull();
  });

  it("a share over 100.00 is too large; an empty cost is required but shows no message", async () => {
    await open("?sample=MA-17");
    type(share(1, "toProduction", 1), "100.01");
    expect(share(1, "toProduction", 1).getAttribute("aria-invalid")).toBe("true");
    expect(issueOf(share(1, "toProduction", 1))).toBe("不能超过 100.00。");
    type(share(1, "toProduction", 1), "50");
    type(cost(0), "");
    expect(cost(0).getAttribute("aria-invalid")).toBeNull();
    expect(comparison()).toBeNull();
    expect(screen.getByText(zh["support.incomplete"])).toBeTruthy();
  });

  it("keeps two or three departments of each kind; the buttons are disabled at the bounds", async () => {
    await open();
    const addService = screen.getByRole("button", { name: zh["support.addService"] });
    const addProduction = screen.getByRole("button", { name: zh["support.addProduction"] });
    const remove = (code: string) =>
      screen.getByRole("button", { name: `删除 ${code}` }) as HTMLButtonElement;
    expect(remove("S1").disabled).toBe(true);
    expect(remove("P1").disabled).toBe(true);
    fireEvent.click(addService);
    fireEvent.click(addProduction);
    expect((addService as HTMLButtonElement).disabled).toBe(true);
    expect((addProduction as HTMLButtonElement).disabled).toBe(true);
    expect(share(2, "toServices", 1)).toBeTruthy();
    expect(share(0, "toServices", 2)).toBeTruthy();
    expect(share(0, "toProduction", 2)).toBeTruthy();
    fireEvent.click(remove("S2"));
    expect(share(2, "toServices", 0)).toBeNull();
    expect(share(0, "toServices", 2)).toBeNull();
    expect(remove("S1").disabled).toBe(true);
    expect((addService as HTMLButtonElement).disabled).toBe(false);
  });

  it("speaks English with the English names and the same figures", async () => {
    await open("?sample=MA-17", [], en);
    expect(screen.getByRole("heading", { name: en["support.results"] })).toBeTruthy();
    expect(amounts(/^P1 Shop 1/u)).toEqual(["55,277.78", "53,111.11", "53,877.55"]);
  });
});
