// FAMA-27 (D1017): the transfer-pricing page (MA-14), calculated in the browser; only the AI
// interpretation calls the API, with the inputs alone. Every cell is a hand-written constant.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ma14TransferPricing as ma14 } from "@erp/core/textbook";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { transferPricingEn as en } from "../src/management/transfer-pricing-labels-en.ts";
import { transferPricingZh as zh } from "../src/management/transfer-pricing-labels.ts";
import { ma14Inputs } from "../src/management/use-transfer-pricing.ts";
import { explainDescribedBy } from "./asset-interpret-blocked-support.ts";
import { prefer } from "./bank-reconciliation-support.ts";
import { bodies, serve } from "./cvp-stub.ts";
import {
  at,
  conflicts,
  explain,
  field,
  figures,
  noResult,
  rangeLines,
  rows,
} from "./transfer-pricing-support.ts";

beforeEach(() => at("?sample=MA-14"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const sampleZh = [
  ["口径", "转移价", "卖方利润变化", "买方利润变化", "卖方", "买方", "结果"],
  [
    "市价",
    "50.00",
    "+120,000.00，增加",
    "0.00，不变",
    "50.00 > 最低价 38.00，✓ 接受",
    "等于最高价 50.00，利润不变，✓ 接受",
    "✓ 转移",
  ],
  [
    "成本加成价",
    "52.50",
    "+145,000.00，增加",
    "−25,000.00，减少",
    "52.50 > 最低价 38.00，✓ 接受",
    "52.50 > 最高价 50.00，✗ 拒绝",
    "✗ 不转移 ⚠ 目标不一致",
  ],
  [
    "协商价",
    "44.00",
    "+60,000.00，增加",
    "+60,000.00，增加",
    "44.00 > 最低价 38.00，✓ 接受",
    "44.00 < 最高价 50.00，✓ 接受",
    "✓ 转移",
  ],
];

describe("transfer-pricing page: the MA-14 sample (FAMA-27)", () => {
  it("keeps the page's MA-14 sample equal to the textbook's", () => {
    expect(ma14Inputs).toEqual(ma14.inputs);
  });

  it("opens ?sample=MA-14 with every cell hand-calculated, reading nothing", async () => {
    const fetcher = serve();
    prefer("zh", true, "red");
    render(<App />);
    const group = await screen.findByRole("group", { name: "管理会计" });
    const link = within(group).getByRole("link", { name: "转移定价：利润中心之间的内部价格" });
    expect(link.getAttribute("href")).toBe("#/management/transfer-pricing");
    expect(rows(await figures(zh))).toEqual(sampleZh);
    expect(rangeLines()).toEqual([
      "最低价 38.00（单位变动成本 30.00 + 单位机会成本 8.00）",
      "最高价 50.00（买方外购价）",
      "公司整体利润变化：+120,000.00，增加",
    ]);
    expect(conflicts()).toEqual([
      "⚠ 目标不一致：这笔转移让公司整体利润增加 120,000.00，但按成本加成价 52.50，买方利润减少 25,000.00，买方经理会拒绝。",
    ]);
    // The market row's buyer is unchanged: never "增加".
    expect(sampleZh[1]?.[3]).not.toContain("增加");
    for (const key of ["description", "noJournal", "assumptions", "principlesMethods"] as const)
      expect(screen.getByText(zh[`transfer.${key}`])).toBeTruthy();
    // FLAKE-16: the sample is the first state; the address is cleaned by a later effect.
    await vi.waitFor(() => expect(window.location.hash).toBe("#/management/transfer-pricing"));
    const paths = fetcher.mock.calls.map(([url]) => new URL(String(url), "http://x").pathname);
    expect(
      paths.filter((path) => !["/api/v1/companies", "/api/v1/ai/status"].includes(path)),
    ).toEqual([]);
  });

  it("shows English in the green theme and lets AI interpret only the inputs", async () => {
    const fetcher = serve();
    prefer("en", false, "green");
    render(<App />);
    expect(rows(await figures(en)).slice(0, 2)).toEqual([
      [
        "Method",
        "Transfer price",
        "Seller's profit change",
        "Buyer's profit change",
        "Seller",
        "Buyer",
        "Outcome",
      ],
      [
        "Market",
        "50.00",
        "+120,000.00, up",
        "0.00, unchanged",
        "50.00 > the lowest price 38.00, ✓ accepts",
        "equal to the highest price 50.00, profit unchanged, ✓ accepts",
        "✓ transfer",
      ],
    ]);
    expect(conflicts()).toEqual([
      "⚠ Goal incongruence: the transfer leaves the company's profit up 120,000.00, but at the Cost-plus price 52.50 the buyer's profit is down 25,000.00, so the buyer's manager would refuse.",
    ]);
    expect(screen.queryByRole("heading", { name: en["transfer.principlesTitle"] })).toBeNull();
    fireEvent.click(explain(en));
    expect(await screen.findByText(interpretLabels.en.scopes.transferPricing.summary)).toBeTruthy();
    fireEvent.click(
      await screen.findByRole("button", { name: `✦ ${interpretLabels.en.demoSend}` }),
    );
    await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(1));
    const [sent] = bodies(fetcher, "/api/v1/ai/interpret") as [{ month: string }];
    expect(sent).toEqual({
      company: "DEFAULT",
      month: sent.month,
      scope: { kind: "transferPricing", inputs: ma14.inputs },
      teaching: false,
      language: "en",
    });
  });
});

describe("transfer-pricing page: inputs and errors (FAMA-27)", () => {
  it("puts a field's error beside it, read out, and blocks the results and ✦", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await figures(zh);
    const input = field(zh, "quantity");
    fireEvent.change(input, { target: { value: "1.5" } });
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toBe(zh["transfer.issue.invalid_integer"]);
    expect(input.parentElement?.contains(alert)).toBe(true);
    expect(input.getAttribute("aria-describedby")?.split(" ")).toContain(alert.id);
    expect(noResult(zh)).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
    expect(explainDescribedBy(zh["transfer.explain"], zh["transfer.explainBlocked"])).toBe(
      explain(zh),
    );
    expect(document.getElementById("transfer-blocked")?.textContent).toBe(
      zh["transfer.explainBlocked"],
    );
  });

  it("starts empty, without errors, and fills MA-14 from the button", async () => {
    at("");
    serve();
    prefer("zh", false, "red");
    render(<App />);
    const sample = await screen.findByRole("button", { name: zh["transfer.sample"] });
    expect(field(zh, "quantity").value).toBe("");
    expect(noResult(zh)).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
    expect(document.getElementById("transfer-blocked")?.textContent).toBe(
      `${zh["transfer.incomplete"]} ${zh["transfer.explainBlocked"]}`,
    );
    fireEvent.click(sample);
    expect(rows(await figures(zh))).toEqual(sampleZh);
  });
});

describe("transfer-pricing page: labels (FAMA-27)", () => {
  it("has the same keys in both languages and an interpret label for the scope", () => {
    expect(Object.keys(zh).sort()).toEqual(Object.keys(en).sort());
    for (const language of ["zh", "en"] as const)
      expect(interpretLabels[language].scopes.transferPricing.detail).toBeTruthy();
  });
});
