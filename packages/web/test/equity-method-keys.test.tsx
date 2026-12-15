// FAMA-30 (D1042 AC3): the equity-method page by keyboard alone, and every field's bound N passing
// and N+1 refused on the page, read out by role="alert" — the same rule the unit and HTTP tests
// hold.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fa12EquityMethod as fa12, fa12OutOfRange } from "@erp/core/textbook";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { equityMethodZh as zh } from "../src/long-term-investment/equity-method-labels.ts";
import { equityMethodEn as en } from "../src/long-term-investment/equity-method-labels-en.ts";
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
  fill,
  rollTable,
  type Text,
  table,
  tabToField,
} from "./equity-method-support.ts";

beforeEach(() => at("?sample=FA-12"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const ending = () =>
  table(zh, "rollTable")?.querySelector(".equity-method-total td:last-child")?.textContent;

describe("equity method by keyboard (FAMA-30)", () => {
  it("Tabs through every field, types the sample back, and opens ✦ with Enter", async () => {
    const fetcher = serve();
    prefer("zh", false, "red");
    render(<App />);
    await rollTable(zh);
    tabToField(zh, "investeeNetIncome");
    type("-1000000.00");
    expect(ending()).toBe("3,210,000.00");
    for (const [key, value] of Object.entries(fa12.inputs)) {
      tabToField(zh, key as keyof typeof fa12.inputs);
      type(value);
    }
    expect(ending()).toBe("4,110,000.00");
    tabTo(`✦ ${zh["equityMethod.explain"]}`);
    press("Enter");
    expect(await screen.findByText(interpretLabels.zh.scopes.equityMethod.summary)).toBeTruthy();
    await screen.findByRole("button", { name: `✦ ${interpretLabels.zh.demoSend}` });
    tabTo(`✦ ${interpretLabels.zh.demoSend}`);
    press("Enter");
    await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(1));
    const [sent] = bodies(fetcher, "/api/v1/ai/interpret") as [{ scope: unknown }];
    expect(sent.scope).toEqual({ kind: "equityMethod", inputs: fa12.inputs });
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
    await rollTable(zh);
    tabToField(zh, "cost");
    type("");
    expect(table(zh, "rollTable")).toBeNull();
    expect(document.getElementById("equity-method-blocked")?.textContent).toBe(
      `${zh["equityMethod.incomplete"]} ${zh["equityMethod.explainBlocked"]}`,
    );
    tabTo(zh["equityMethod.sample"]);
    press("Enter");
    expect(await rollTable(zh)).toBeTruthy();
    expect(ending()).toBe("4,110,000.00");
  });
});

const tooLarge = "不能超过 999,999,999.99。";

/** [field, the bound N, N+1, the message N+1 gets]; every field appears, both ends where useful. */
const bounds = [
  ["cost", "999999999.99", "1000000000.00", tooLarge],
  ["cost", "0.01", "0.00", "不能小于 0.01。"],
  ["investeeFairNetAssets", "0", "-0.01", "不能小于 0.00。"],
  ["investeeFairNetAssets", "999999999.99", "1000000000.00", tooLarge],
  ["ownershipPercent", "20.00", "19.99", "不能小于 20.00。"],
  ["ownershipPercent", "50.00", "50.01", "不能超过 50.00。"],
  ["investeeNetIncome", "-999999999.99", "-1000000000.00", "不能小于 −999,999,999.99。"],
  ["investeeOci", "999999999.99", "1000000000.00", tooLarge],
  ["investeeOci", "1.23", "1.234", zh["equityMethod.issue.invalid_decimal"]],
  ["investeeDividends", "0", "-0.01", "不能小于 0.00。"],
] as const;

describe("equity method field bounds (FAMA-30)", () => {
  it.each(bounds)("%s takes %s and refuses %s", async (key, n, over, message) => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await rollTable(zh);
    const input = field(zh, key);
    input.focus();
    type(n);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(await rollTable(zh)).toBeTruthy();
    type(over);
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toBe(message);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-describedby")).toBe(alert.id);
    expect(table(zh, "rollTable")).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
  });
});

type Reason = "incomplete" | "explainOutOfRange";
const blockedExplain = (language: Language, t: Text, why: Reason): BlockedExplain => ({
  language,
  label: t["equityMethod.explain"],
  reasonId: "equity-method-blocked",
  reason: `${t[`equityMethod.${why}`]} ${t["equityMethod.explainBlocked"]}`,
});

describe.each([
  ["zh", zh],
  ["en", en],
] as const)("equity method's blocked ✦ in %s (UI-18)", (language, t) => {
  it("is reached by Tab while incomplete, described by its reason, and ignores Enter and click", async () => {
    at("");
    serve();
    prefer(language, false, "red");
    render(<App />);
    await screen.findByLabelText(t["equityMethod.field.cost"]);
    const page = blockedExplain(language, t, "incomplete");
    expectActivationIgnored(page, expectBlockedAndDescribed(page));
  });

  it("closes the open panel when the inputs fall out of the page's scope, then says why", async () => {
    serve();
    prefer(language, false, "red");
    render(<App />);
    await rollTable(t);
    const page = blockedExplain(language, t, "explainOutOfRange");
    await expectPanelClosesWhenBlocked(page, () => fill(t, fa12OutOfRange.inputs));
    expectActivationIgnored(page, expectBlockedAndDescribed(page));
  });
});
