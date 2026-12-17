// FAMA-26 (D1007 AC 3): the investment-centre page by keyboard alone, and every field's bound N
// passing and N+1 refused on the page — the same rule the HTTP and unit tests hold at their layers.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { InvestmentCenterField } from "@erp/core/contracts/investment-center";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { investmentCenterEn as en } from "../src/management/investment-center-labels-en.ts";
import { investmentCenterZh as zh } from "../src/management/investment-center-labels.ts";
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
  at,
  explain,
  field,
  figures,
  fill,
  noResult,
  rows,
  type Text,
} from "./investment-center-support.ts";

beforeEach(() => at("?sample=MA-13"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

/** The residual income after accepting the project: the last row's "after" cell. */
const residualAfter = async () => (rows(await figures(zh)).at(-1) ?? [])[3];

describe("investment centre by keyboard (FAMA-26)", () => {
  it("Tabs to a field, types, sees the figures change, and opens ✦ with Enter", async () => {
    const fetcher = serve();
    prefer("zh", false, "green");
    render(<App />);
    expect(await residualAfter()).toBe("59,000.00");
    const income = tabTo(zh["center.field.projectIncome"]);
    expect(document.activeElement).toBe(income);
    type("45000.00");
    expect(await residualAfter()).toBe("50,000.00");
    tabTo(`✦ ${zh["center.explain"]}`);
    press("Enter");
    expect(
      await screen.findByText(interpretLabels.zh.scopes.investmentCenter.summary),
    ).toBeTruthy();
    await screen.findByRole("button", { name: `✦ ${interpretLabels.zh.demoSend}` });
    tabTo(`✦ ${interpretLabels.zh.demoSend}`);
    press("Enter");
    await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(1));
    const panel = () => screen.queryByRole("complementary", { name: interpretLabels.zh.title });
    await vi.waitFor(() => expect(panel()).toBeTruthy());
    fireEvent.keyDown(panel() as HTMLElement, { key: "Escape" });
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain(zh));
  });
});

const maxAmount = "1000000000000.00";
const overAmount = "1000000000000.01";
const tooLarge = zh["center.issue.too_large"];

/** [field, the bound N, N+1, the message N+1 gets]; every field appears, from the MA-13 sample. */
const bounds: readonly (readonly [InvestmentCenterField, string, string, string])[] = [
  ["sales", maxAmount, overAmount, tooLarge],
  ["sales", "0.01", "0", zh["center.issue.too_small"]],
  ["operatingIncome", `-${maxAmount}`, `-${overAmount}`, zh["center.issue.too_small_signed"]],
  ["averageAssets", "1000000.25", "1000000.255", zh["center.issue.invalid_decimal"]],
  ["requiredRate", "100", "100.01", zh["center.issue.too_large_percent"]],
  ["requiredRate", "0", "-0.01", zh["center.issue.too_small_percent"]],
  ["projectInvestment", maxAmount, overAmount, tooLarge],
  ["projectIncome", maxAmount, overAmount, tooLarge],
];

describe("investment-centre field bounds (FAMA-26)", () => {
  it.each(bounds)("%s takes %s and refuses %s", async (key, n, over, message) => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await figures(zh);
    field(zh, key).focus();
    type(n);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(await figures(zh)).toBeTruthy();
    expect(explain(zh).getAttribute("aria-disabled")).toBeNull();
    type(over);
    expect(screen.getByRole("alert").textContent).toBe(message);
    expect(noResult(zh)).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
  });
});

const blockedExplain = (language: Language, t: Text, incomplete: boolean): BlockedExplain => ({
  language,
  label: t["center.explain"],
  reasonId: "investment-blocked",
  reason: `${incomplete ? `${t["center.incomplete"]} ` : ""}${t["center.explainBlocked"]}`,
});

describe.each([
  ["zh", zh],
  ["en", en],
] as const)("investment centre's blocked ✦ in %s (UI-18)", (language, t) => {
  const load = async () => {
    serve();
    prefer(language, false, "red");
    render(<App />);
    await figures(t);
  };
  const clearProject = () => fill(t, { projectIncome: "" });

  it("on an empty page asks for the centre, takes Tab, ignores Enter and click", async () => {
    at("");
    serve();
    prefer(language, false, "red");
    render(<App />);
    await screen.findByRole("button", { name: t["center.sample"] });
    const page = blockedExplain(language, t, true);
    expectActivationIgnored(page, expectBlockedAndDescribed(page));
  });

  it("asks only to fix the inputs when the centre is complete but the project is not", async () => {
    await load();
    clearProject();
    expect(screen.getByRole("alert")).toBeTruthy();
    expectBlockedAndDescribed(blockedExplain(language, t, false));
  });

  it("closes the open panel when the project is cleared", async () => {
    await load();
    await expectPanelClosesWhenBlocked(blockedExplain(language, t, false), clearProject);
  });
});
