// FAMA-16 (D935 AC3): the bank reconciliation page by keyboard alone, and every field's bound N
// passing and N+1 refused on the page — the same rule the HTTP and unit tests hold at their layers.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import {
  bankReconciliationEn as en,
  bankReconciliationZh as zh,
} from "../src/bank/bank-reconciliation-labels.ts";
import {
  type BlockedExplain,
  expectActivationIgnored,
  expectBlockedAndDescribed,
  expectPanelClosesWhenBlocked,
  type Language,
} from "./asset-interpret-blocked-support.ts";
import {
  at,
  explain,
  input,
  prefer,
  press,
  tab,
  tabTo,
  type Text,
  type,
} from "./bank-reconciliation-support.ts";
import { bodies, serve } from "./cvp-stub.ts";

beforeEach(() => at("?sample=FA-6"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const statement = () => screen.queryByRole("table", { name: zh["bankReconciliation.bookSide"] });
const memo = "企业已付、银行未付 第 3 笔：摘要";
const amount = "企业已付、银行未付 第 3 笔：金额";

describe("bank reconciliation by keyboard (FAMA-16)", () => {
  it("adds a row, removes one, edits an amount and opens ✦ with Tab, Enter and Space", async () => {
    const fetcher = serve();
    prefer("zh", false, "red");
    render(<App />);
    await screen.findByRole("table", { name: zh["bankReconciliation.bookSide"] });
    tabTo("企业已付、银行未付：加一行");
    press("Enter");
    expect(document.activeElement).toBe(input(memo));
    type("开出支票 No.103");
    tab();
    expect(document.activeElement).toBe(input(amount));
    type("50");
    expect(screen.getByRole("status").textContent).toBe(
      "仍有差额 −50.00，请检查记账错误或遗漏的未达账项",
    );
    tab();
    press(" ");
    expect(screen.queryByLabelText(memo)).toBeNull();
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "企业已付、银行未付：加一行" }),
    );
    expect(screen.getByRole("status").textContent).toBe("已平衡");
    tabTo(`✦ ${zh["bankReconciliation.explain"]}`);
    press("Enter");
    await screen.findByRole("button", { name: `✦ ${interpretLabels.zh.demoSend}` });
    tabTo(`✦ ${interpretLabels.zh.demoSend}`);
    press(" ");
    await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(1));
  });

  it("edits a balance by keyboard and shows its error beside it", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await screen.findByRole("table", { name: zh["bankReconciliation.bookSide"] });
    const book = tabTo(zh["bankReconciliation.bookBalance"]);
    type("52000.001");
    expect(screen.getByRole("alert").textContent).toBe(
      zh["bankReconciliation.issue.invalid_decimal"],
    );
    expect(book.getAttribute("aria-invalid")).toBe("true");
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
  });
});

/** [label, the bound N, N+1, the issue N+1 gets] for each kind of field (D911 ①: compared as text). */
const bounds = [
  ["企业已收、银行未收 第 1 笔：摘要", "契".repeat(40), "契".repeat(41), "invalid_memo"],
  [
    "企业已收、银行未收 第 1 笔：摘要",
    ` ${"a".repeat(38)} `,
    ` ${"a".repeat(39)} `,
    "invalid_memo",
  ],
  ["企业已收、银行未收 第 1 笔：摘要", "𠀀".repeat(40), "𠀀".repeat(41), "invalid_memo"],
  ["企业已收、银行未收 第 1 笔：金额", "1000000000000.00", "1000000000000.01", "too_large"],
  ["企业已收、银行未收 第 1 笔：金额", "0.01", "0.00", "not_positive"],
  ["企业已收、银行未收 第 1 笔：金额", "8000.25", "8000.255", "invalid_decimal"],
  [zh["bankReconciliation.bankBalance"], "-1000000000000.00", "-1000000000000.01", "too_large"],
  [zh["bankReconciliation.bookBalance"], "1000000000000", "10000000000000", "invalid_decimal"],
] as const;

describe("bank reconciliation field bounds (FAMA-16)", () => {
  it.each(bounds)("%s takes N and refuses N+1", async (label, n, over, code) => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await screen.findByRole("table", { name: zh["bankReconciliation.bookSide"] });
    input(label).focus();
    type(n);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(statement()).toBeTruthy();
    expect(explain(zh).getAttribute("aria-disabled")).toBeNull();
    type(over);
    expect(screen.getByRole("alert").textContent).toBe(zh[`bankReconciliation.issue.${code}`]);
    expect(statement()).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
  });

  it("refuses a memo of spaces only", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await screen.findByRole("table", { name: zh["bankReconciliation.bookSide"] });
    input("企业已收、银行未收 第 1 笔：摘要").focus();
    type("   ");
    expect(screen.getByRole("alert").textContent).toBe(zh["bankReconciliation.issue.invalid_memo"]);
  });
});

const blockedExplain = (language: Language, t: Text): BlockedExplain => ({
  language,
  label: t["bankReconciliation.explain"],
  reasonId: "bank-reconciliation-blocked",
  reason: `${t["bankReconciliation.incomplete"]} ${t["bankReconciliation.explainBlocked"]}`,
});

describe.each([
  ["zh", zh],
  ["en", en],
] as const)("bank reconciliation's blocked ✦ in %s (UI-18, D1277)", (language, t) => {
  it("is reached by Tab, described by its reason, and ignores Enter and click", async () => {
    at("");
    serve();
    prefer(language, false, "red");
    render(<App />);
    await screen.findByRole("button", { name: t["bankReconciliation.sample"] });
    const page = blockedExplain(language, t);
    expectActivationIgnored(page, expectBlockedAndDescribed(page));
  });

  it("closes the open panel when an amount becomes 0", async () => {
    serve();
    prefer(language, false, "red");
    render(<App />);
    await screen.findByRole("table", { name: t["bankReconciliation.bookSide"] });
    const amount = document.getElementById("bank-reconciliation-bankDebitsNotBooked-2-amount");
    await expectPanelClosesWhenBlocked(blockedExplain(language, t), () =>
      fireEvent.change(amount as HTMLElement, { target: { value: "0" } }),
    );
  });
});
