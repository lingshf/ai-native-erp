// FAMA-37 (D1077 AC3): the convertible bond page by keyboard alone, and every field's bound N passing
// and N+1 refused on the page beside the field, read out by role="alert" — the same rule the unit and
// HTTP tests hold (D900).
import type { BondPayableField } from "@erp/core/contracts/bond-payable";
import { fa19BondPayable as fa19 } from "@erp/core/textbook";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { bondPayableZh as zh } from "../src/financial-instruments/bond-payable-labels.ts";
import { bondPayableEn as en } from "../src/financial-instruments/bond-payable-labels-en.ts";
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
  journalTable,
  summary,
  type Text,
  table,
  tabToField,
} from "./bond-payable-support.ts";
import { bodies, serve } from "./cvp-stub.ts";

beforeEach(() => at("?sample=FA-19"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const reserve = () => summary(zh["bondPayable.measure.capitalReserve"]);
const fields = [
  "faceValue",
  "couponRatePercent",
  "periods",
  "proceeds",
  "marketRatePercent",
  "conversionPeriod",
  "shareCapital",
] as const;

describe("convertible bond by keyboard (FAMA-37)", () => {
  it("fills all seven inputs from blank by keyboard and opens ✦ with Enter", async () => {
    at("");
    const fetcher = serve();
    prefer("zh", false, "red");
    render(<App />);
    await screen.findByLabelText(zh["bondPayable.field.faceValue"]);
    for (const key of fields) expect(field(zh, key).value).toBe("");
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
    for (const key of fields) {
      tabToField(zh, key);
      type(fa19.inputs[key]);
    }
    expect(reserve()).toBe("94,818.69");
    tabTo(`✦ ${zh["bondPayable.explain"]}`);
    press("Enter");
    expect(await screen.findByText(interpretLabels.zh.scopes.bondPayable.summary)).toBeTruthy();
    await screen.findByRole("button", { name: `✦ ${interpretLabels.zh.demoSend}` });
    tabTo(`✦ ${interpretLabels.zh.demoSend}`);
    press("Enter");
    await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(1));
    const [sent] = bodies(fetcher, "/api/v1/ai/interpret") as [{ scope: unknown }];
    expect(sent.scope).toEqual({ kind: "bondPayable", inputs: fa19.inputs });
    const panel = () => screen.queryByRole("complementary", { name: interpretLabels.zh.title });
    await vi.waitFor(() => expect(panel()).toBeTruthy());
    fireEvent.keyDown(panel() as HTMLElement, { key: "Escape" });
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain(zh));
  });

  it("refills the sample from its button after a field is cleared", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await journalTable(zh);
    tabToField(zh, "proceeds");
    type("");
    expect(table(zh, "journalTable")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(document.getElementById("bond-payable-blocked")?.textContent).toBe(
      `${zh["bondPayable.incomplete"]} ${zh["bondPayable.explainBlocked"]}`,
    );
    tabTo(zh["bondPayable.sample"]);
    press("Enter");
    expect(await journalTable(zh)).toBeTruthy();
    expect(reserve()).toBe("94,818.69");
  });
});

const MAX = "999999999.99";
const PAST = "1000000000.00";
const tooLarge = "不能超过 999,999,999.99。";
const places = zh["bondPayable.issue.invalid_decimal"];

/** [field, the bound N, N+1, the message N+1 gets]; every field, both ends. */
const bounds: readonly (readonly [BondPayableField, string, string, string])[] = [
  ["faceValue", "0.01", "0.00", "不能小于 0.01。"],
  ["faceValue", MAX, PAST, tooLarge],
  ["faceValue", "100000.01", "100000.001", places],
  ["couponRatePercent", "0.00", "-0.01", "不能小于 0.00。"],
  ["couponRatePercent", "20.00", "20.01", "不能超过 20.00。"],
  ["periods", "2", "0", "不能小于 1。"],
  ["periods", "60", "61", "不能超过 60。"],
  ["periods", "12", "1.5", zh["bondPayable.issue.invalid_integer"]],
  ["marketRatePercent", "0.01", "0.00", "不能小于 0.01。"],
  ["marketRatePercent", "20.00", "20.01", "不能超过 20.00。"],
  ["proceeds", "0.01", "0.00", "不能小于 0.01。"],
  ["proceeds", MAX, PAST, tooLarge],
  ["proceeds", "100000.01", "100000.001", places],
  ["conversionPeriod", "1", "0", "不能小于 1。"],
  ["conversionPeriod", "5", "6", "不能超过 5。"],
  ["shareCapital", "0.01", "0.00", "不能小于 0.01。"],
  ["shareCapital", MAX, PAST, tooLarge],
  ["shareCapital", "10000.01", "10000.011", places],
];

describe("convertible bond field bounds (FAMA-37)", () => {
  it.each(bounds)("%s takes %s and refuses %s", async (key, n, over, message) => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await journalTable(zh);
    const input = field(zh, key);
    const issue = () => document.getElementById(`bond-payable-${key}-issue`);
    input.focus();
    type(n);
    expect(issue()).toBeNull();
    expect(input.getAttribute("aria-invalid")).toBeNull();
    type(over);
    expect(issue()?.getAttribute("role")).toBe("alert");
    expect(issue()?.textContent).toBe(message);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-describedby")).toBe(issue()?.id);
    expect(table(zh, "journalTable")).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
  });
});

type Reason = "incomplete" | "fixFields";
const blockedExplain = (language: Language, t: Text, why: Reason): BlockedExplain => ({
  language,
  label: t["bondPayable.explain"],
  reasonId: "bond-payable-blocked",
  reason: `${t[`bondPayable.${why}`]} ${t["bondPayable.explainBlocked"]}`,
});

describe.each([
  ["zh", zh],
  ["en", en],
] as const)("convertible bond's blocked ✦ in %s (UI-18)", (language, t) => {
  it("is reached by Tab while incomplete, described by its reason, and ignores Enter and click", async () => {
    at("");
    serve();
    prefer(language, false, "red");
    render(<App />);
    await screen.findByLabelText(t["bondPayable.field.faceValue"]);
    const page = blockedExplain(language, t, "incomplete");
    expectActivationIgnored(page, expectBlockedAndDescribed(page));
  });

  it("closes the open panel when a field goes wrong, then says to fix the fields", async () => {
    serve();
    prefer(language, false, "red");
    render(<App />);
    await journalTable(t);
    const page = blockedExplain(language, t, "fixFields");
    await expectPanelClosesWhenBlocked(page, () =>
      fireEvent.change(field(t, "faceValue"), { target: { value: "0.00" } }),
    );
    expectActivationIgnored(page, expectBlockedAndDescribed(page));
  });
});
