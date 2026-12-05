// FAMA-16 (D935 AC3): the bank reconciliation page by keyboard alone, and every field's bound N
// passing and N+1 refused on the page — the same rule the HTTP and unit tests hold at their layers.
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { bankReconciliationZh as zh } from "../src/bank/bank-reconciliation-labels.ts";
import {
  at,
  explain,
  input,
  prefer,
  press,
  tab,
  tabTo,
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
    expect(explain(zh).disabled).toBe(true);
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
    expect(explain(zh).disabled).toBe(false);
    type(over);
    expect(screen.getByRole("alert").textContent).toBe(zh[`bankReconciliation.issue.${code}`]);
    expect(statement()).toBeNull();
    expect(explain(zh).disabled).toBe(true);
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
