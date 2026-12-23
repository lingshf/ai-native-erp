// FAMA-08 (D861): the budget vs actual page over a stubbed API; every request is recorded.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { budgetDraftLabels } from "../src/management/budget-ai-labels.ts";
import { budgetEn, budgetZh } from "../src/management/budget-labels.ts";
import {
  budgetNumber,
  changedCodes,
  saveRows,
  savedDraft,
} from "../src/management/budget-model.ts";
import { localToday, thisMonth } from "../src/ui/this-month.ts";
import { ma4View, notBudgetAccount, puts, serveBudget } from "./budget-stub.ts";
import { prefer } from "./cvp-stub.ts";
import { atLocalTime, inZone } from "./support/local-clock.ts";

const zh = budgetZh;
beforeEach(() =>
  window.history.replaceState(null, "", "/#/management/budget?company=DEFAULT&month=2026-01"),
);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const cell = (code: string) =>
  screen.getByRole("textbox", { name: new RegExp(`^${code} .* ${zh["budget.budget"]}$`, "u") });
const row = (name: RegExp) => within(screen.getByRole("table")).getByRole("row", { name });

describe("budget vs actual page (FAMA-08)", () => {
  it("lists MA-4 first under budgeting in the menu with words for every assessment", async () => {
    serveBudget();
    prefer("zh", true);
    render(<App />);
    const group = await screen.findByRole("group", { name: "预算与规划" });
    expect(within(group).getAllByRole("link")[0]?.textContent).toBe("预算与实际");
    await screen.findByRole("table");
    expect(row(/^4000/u).textContent).toContain("13,000.00−2,000.00−13.33不利");
    expect(row(/^5300/u).textContent).toContain("8,700.00700.008.75不利");
    expect(row(/^5100/u).textContent).toBe("5100 工资费用—500.00500.00—不利");
    expect(within(row(/^5100/u)).queryByRole("textbox")).toBeNull();
    expect(row(/^5000/u).textContent).toBe("5000 租金费用0.00———");
    expect(row(/^利润/u).textContent).toBe("利润7,000.003,800.00−3,200.00−45.71不利");
    expect((cell("4000") as HTMLInputElement).value).toBe("15000.00");
    expect(screen.getByRole("complementary", { name: zh["budget.teachingTitle"] })).toBeTruthy();
  });

  it("saves the whole month under its revision, leaving blank cells out", async () => {
    const fetcher = serveBudget();
    render(<App />);
    await screen.findByRole("table");
    const save = screen.getByRole("button", { name: zh["budget.save"] }) as HTMLButtonElement;
    expect(save.disabled).toBe(true);
    fireEvent.change(cell("4000"), { target: { value: "" } });
    fireEvent.change(cell("5000"), { target: { value: "300" } });
    expect(screen.getByText(zh["budget.explainAfterSave"])).toBeTruthy();
    fireEvent.click(save);
    expect(await screen.findByText("已保存，修订号 2。")).toBeTruthy();
    expect(puts(fetcher)).toEqual([
      {
        company: "DEFAULT",
        month: "2026-01",
        revision: 1,
        rows: [
          { account: "5000", amount: "300" },
          { account: "5300", amount: "8000.00" },
        ],
      },
    ]);
    expect(screen.getByRole("button", { name: `✦ ${zh["budget.explain"]}` })).toBeTruthy();
  });

  it("keeps the typed cells on a stale revision and reloads only when asked", async () => {
    serveBudget({ conflict: true });
    render(<App />);
    await screen.findByRole("table");
    fireEvent.change(cell("5300"), { target: { value: "9000" } });
    fireEvent.click(screen.getByRole("button", { name: zh["budget.save"] }));
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain(zh["budget.conflict"]);
    expect((cell("5300") as HTMLInputElement).value).toBe("9000");
    fireEvent.click(within(alert).getByRole("button", { name: zh["budget.reload"] }));
    await vi.waitFor(() => expect((cell("5300") as HTMLInputElement).value).toBe("8000.00"));
    expect(screen.queryByText(zh["budget.conflict"])).toBeNull();
  });

  it("names the account a rejected save was sent for", async () => {
    serveBudget({ reject: notBudgetAccount });
    render(<App />);
    await screen.findByRole("table");
    fireEvent.change(cell("5000"), { target: { value: "1" } });
    fireEvent.click(screen.getByRole("button", { name: zh["budget.save"] }));
    expect((await screen.findByRole("alert")).textContent).toContain(
      "5000：不是启用的、非备抵的收入或费用科目。",
    );
  });

  it("fills an AI candidate unsaved, discloses what is sent and asks before leaving", async () => {
    const fetcher = serveBudget();
    render(<App />);
    await screen.findByRole("table");
    fireEvent.click(screen.getByRole("button", { name: `✦ ${zh["budget.aiDraft"]}` }));
    const panel = await screen.findByRole("region", { name: `✦ ${budgetDraftLabels.zh.title}` });
    expect(within(panel).getByText(budgetDraftLabels.zh.summary)).toBeTruthy();
    fireEvent.change(within(panel).getByRole("textbox"), {
      target: { value: "按上月实际，收入增长 10%，费用持平" },
    });
    fireEvent.click(within(panel).getByRole("button", { name: `✦ ${budgetDraftLabels.zh.send}` }));
    await vi.waitFor(() => expect((cell("4000") as HTMLInputElement).value).toBe("14300.00"));
    expect((cell("5300") as HTMLInputElement).value).toBe("8700.00");
    expect(within(row(/^4000/u)).getByText(`✦ ${zh["budget.aiCandidate"]}`)).toBeTruthy();
    expect(puts(fetcher)).toEqual([]);
    const draft = fetcher.mock.calls.find(([url]) => String(url) === "/api/v1/ai/budget-draft");
    expect(JSON.parse(String(draft?.[1]?.body))).toEqual({
      company: "DEFAULT",
      month: "2026-01",
      prompt: "按上月实际，收入增长 10%，费用持平",
    });
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    fireEvent.click(screen.getByRole("link", { name: "本量利分析" }));
    expect(confirm).toHaveBeenCalledWith(zh["budget.leave"]);
    expect(window.location.hash).toContain("/management/budget");
  });

  it("asks before switching month with unsaved cells", async () => {
    serveBudget();
    render(<App />);
    await screen.findByRole("table");
    fireEvent.change(cell("5300"), { target: { value: "1" } });
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    fireEvent.change(screen.getByLabelText(zh["budget.month"]), { target: { value: "2026-02" } });
    expect(confirm).toHaveBeenCalledWith(zh["budget.leave"]);
    expect(window.location.hash).toContain("month=2026-01");
  });

  it("shows English text", async () => {
    serveBudget();
    prefer("en", false);
    render(<App />);
    await screen.findByRole("table");
    expect(screen.getByRole("heading", { name: budgetEn["budget.title"] })).toBeTruthy();
    expect(row(/^4000/u).textContent).toContain(budgetEn["budget.verdict.unfavourable"]);
    expect(row(/^5100/u).textContent).toContain("—");
  });
});

