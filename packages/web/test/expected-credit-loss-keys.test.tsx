// FAMA-36 (D1070 AC3): the expected credit loss page by keyboard alone, and each field's bound N
// passing and N+1 refused on the page, read out by role="alert" — the same rule the unit and HTTP
// tests hold (D900).
import { fa18ExpectedCreditLoss as fa18 } from "@erp/core/textbook";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { expectedCreditLossZh as zh } from "../src/financial-instruments/expected-credit-loss-labels.ts";
import { expectedCreditLossEn as en } from "../src/financial-instruments/expected-credit-loss-labels-en.ts";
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
  assessments,
  at,
  blocked,
  expectedLoss,
  explain,
  field,
  journalTable,
  stage,
  type Text,
  table,
  tabToInput,
  total,
} from "./expected-credit-loss-support.ts";

beforeEach(() => at("?sample=FA-18"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const bondKeys = [
  "faceValue",
  "couponRatePercent",
  "periods",
  "price",
  "transactionCosts",
] as const;

describe("Expected credit loss by keyboard (FAMA-36)", () => {
  it("fills every input from blank by keyboard, adding periods, and opens ✦ with Enter", async () => {
    at("");
    const fetcher = serve();
    prefer("zh", false, "red");
    render(<App />);
    await screen.findByLabelText(zh["expectedCreditLoss.field.faceValue"]);
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
    for (const key of bondKeys) {
      tabToInput(field(zh, key));
      type(fa18.inputs[key]);
    }
    for (const [index, row] of fa18.inputs.assessments.entries()) {
      if (index > 0) {
        tabTo(zh["expectedCreditLoss.addPeriod"]);
        press("Enter");
      }
      tabToInput(stage(zh, index + 1));
      type(row.stage);
      tabToInput(expectedLoss(zh, index + 1));
      type(row.expectedLoss);
    }
    expect(assessments()).toEqual(
      fa18.inputs.assessments.map((row) => [row.stage, row.expectedLoss]),
    );
    expect(total(zh, "closingLossAllowance")).toBe("230,000.00");
    tabTo(`✦ ${zh["expectedCreditLoss.explain"]}`);
    press("Enter");
    expect(
      await screen.findByText(interpretLabels.zh.scopes.expectedCreditLoss.summary),
    ).toBeTruthy();
    await screen.findByRole("button", { name: `✦ ${interpretLabels.zh.demoSend}` });
    tabTo(`✦ ${interpretLabels.zh.demoSend}`);
    press("Enter");
    await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(1));
    const [sent] = bodies(fetcher, "/api/v1/ai/interpret") as [{ scope: unknown }];
    expect(sent.scope).toEqual({ kind: "expectedCreditLoss", inputs: fa18.inputs });
    const panel = () => screen.queryByRole("complementary", { name: interpretLabels.zh.title });
    await vi.waitFor(() => expect(panel()).toBeTruthy());
    fireEvent.keyDown(panel() as HTMLElement, { key: "Escape" });
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain(zh));
  });

  it("refills the sample from its button after an expected loss is cleared", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await journalTable(zh);
    tabToInput(expectedLoss(zh, 2));
    type("");
    expect(table(zh, "journalTable")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(blocked()).toBe(
      `${zh["expectedCreditLoss.incomplete"]} ${zh["expectedCreditLoss.explainBlocked"]}`,
    );
    tabTo(zh["expectedCreditLoss.sample"]);
    press("Enter");
    expect(await journalTable(zh)).toBeTruthy();
    expect(total(zh, "closingLossAllowance")).toBe("230,000.00");
  });
});

const MAX = "999999999.99";
const PAST = "1000000000.00";
const tooLarge = "不能超过 999,999,999.99。";
const decimal = zh["expectedCreditLoss.issue.invalid_decimal"];
const bond = (key: (typeof bondKeys)[number]) => () => field(zh, key);
const firstLoss = () => expectedLoss(zh, 1);

/** [input, the bound N, N+1, the message N+1 gets]; FA-18's first carrying amount caps period 1. */
const bounds = [
  ["faceValue", bond("faceValue"), "0.01", "0.00", "不能小于 0.01。"],
  ["faceValue", bond("faceValue"), MAX, PAST, tooLarge],
  ["price", bond("price"), "0.01", "0.00", "不能小于 0.01。"],
  ["price", bond("price"), MAX, PAST, tooLarge],
  ["price", bond("price"), "995000.25", "995000.255", decimal],
  ["couponRatePercent", bond("couponRatePercent"), "0.00", "-0.01", "不能小于 0.00。"],
  ["couponRatePercent", bond("couponRatePercent"), "20.00", "20.01", "不能超过 20.00。"],
  ["periods", bond("periods"), "60", "61", "不能超过 60。"],
  ["periods", bond("periods"), "12", "1.5", zh["expectedCreditLoss.issue.invalid_integer"]],
  ["transactionCosts", bond("transactionCosts"), "0.00", "-0.01", "不能小于 0.00。"],
  ["transactionCosts", bond("transactionCosts"), MAX, PAST, tooLarge],
  ["assessments[0].expectedLoss", firstLoss, "0.00", "-0.01", "不能小于 0.00。"],
  [
    "assessments[0].expectedLoss",
    firstLoss,
    "1040953.19",
    "1040953.20",
    "不能超过该期末账面余额 1,040,953.19。",
  ],
  ["assessments[0].expectedLoss", firstLoss, "8000.25", "8000.255", decimal],
] as const;

describe("Expected credit loss field bounds (FAMA-36)", () => {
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
    expect(blocked()).toBe(
      `${zh["expectedCreditLoss.fixFields"]} ${zh["expectedCreditLoss.explainBlocked"]}`,
    );
  });
});

type Reason = "incomplete" | "fixFields";
const blockedExplain = (language: Language, t: Text, why: Reason): BlockedExplain => ({
  language,
  label: t["expectedCreditLoss.explain"],
  reasonId: "expected-credit-loss-blocked",
  reason: `${t[`expectedCreditLoss.${why}`]} ${t["expectedCreditLoss.explainBlocked"]}`,
});

describe.each([
  ["zh", zh],
  ["en", en],
] as const)("expected credit loss's blocked ✦ in %s (UI-18)", (language, t) => {
  it("is reached by Tab while incomplete, described by its reason, and ignores Enter and click", async () => {
    at("");
    serve();
    prefer(language, false, "red");
    render(<App />);
    await screen.findByLabelText(t["expectedCreditLoss.field.faceValue"]);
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
