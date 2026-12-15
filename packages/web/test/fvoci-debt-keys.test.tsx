// FAMA-34 (D1059 AC3): the FVOCI debt page by keyboard alone, and the three disposal fields' bound
// N passing and N+1 refused on the page, read out by role="alert" — the same rule the unit and HTTP
// tests hold. FIN-1's five bond fields keep FAMA-33's bounds and are not repeated here (D1059).
import { fa16FvociDebt as fa16 } from "@erp/core/textbook";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { fvociDebtZh as zh } from "../src/financial-instruments/fvoci-debt-labels.ts";
import { fvociDebtEn as en } from "../src/financial-instruments/fvoci-debt-labels-en.ts";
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
  fairValue,
  field,
  journalTable,
  summary,
  type Text,
  table,
  tabToInput,
} from "./fvoci-debt-support.ts";

beforeEach(() => at("?sample=FA-16"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const gain = () => summary(zh["fvociDebt.disposal.totalGain"]);
const scalars = [
  "faceValue",
  "couponRatePercent",
  "periods",
  "price",
  "transactionCosts",
  "disposalPeriod",
] as const;

describe("FVOCI debt by keyboard (FAMA-34)", () => {
  it("fills every input from blank by keyboard and opens ✦ with Enter", async () => {
    at("");
    const fetcher = serve();
    prefer("zh", false, "red");
    render(<App />);
    await screen.findByLabelText(zh["fvociDebt.field.faceValue"]);
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
    for (const key of scalars) {
      tabToInput(field(zh, key));
      type(fa16.inputs[key]);
    }
    for (const [index, value] of fa16.inputs.fairValues.entries()) {
      tabToInput(fairValue(zh, index + 1));
      type(value);
    }
    tabToInput(field(zh, "disposalPrice"));
    type(fa16.inputs.disposalPrice);
    expect(gain()).toBe("14,451.09");
    tabTo(`✦ ${zh["fvociDebt.explain"]}`);
    press("Enter");
    expect(await screen.findByText(interpretLabels.zh.scopes.fvociDebt.summary)).toBeTruthy();
    await screen.findByRole("button", { name: `✦ ${interpretLabels.zh.demoSend}` });
    tabTo(`✦ ${interpretLabels.zh.demoSend}`);
    press("Enter");
    await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(1));
    const [sent] = bodies(fetcher, "/api/v1/ai/interpret") as [{ scope: unknown }];
    expect(sent.scope).toEqual({ kind: "fvociDebt", inputs: fa16.inputs });
    const panel = () => screen.queryByRole("complementary", { name: interpretLabels.zh.title });
    await vi.waitFor(() => expect(panel()).toBeTruthy());
    fireEvent.keyDown(panel() as HTMLElement, { key: "Escape" });
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain(zh));
  });

  it("refills the sample from its button after a fair value is cleared", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await journalTable(zh);
    tabToInput(fairValue(zh, 2));
    type("");
    expect(table(zh, "journalTable")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(document.getElementById("fvoci-debt-blocked")?.textContent).toBe(
      `${zh["fvociDebt.incomplete"]} ${zh["fvociDebt.explainBlocked"]}`,
    );
    tabTo(zh["fvociDebt.sample"]);
    press("Enter");
    expect(await journalTable(zh)).toBeTruthy();
    expect(gain()).toBe("14,451.09");
  });
});

const MAX = "999999999.99";
const PAST = "1000000000.00";
const tooLarge = "不能超过 999,999,999.99。";
const decimal = zh["fvociDebt.issue.invalid_decimal"];
const firstFairValue = () => fairValue(zh, 1);
const price = () => field(zh, "disposalPrice");

/** [input, the bound N, N+1, the message N+1 gets]; FA-16 has five periods. */
const bounds = [
  ["disposalPeriod", () => field(zh, "disposalPeriod"), "1", "0", "不能小于 1。"],
  ["disposalPeriod", () => field(zh, "disposalPeriod"), "5", "6", "不能超过 5。"],
  ["disposalPeriod", () => field(zh, "disposalPeriod"), "3", "1.5", "请输入整数。"],
  ["fairValues[0]", firstFairValue, "0.00", "-0.01", "不能小于 0.00。"],
  ["fairValues[0]", firstFairValue, MAX, PAST, tooLarge],
  ["fairValues[0]", firstFairValue, "1050000.25", "1050000.255", decimal],
  ["disposalPrice", price, "0.00", "-0.01", "不能小于 0.00。"],
  ["disposalPrice", price, MAX, PAST, tooLarge],
  ["disposalPrice", price, "1150000.25", "1150000.255", decimal],
] as const;

describe("FVOCI debt disposal-field bounds (FAMA-34)", () => {
  it.each(bounds)("%s takes %s and refuses %s", async (_, input, n, over, message) => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await journalTable(zh);
    input().focus();
    type(n);
    expect(screen.queryByRole("alert")).toBeNull();
    type(over);
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toBe(message);
    expect(input().getAttribute("aria-invalid")).toBe("true");
    expect(input().getAttribute("aria-describedby")).toBe(alert.id);
    expect(table(zh, "journalTable")).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
  });
});

const blockedExplain = (language: Language, t: Text): BlockedExplain => ({
  language,
  label: t["fvociDebt.explain"],
  reasonId: "fvoci-debt-blocked",
  reason: `${t["fvociDebt.incomplete"]} ${t["fvociDebt.explainBlocked"]}`,
});

describe.each([
  ["zh", zh],
  ["en", en],
] as const)("FVOCI debt's blocked ✦ in %s (UI-18)", (language, t) => {
  it("is reached by Tab, described by its reason, and ignores Enter and click", async () => {
    at("");
    serve();
    prefer(language, false, "red");
    render(<App />);
    await screen.findByLabelText(t["fvociDebt.field.faceValue"]);
    const page = blockedExplain(language, t);
    expectActivationIgnored(page, expectBlockedAndDescribed(page));
  });

  it("closes the open panel when a fair value is cleared", async () => {
    serve();
    prefer(language, false, "red");
    render(<App />);
    await journalTable(t);
    await expectPanelClosesWhenBlocked(blockedExplain(language, t), () =>
      fireEvent.change(fairValue(t, 2), { target: { value: "" } }),
    );
  });
});
