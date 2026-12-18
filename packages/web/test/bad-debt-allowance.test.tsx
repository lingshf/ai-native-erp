// FAMA-18 (D944, D945): the bad debt allowance page (FA-7), calculated in the browser; only the AI
// interpretation calls the API, with the inputs alone.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  type BadDebtAllowanceField,
  badDebtAllowanceFieldIssue,
} from "@erp/core/contracts/bad-debt-allowance";
import type { BadDebtAllowanceExpectation } from "@erp/core/textbook";
import { fa7BadDebtAllowance as fa7, fa7Contrasts } from "@erp/core/textbook";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import {
  badDebtAllowanceEn as en,
  badDebtAllowanceZh as zh,
} from "../src/receivables/bad-debt-allowance-labels.ts";
import { fa7Inputs } from "../src/receivables/use-bad-debt-allowance.ts";
import {
  at,
  cell,
  explain,
  fill,
  losses,
  noLosses,
  rows,
  setExisting,
  type Text,
} from "./bad-debt-allowance-support.ts";
import { prefer } from "./bank-reconciliation-support.ts";
import { bodies, serve } from "./cvp-stub.ts";

beforeEach(() => at("?sample=FA-7"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

/** The loss table as the page should show it, built from the interpret scope's JSON (AC). */
function expectedRows(t: Text, language: "zh" | "en", figures: BadDebtAllowanceExpectation) {
  const n = (value: string) => decimalText(value, language);
  return [
    ...figures.buckets.map((b) => [b.label, n(b.balance), n(b.rate), n(b.estimatedLoss)]),
    [t["badDebt.total"], n(figures.totalReceivables), "", n(figures.requiredAllowance)],
  ];
}

describe("bad debt allowance page: results (FAMA-18)", () => {
  it("keeps the page's FA-7 sample equal to the textbook's", () => {
    expect(fa7Inputs).toEqual(fa7.inputs);
  });

  it("opens ?sample=FA-7 with every figure equal to the interpret JSON, reading nothing", async () => {
    const fetcher = serve();
    prefer("zh", true, "red");
    render(<App />);
    const group = await screen.findByRole("group", { name: "收入、所得税与坏账" });
    expect(
      within(group).getByRole("link", { name: "坏账准备（账龄分析法）" }).getAttribute("href"),
    ).toBe("#/bad-debt-allowance");
    expect(rows(await losses(zh))).toEqual(expectedRows(zh, "zh", fa7.expected));
    expect(document.querySelector(".bad-debt-figure")?.textContent).toBe("计提 3,405.78");
    expect(screen.getByText("应有余额 10,205.78 − 调整前余额 6,800.00")).toBeTruthy();
    const journal = screen.getByRole("region", { name: "分录预览" });
    expect(journal.textContent).toContain("借：信用减值损失3,405.78贷：坏账准备3,405.78");
    expect(journal.textContent).toContain("仅预览，不记账。");
    expect(screen.getByText("应收款项账面价值 271,371.87；准备占应收比例 3.62%")).toBeTruthy();
    for (const key of ["noJournal", "rounding", "principlesRequired", "principlesDebit"] as const)
      expect(screen.getByText(zh[`badDebt.${key}`])).toBeTruthy();
    // FLAKE-16: the sample is the first state; the address is cleaned by a later effect.
    await vi.waitFor(() => expect(window.location.hash).toBe("#/bad-debt-allowance"));
    const paths = fetcher.mock.calls.map(([url]) => new URL(String(url), "http://x").pathname);
    expect(
      paths.filter((path) => !["/api/v1/companies", "/api/v1/ai/status"].includes(path)),
    ).toEqual([]);
  });

  it("shows English in the green theme and lets AI interpret only the inputs", async () => {
    const fetcher = serve();
    prefer("en", false, "green");
    render(<App />);
    expect(rows(await losses(en))).toEqual(expectedRows(en, "en", fa7.expected));
    expect(screen.queryByRole("heading", { name: en["badDebt.principlesTitle"] })).toBeNull();
    expect(screen.getByRole("region", { name: "Journal preview" }).textContent).toContain(
      "Dr Bad debt expense3,405.78Cr Allowance for doubtful accounts3,405.78",
    );
    fireEvent.click(explain(en));
    expect(
      await screen.findByText(interpretLabels.en.scopes.badDebtAllowance.summary),
    ).toBeTruthy();
    fireEvent.click(
      await screen.findByRole("button", { name: `✦ ${interpretLabels.en.demoSend}` }),
    );
    await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(1));
    const [sent] = bodies(fetcher, "/api/v1/ai/interpret") as [{ month: string }];
    expect(sent).toEqual({
      company: "DEFAULT",
      month: sent.month,
      scope: { kind: "badDebtAllowance", inputs: fa7.inputs },
      teaching: false,
      language: "en",
    });
  });
});

describe("bad debt allowance page: the adjustment's direction (FAMA-18)", () => {
  it.each([
    ["reversal", "转回 1,794.22", "借：坏账准备1,794.22贷：信用减值损失1,794.22"],
    ["debitBalance", "计提 10,705.78", "借：信用减值损失10,705.78贷：坏账准备10,705.78"],
    ["none", "无需调整 0.00", "分录预览无需调整仅预览，不记账。"],
  ] as const)("shows the %s contrast in words and as an entry", async (name, figure, entry) => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await losses(zh);
    setExisting(zh, fa7Contrasts[name].inputs.existingAllowance);
    expect(document.querySelector(".bad-debt-figure")?.textContent).toBe(figure);
    expect(screen.getByRole("region", { name: "分录预览" }).textContent).toContain(entry);
    expect(explain(zh).getAttribute("aria-disabled")).toBeNull();
  });

  it("says the ratio does not apply when there are no receivables", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await losses(zh);
    fill(zh, fa7Contrasts.noReceivables.inputs);
    expect(rows(await losses(zh))).toEqual(
      expectedRows(zh, "zh", fa7Contrasts.noReceivables.expected),
    );
    expect(
      screen.getByText("应收款项账面价值 0.00；准备占应收比例 应收余额为 0，不适用"),
    ).toBeTruthy();
  });
});

