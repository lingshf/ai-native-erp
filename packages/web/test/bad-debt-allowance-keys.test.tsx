// FAMA-18 (D944 AC): the bad debt allowance page by keyboard alone, and every kind of field's bound
// N passing and N+1 refused on the page — the same rule the HTTP and unit tests hold at their layers.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { BadDebtAllowanceField } from "@erp/core/contracts/bad-debt-allowance";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import {
  badDebtAllowanceEn as en,
  badDebtAllowanceZh as zh,
} from "../src/receivables/bad-debt-allowance-labels.ts";
import {
  type BlockedExplain,
  expectActivationIgnored,
  expectBlockedAndDescribed,
  expectPanelClosesWhenBlocked,
  type Language,
} from "./asset-interpret-blocked-support.ts";
import {
  at,
  cell,
  existing,
  explain,
  losses,
  noLosses,
  type Text,
} from "./bad-debt-allowance-support.ts";
import { prefer, press, tabTo, type } from "./bank-reconciliation-support.ts";
import { bodies, serve } from "./cvp-stub.ts";

beforeEach(() => at("?sample=FA-7"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

describe("bad debt allowance by keyboard (FAMA-18)", () => {
  it("Tabs to a field, types, adds and removes a row, and opens ✦ with Enter", async () => {
    const fetcher = serve();
    prefer("zh", false, "red");
    render(<App />);
    await losses(zh);
    const balance = tabTo(zh["badDebt.existingAllowance"]);
    expect(document.activeElement).toBe(balance);
    type("12000.00");
    expect(document.querySelector(".bad-debt-figure")?.textContent).toBe("转回 1,794.22");
    tabTo(zh["badDebt.addRow"]);
    press("Enter");
    expect(document.activeElement).toBe(cell(zh, 6, "label"));
    tabTo("删除第 6 组");
    press("Enter");
    expect(document.activeElement?.textContent).toBe(zh["badDebt.addRow"]);
    tabTo(`✦ ${zh["badDebt.explain"]}`);
    press("Enter");
    expect(
      await screen.findByText(interpretLabels.zh.scopes.badDebtAllowance.summary),
    ).toBeTruthy();
    await screen.findByRole("button", { name: `✦ ${interpretLabels.zh.demoSend}` });
    tabTo(`✦ ${interpretLabels.zh.demoSend}`);
    press("Enter");
    await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(1));
  });
});

/** [field, the bound N, N+1, the message N+1 gets] for each kind of field (compared as text). */
const bounds: readonly (readonly [BadDebtAllowanceField, string, string, string])[] = [
  ["balance", "1000000000000.00", "1000000000000.01", "超出上限（不超过 1,000,000,000,000）。"],
  ["balance", "0", "-0.01", "请输入不小于 0、最多 2 位小数的数字。"],
  ["balance", "12.25", "12.255", "请输入不小于 0、最多 2 位小数的数字。"],
  ["rate", "100.00", "100.01", "不能超过 100。"],
  ["rate", "0", "-0.01", "请输入不小于 0、最多 2 位小数的数字。"],
  ["rate", "0.01", "0.001", "请输入不小于 0、最多 2 位小数的数字。"],
  [
    "existingAllowance",
    "-1000000000000.00",
    "-1000000000000.01",
    "超出上限（绝对值不超过 1,000,000,000,000）。",
  ],
  [
    "existingAllowance",
    "1000000000000.00",
    "1000000000000.01",
    "超出上限（绝对值不超过 1,000,000,000,000）。",
  ],
  // 41 UTF-16 units in 40 code points: the bound counts units.
  ["label", `${"天".repeat(38)}😀`, `${"天".repeat(39)}😀`, "名称填 1–40 个字，不能全是空格。"],
];

describe("bad debt allowance field bounds (FAMA-18)", () => {
  it.each(bounds)("%s takes %s and refuses %s", async (key, n, over, message) => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await losses(zh);
    (key === "existingAllowance" ? existing(zh) : cell(zh, 1, key)).focus();
    type(n);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(await losses(zh)).toBeTruthy();
    expect(explain(zh).getAttribute("aria-disabled")).toBeNull();
    type(over);
    expect(screen.getByRole("alert").textContent).toBe(message);
    expect(noLosses(zh)).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
  });
});

const blockedExplain = (language: Language, t: Text): BlockedExplain => ({
  language,
  label: t["badDebt.explain"],
  reasonId: "bad-debt-blocked",
  reason: `${t["badDebt.incomplete"]} ${t["badDebt.explainBlocked"]}`,
});

describe.each([
  ["zh", zh],
  ["en", en],
] as const)("bad debt allowance's blocked ✦ in %s (UI-18)", (language, t) => {
  it("is reached by Tab, described by its reason, and ignores Enter and click", async () => {
    at("");
    serve();
    prefer(language, false, "red");
    render(<App />);
    await screen.findByRole("button", { name: t["badDebt.sample"] });
    const page = blockedExplain(language, t);
    expectActivationIgnored(page, expectBlockedAndDescribed(page));
  });

  it("gives the same reason when a field is out of range", async () => {
    serve();
    prefer(language, false, "red");
    render(<App />);
    await losses(t);
    fireEvent.change(cell(t, 1, "rate"), { target: { value: "100.01" } });
    expect(screen.getByRole("alert")).toBeTruthy();
    expectBlockedAndDescribed(blockedExplain(language, t));
  });

  it("closes the open panel when an input is cleared", async () => {
    serve();
    prefer(language, false, "red");
    render(<App />);
    await losses(t);
    await expectPanelClosesWhenBlocked(blockedExplain(language, t), () =>
      fireEvent.change(cell(t, 1, "balance"), { target: { value: "" } }),
    );
  });
});
