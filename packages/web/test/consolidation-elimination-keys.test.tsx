// FAMA-31 (D1046 AC3): the consolidation worksheet page by keyboard alone, and every field's bound
// N passing and N+1 refused on the page, read out by role="alert" — the same rule the unit and HTTP
// tests hold.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fa13ConsolidationElimination as fa13, fa13Refusals } from "@erp/core/textbook";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { consolidationZh as zh } from "../src/consolidation/consolidation-labels.ts";
import { consolidationEn as en } from "../src/consolidation/consolidation-labels-en.ts";
import {
  type BlockedExplain,
  expectActivationIgnored,
  expectBlockedAndDescribed,
  expectPanelClosesWhenBlocked,
  type Language,
} from "./asset-interpret-blocked-support.ts";
import { prefer, press, tabTo, type } from "./bank-reconciliation-support.ts";
import {
  at,
  explain,
  field,
  fill,
  journalTable,
  summaries,
  type Text,
  table,
  tabToField,
} from "./consolidation-elimination-support.ts";
import { bodies, serve } from "./cvp-stub.ts";

beforeEach(() => at("?sample=FA-13"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const consolidated = () =>
  summaries().find(([term]) => term === zh["consolidation.consolidatedNetIncome"])?.[1];

describe("consolidation worksheet by keyboard (FAMA-31)", () => {
  it("Tabs through every field, types the sample back, and opens ✦ with Enter", async () => {
    const fetcher = serve();
    prefer("zh", false, "red");
    render(<App />);
    await journalTable(zh);
    tabToField(zh, "subsidiaryNetIncome");
    type("-1000000.00");
    // 3,000,000 − 1,000,000 − 0.4 × 300,000 = 1,880,000.00
    expect(consolidated()).toBe("1,880,000.00");
    for (const [key, value] of Object.entries(fa13.inputs)) {
      tabToField(zh, key as keyof typeof fa13.inputs);
      type(value);
    }
    expect(consolidated()).toBe("4,380,000.00");
    tabTo(`✦ ${zh["consolidation.explain"]}`);
    press("Enter");
    expect(
      await screen.findByText(interpretLabels.zh.scopes.consolidationElimination.summary),
    ).toBeTruthy();
    await screen.findByRole("button", { name: `✦ ${interpretLabels.zh.demoSend}` });
    tabTo(`✦ ${interpretLabels.zh.demoSend}`);
    press("Enter");
    await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(1));
    const [sent] = bodies(fetcher, "/api/v1/ai/interpret") as [{ scope: unknown }];
    expect(sent.scope).toEqual({ kind: "consolidationElimination", inputs: fa13.inputs });
    const panel = () => screen.queryByRole("complementary", { name: interpretLabels.zh.title });
    await vi.waitFor(() => expect(panel()).toBeTruthy());
    fireEvent.keyDown(panel() as HTMLElement, { key: "Escape" });
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain(zh));
  });

  it("refills the sample from its button after the fields are cleared", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await journalTable(zh);
    tabToField(zh, "cost");
    type("");
    expect(table(zh, "journalTable")).toBeNull();
    expect(screen.queryByText(zh["consolidation.initial"])).toBeNull();
    expect(document.getElementById("consolidation-blocked")?.textContent).toBe(
      `${zh["consolidation.incomplete"]} ${zh["consolidation.explainBlocked"]}`,
    );
    tabTo(zh["consolidation.sample"]);
    press("Enter");
    expect(await journalTable(zh)).toBeTruthy();
    expect(consolidated()).toBe("4,380,000.00");
  });
});

const tooLarge = "不能超过 999,999,999.99。";
const atLeastZero = "不能小于 0.00。";

/**
 * [field, the bound N, N+1, the message N+1 gets, what N alone leads to with the rest of FA-13]:
 * every field appears, both ends where useful; a bound that breaks a whole-set rule says which.
 */
const bounds = [
  ["cost", "999999999.99", "1000000000.00", tooLarge, "ok"],
  ["cost", "0.01", "0.00", "不能小于 0.01。", "bargain_purchase"],
  ["ownershipPercent", "50.01", "50.00", "不能小于 50.01。", "ok"],
  ["ownershipPercent", "100.00", "100.01", "不能超过 100.00。", "bargain_purchase"],
  ["subsidiaryOpeningEquity", "0", "-0.01", atLeastZero, "ok"],
  ["subsidiaryOpeningEquity", "999999999.99", "1000000000.00", tooLarge, "bargain_purchase"],
  [
    "subsidiaryNetIncome",
    "-999999999.99",
    "-1000000000.00",
    "不能小于 −999,999,999.99。",
    "negative_subsidiary_equity",
  ],
  ["subsidiaryDividends", "0", "-0.01", atLeastZero, "ok"],
  ["parentOwnIncome", "999999999.99", "1000000000.00", tooLarge, "ok"],
  ["intraSales", "0", "-0.01", atLeastZero, "intra_sale_at_loss"],
  ["intraCost", "1.23", "1.234", zh["consolidation.issue.invalid_decimal"], "ok"],
  ["unsoldPercent", "100.00", "100.01", "不能超过 100.00。", "ok"],
  ["unsoldPercent", "0", "-0.01", atLeastZero, "ok"],
] as const;

describe("consolidation worksheet field bounds (FAMA-31)", () => {
  it.each(bounds)("%s takes %s and refuses %s", async (key, n, over, message, outcome) => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await journalTable(zh);
    const input = field(zh, key);
    input.focus();
    type(n);
    expect(screen.queryByRole("alert")).toBeNull();
    if (outcome === "ok") expect(await journalTable(zh)).toBeTruthy();
    else
      expect(screen.getByRole("status").textContent).toContain(zh[`consolidation.rule.${outcome}`]);
    type(over);
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toBe(message);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-describedby")).toBe(alert.id);
    expect(table(zh, "journalTable")).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
  });
});

type Reason = "incomplete" | "explainOutOfRange";
const blockedExplain = (language: Language, t: Text, why: Reason): BlockedExplain => ({
  language,
  label: t["consolidation.explain"],
  reasonId: "consolidation-blocked",
  reason: `${t[`consolidation.${why}`]} ${t["consolidation.explainBlocked"]}`,
});

describe.each([
  ["zh", zh],
  ["en", en],
] as const)("consolidation worksheet's blocked ✦ in %s (UI-18)", (language, t) => {
  it("is reached by Tab while incomplete, described by its reason, and ignores Enter and click", async () => {
    at("");
    serve();
    prefer(language, false, "red");
    render(<App />);
    await screen.findByLabelText(t["consolidation.field.cost"]);
    const page = blockedExplain(language, t, "incomplete");
    expectActivationIgnored(page, expectBlockedAndDescribed(page));
  });

  it("closes the open panel when the inputs fall foul of a rule, then says why", async () => {
    serve();
    prefer(language, false, "red");
    render(<App />);
    await journalTable(t);
    const page = blockedExplain(language, t, "explainOutOfRange");
    await expectPanelClosesWhenBlocked(page, () => fill(t, fa13Refusals.bargain.inputs));
    expectActivationIgnored(page, expectBlockedAndDescribed(page));
  });
});
