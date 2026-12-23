// FAMA-16 (D935): the bank reconciliation page (FA-6), calculated in the browser; only the AI
// interpretation calls the API, with the inputs alone.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { BankReconciliationIssueCode } from "@erp/core/contracts/bank-reconciliation";
import { fa6BankReconciliation } from "@erp/core/textbook";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import {
  bankReconciliationEn as en,
  bankReconciliationZh as zh,
} from "../src/bank/bank-reconciliation-labels.ts";
import { fa6Inputs } from "../src/bank/use-bank-reconciliation.ts";
import { decimalText } from "../src/management/page-text.ts";
import { explainDescribedBy } from "./asset-interpret-blocked-support.ts";
import { bodies, serve } from "./cvp-stub.ts";
import { at, explain, input, prefer, type Text } from "./bank-reconciliation-support.ts";

beforeEach(() => at("?sample=FA-6"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const { expected } = fa6BankReconciliation;
const side = (t: Text, key: "bookSide" | "bankSide") =>
  screen.findByRole("table", { name: t[`bankReconciliation.${key}`] });
const rows = (element: HTMLElement) =>
  within(element)
    .getAllByRole("row")
    .map((row) => row.textContent);

/** A side as the page should show it, built from the interpret scope's JSON (AC4). */
function expectedSide(t: Text, language: "zh" | "en", key: "book" | "bank") {
  const figures = expected[key];
  const [add, less] =
    key === "book"
      ? (["bankCreditsNotBooked", "bankDebitsNotBooked"] as const)
      : (["depositsInTransit", "outstandingPayments"] as const);
  const amount = (value: string) => decimalText(value, language);
  const row = (label: string, value: string) => `${label}${amount(value)}`;
  const named = (template: string, table: typeof add | typeof less) =>
    template.replace("{table}", t[`bankReconciliation.table.${table}`]);
  return [
    row(t[`bankReconciliation.row.${key}Balance`], figures.balance),
    row(named(t["bankReconciliation.row.add"], add), figures.add),
    row(named(t["bankReconciliation.row.less"], less), figures.less),
    row(t["bankReconciliation.row.adjusted"], figures.adjusted),
  ];
}

describe("bank reconciliation page (FAMA-16)", () => {
  it("keeps the page's FA-6 sample equal to the textbook's", () => {
    expect(fa6Inputs).toEqual(fa6BankReconciliation.inputs);
  });

  it("opens ?sample=FA-6 with every cell equal to the interpret JSON, reading nothing", async () => {
    const fetcher = serve();
    prefer("zh", true, "red");
    render(<App />);
    const group = await screen.findByRole("group", { name: "日常记账" });
    expect(
      within(group).getByRole("link", { name: "银行存款余额调节表" }).getAttribute("href"),
    ).toBe("#/bank-reconciliation");
    expect(rows(await side(zh, "bookSide"))).toEqual(expectedSide(zh, "zh", "book"));
    expect(rows(await side(zh, "bankSide"))).toEqual(expectedSide(zh, "zh", "bank"));
    expect(rows(await side(zh, "bookSide")).at(-1)).toBe("调节后余额62,000.00");
    expect(screen.getByRole("status").textContent).toBe("已平衡");
    expect(input("企业已收、银行未收 第 1 笔：摘要").value).toBe("送存转账支票");
    for (const key of ["noJournal", "intro", "principlesChuji", "principlesOpenStax"] as const)
      expect(screen.getByText(zh[`bankReconciliation.${key}`])).toBeTruthy();
    expect(screen.getByRole("heading", { name: "会计原理" })).toBeTruthy();
    // FLAKE-16: the sample is the first state; the address is cleaned by a later effect.
    await vi.waitFor(() => expect(window.location.hash).toBe("#/bank-reconciliation"));
    const paths = fetcher.mock.calls.map(([url]) => new URL(String(url), "http://x").pathname);
    expect(
      paths.filter((path) => !["/api/v1/companies", "/api/v1/ai/status"].includes(path)),
    ).toEqual([]);
  });

  it("shows English in the green theme and lets AI interpret only the inputs", async () => {
    const fetcher = serve();
    prefer("en", false, "green");
    render(<App />);
    expect(rows(await side(en, "bankSide"))).toEqual(expectedSide(en, "en", "bank"));
    expect(screen.getByRole("status").textContent).toBe("Balanced");
    expect(
      screen.queryByRole("heading", { name: en["bankReconciliation.principlesTitle"] }),
    ).toBeNull();
    fireEvent.click(explain(en));
    expect(
      await screen.findByText(interpretLabels.en.scopes.bankReconciliation.summary),
    ).toBeTruthy();
    fireEvent.click(
      await screen.findByRole("button", { name: `✦ ${interpretLabels.en.demoSend}` }),
    );
    await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(1));
    const [sent] = bodies(fetcher, "/api/v1/ai/interpret") as [{ month: string }];
    expect(sent).toEqual({
      company: "DEFAULT",
      month: sent.month,
      scope: { kind: "bankReconciliation", inputs: fa6BankReconciliation.inputs },
      teaching: false,
      language: "en",
    });
  });

  it("says the difference in words, not by colour alone, and still lets AI interpret", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await side(zh, "bankSide");
    fireEvent.change(input("银行对账单余额"), { target: { value: "60250" } });
    expect(screen.getByRole("status").textContent).toBe(
      "仍有差额 −50.00，请检查记账错误或遗漏的未达账项",
    );
    expect(explain(zh).getAttribute("aria-disabled")).toBeNull();
  });

  it("puts a broken amount's error beside its row, hides the statement and blocks ✦", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await side(zh, "bookSide");
    const amount = input("银行已付、企业未付 第 2 笔：金额");
    fireEvent.change(amount, { target: { value: "0" } });
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toBe(zh["bankReconciliation.issue.not_positive"]);
    expect(amount.getAttribute("aria-describedby")).toBe(alert.id);
    expect(amount.closest("tr")?.contains(alert)).toBe(true);
    expect(screen.queryByRole("table", { name: zh["bankReconciliation.bookSide"] })).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
    expect(
      explainDescribedBy(
        zh["bankReconciliation.explain"],
        `${zh["bankReconciliation.incomplete"]} ${zh["bankReconciliation.explainBlocked"]}`,
      ),
    ).toBe(explain(zh));
    expect(screen.getByText(new RegExp(zh["bankReconciliation.explainBlocked"], "u"))).toBeTruthy();
  });

  it("adds up to 10 rows a table, never an 11th, and removes the row asked for", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await side(zh, "bookSide");
    const add = screen.getByRole("button", {
      name: "企业已付、银行未付：加一行",
    }) as HTMLButtonElement;
    for (let row = 3; row <= 11; row += 1) fireEvent.click(add);
    const table = screen.getByRole("table", { name: "企业已付、银行未付（银行一侧减）" });
    expect(within(table).getAllByRole("row")).toHaveLength(1 + 10);
    expect(add.disabled).toBe(true);
    expect(screen.getByText(zh["bankReconciliation.maxRows"])).toBeTruthy();
    expect(screen.queryByLabelText("企业已付、银行未付 第 11 笔：摘要")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "删除企业已付、银行未付第 1 笔" }));
    expect(add.disabled).toBe(false);
    expect(input("企业已付、银行未付 第 1 笔：摘要").value).toBe("开出支票 No.102");
  });

  it("starts empty without errors and fills FA-6 from the button", async () => {
    at("");
    serve();
    prefer("zh", false, "red");
    render(<App />);
    const sample = await screen.findByRole("button", { name: zh["bankReconciliation.sample"] });
    expect(screen.queryByRole("table", { name: zh["bankReconciliation.bookSide"] })).toBeNull();
    expect(screen.getAllByText(zh["bankReconciliation.none"])).toHaveLength(4);
    expect(document.querySelectorAll("[aria-invalid]")).toHaveLength(0);
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(sample);
    expect(rows(await side(zh, "bookSide"))).toEqual(expectedSide(zh, "zh", "book"));
  });

  it("has a label for every issue, table and verdict in both languages", () => {
    expect(Object.keys(zh).sort()).toEqual(Object.keys(en).sort());
    const codes: BankReconciliationIssueCode[] = [
      "invalid_memo",
      "invalid_decimal",
      "too_large",
      "not_positive",
      "items_out_of_range",
    ];
    const keys = [
      ...codes.map((code) => `issue.${code}`),
      ...[
        "bankCreditsNotBooked",
        "bankDebitsNotBooked",
        "depositsInTransit",
        "outstandingPayments",
      ].flatMap((table) => [`table.${table}`, `adjusts.${table}`]),
      ...["verdict.balanced", "verdict.unbalanced", "bookSide", "bankSide"],
    ].map((key) => `bankReconciliation.${key}`);
    for (const labels of [zh, en] as Record<string, string>[])
      for (const key of keys) expect(labels[key], key).toBeTruthy();
    for (const language of ["zh", "en"] as const)
      expect(interpretLabels[language].scopes.bankReconciliation.detail).toBeTruthy();
  });
});