describe("bad debt allowance page: inputs and errors (FAMA-18)", () => {
  it.each([
    ["rate", "100.01", "不能超过 100。"],
    ["balance", "-1", "请输入不小于 0、最多 2 位小数的数字。"],
    ["label", "   ", "名称填 1–40 个字，不能全是空格。"],
  ] as const)(
    "puts %s's error beside it, hides the results and blocks ✦",
    async (key, value, text) => {
      serve();
      prefer("zh", false, "red");
      render(<App />);
      await losses(zh);
      const input = cell(zh, 2, key);
      fireEvent.change(input, { target: { value } });
      const alert = screen.getByRole("alert");
      expect(alert.textContent).toBe(text);
      expect(input.getAttribute("aria-describedby")).toBe(alert.id);
      expect(input.getAttribute("aria-invalid")).toBe("true");
      expect(input.parentElement?.contains(alert)).toBe(true);
      expect(noLosses(zh)).toBeNull();
      expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
      expect(
        screen.getByRole("button", {
          name: `✦ ${zh["badDebt.explain"]}`,
          description: `${zh["badDebt.incomplete"]} ${zh["badDebt.explainBlocked"]}`,
        }),
      ).toBe(explain(zh));
    },
  );

  it("takes a negative balance before adjustment and says so", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await losses(zh);
    expect(screen.getByText("借方余额填负数。")).toBeTruthy();
    setExisting(zh, "-0.001");
    expect(screen.getByRole("alert").textContent).toBe("请输入最多 2 位小数的数字。");
  });

  it("adds up to eight buckets, then disables Add and says why; removing all says 1–8", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await losses(zh);
    const add = screen.getByRole("button", { name: "加一组" }) as HTMLButtonElement;
    for (let row = 6; row <= 8; row += 1) fireEvent.click(add);
    expect(add.disabled).toBe(true);
    expect(screen.getByText("最多 8 个账龄组。")).toBeTruthy();
    for (let row = 8; row >= 1; row -= 1)
      fireEvent.click(screen.getByRole("button", { name: `删除第 ${row} 组` }));
    expect(screen.getByRole("alert").textContent).toBe("请填 1–8 个账龄组。");
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
  });

  it("starts with one empty bucket and no errors, and fills FA-7 from the button", async () => {
    at("");
    serve();
    prefer("zh", false, "red");
    render(<App />);
    const sample = await screen.findByRole("button", { name: zh["badDebt.sample"] });
    expect(document.querySelectorAll(".bad-debt-table tbody tr")).toHaveLength(1);
    expect(noLosses(zh)).toBeNull();
    expect(document.querySelectorAll("[aria-invalid]")).toHaveLength(0);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(sample);
    expect(rows(await losses(zh))).toEqual(expectedRows(zh, "zh", fa7.expected));
  });
});

describe("bad debt allowance page: labels (FAMA-18)", () => {
  it("has the same keys in both languages and an interpret label for the scope", () => {
    expect(Object.keys(zh).sort()).toEqual(Object.keys(en).sort());
    for (const language of ["zh", "en"] as const)
      expect(interpretLabels[language].scopes.badDebtAllowance.detail).toBeTruthy();
  });
});

describe("S75 ⑤ signed fields' keyboard (D1289)", () => {
  it("t1: the label and fields the core lets go negative get the full keyboard, the rest decimal", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await losses(zh);
    const inputs = [...document.querySelectorAll<HTMLInputElement>("input[id^='bad-debt-']")];
    expect(inputs.length).toBeGreaterThan(0);
    for (const input of inputs) {
      const field = input.id.split("-").at(-1) as BadDebtAllowanceField;
      const signed = field !== "label" && badDebtAllowanceFieldIssue(field, "-1") === undefined;
      expect(input.getAttribute("inputmode"), input.id).toBe(
        field === "label" || signed ? "text" : "decimal",
      );
    }
  });
});