// Each zone's first moment is where the UTC writing was wrong. A date-time without an offset is
// read as local time.
describe("this month by the local date (D1323)", () => {
  // The month before D1323: UTC, a month off near the boundary in most zones.
  const utcMonth = (at: Date) => at.toISOString().slice(0, 7);

  it.each([
    ["Asia/Shanghai", "2026-02-01T00:30", "2026-02", "2026-01-31T23:30", "2026-01"],
    ["America/Los_Angeles", "2026-01-31T23:30", "2026-01", "2026-02-01T00:30", "2026-02"],
  ])("%s", (zone, wrongInUtc, expected, other, otherExpected) =>
    inZone(zone, () => {
      expect(utcMonth(new Date(wrongInUtc))).not.toBe(expected);
      expect(thisMonth(new Date(wrongInUtc))).toBe(expected);
      expect(thisMonth(new Date(other))).toBe(otherExpected);
    }),
  );

  it("opens the budget page on the local month at the start of a month", () =>
    atLocalTime("Asia/Shanghai", "2026-02-01T00:30", async () => {
      expect(utcMonth(new Date())).toBe("2026-01");
      window.history.replaceState(null, "", "/#/management/budget?company=DEFAULT");
      serveBudget();
      render(<App />);
      await screen.findByRole("table");
      expect((screen.getByLabelText(zh["budget.month"]) as HTMLInputElement).value).toBe("2026-02");
    }));
});

describe("today by the local date (D1329)", () => {
  // Every default "today" before D1329: UTC, a day off near midnight in most zones.
  const utcDay = (at: Date) => at.toISOString().slice(0, 10);

  it.each([
    ["Asia/Shanghai", "2026-02-01T00:30", "2026-02-01", "2026-01-31T23:30", "2026-01-31"],
    ["America/Los_Angeles", "2026-01-31T23:30", "2026-01-31", "2026-02-01T00:30", "2026-02-01"],
  ])("%s", (zone, wrongInUtc, expected, other, otherExpected) =>
    inZone(zone, () => {
      expect(utcDay(new Date(wrongInUtc))).not.toBe(expected);
      expect(localToday(new Date(wrongInUtc))).toBe(expected);
      expect(localToday(new Date(other))).toBe(otherExpected);
    }),
  );
});

describe("budget model (FAMA-08)", () => {
  const view = ma4View("2026-01", 1);
  it("treats equal amounts written differently as unchanged", () => {
    const saved = savedDraft(view);
    expect(changedCodes(saved, { ...saved, "4000": "15000" })).toEqual([]);
    expect(changedCodes(saved, { ...saved, "5000": "" })).toEqual([]);
    expect(changedCodes(saved, { ...saved, "5300": "8000.01" })).toEqual(["5300"]);
    expect(changedCodes(saved, { ...saved, "4000": "" })).toEqual(["4000"]);
  });
  it("sends non-blank budgetable cells in account order", () => {
    expect(saveRows(view, { "5300": " 1 ", "9999": "5", "4000": "2", "5000": " " })).toEqual([
      { account: "4000", amount: "2" },
      { account: "5300", amount: "1" },
    ]);
  });
  it("groups signed decimals with a real minus sign", () => {
    expect(budgetNumber("-2000.00", "zh")).toBe("−2,000.00");
    expect(budgetNumber("8.75", "en")).toBe("8.75");
  });
});
