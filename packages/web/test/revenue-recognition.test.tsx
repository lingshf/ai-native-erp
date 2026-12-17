// FAMA-41 (D1103): the revenue recognition page — FA-21's deep link, the claims the page may make,
// the field rules and the ✦ state table (task "入口与提示的状态转换"). Races are in the -races file.
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { revenueRecognitionEn as en } from "../src/revenue/revenue-recognition-labels-en.ts";
import { revenueRecognitionZh as zh } from "../src/revenue/revenue-recognition-labels.ts";
import {
  answer,
  collapse,
  explain,
  field,
  open,
  openAndSend,
  panel,
  rowField,
  satisfiedBox,
  sentBodies,
  stale,
  type Text,
  type,
} from "./revenue-recognition-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const text = () => document.querySelector(".revenue")?.textContent ?? "";
const resultTable = () => document.querySelector(".revenue-table");

/** FA-21 with every obligation unperformed and nothing received: case 8 (gap 0, not "no balance"). */
function case8() {
  fireEvent.click(satisfiedBox(0));
  type(rowField(1, "progress"), "0");
  type(rowField(2, "progress"), "0");
  type(field(zh, "received"), "0");
}

describe("FAMA-41 revenue recognition page", () => {
  it("opens FA-21 from ?sample=FA-21: the main case, once rounded, then drops the parameter", async () => {
    await open("?sample=FA-21");
    expect(field(zh, "transactionPrice").value).toBe("100000.00");
    expect(rowField(0, "name").value).toBe("设备");
    expect(text()).toContain("77,083.34");
    expect(text()).toContain("12,916.66");
    expect(text()).toContain(zh["revenue.assumption"]);
    await vi.waitFor(() => expect(window.location.hash).toBe("#/revenue-recognition"));
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S57 rule 2)", async (language, t) => {
    await open("?sample=FA-21", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.revenueRecognition;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["revenue.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["revenue.privacy"])).toBeTruthy();
  });

  it("case 2 has no discount sentence and names the asset side with assumption S", async () => {
    await open("?sample=FA-21");
    type(field(zh, "transactionPrice"), "120000");
    expect(text()).toContain("92,500.00");
    expect(text()).not.toContain("折扣");
    expect(text()).not.toContain("溢价");
    expect(text()).not.toContain("合同负债");
    expect(text()).toContain("合同资产或应收");
    expect(text()).toContain(zh["revenue.assumption"]);
  });

  it("case 8 says only that the two are equal, shows assumption S and claims no balance", async () => {
    await open("?sample=FA-21");
    case8();
    expect(text()).toContain(zh["revenue.gap.equal"]);
    expect(text()).toContain(zh["revenue.assumption"]);
    expect(text()).toContain(zh["revenue.outOfScope"]);
    for (const claim of ["无合同余额", "没有合同负债", "没有应收", "合同负债", "合同资产", "平均"])
      expect(text()).not.toContain(claim);
  });

  it("reports a field that does not fit the method, and progress over 100", async () => {
    await open("?sample=FA-21");
    type(rowField(0, "progress"), "10");
    expect(screen.getByText(zh["revenue.issue.not_applicable.progress"])).toBeTruthy();
    fireEvent.click(satisfiedBox(1));
    expect(screen.getByText(zh["revenue.issue.not_applicable.satisfied"])).toBeTruthy();
    type(rowField(2, "progress"), "100.01");
    expect(rowField(2, "progress").getAttribute("aria-invalid")).toBe("true");
    expect(resultTable()).toBeNull();
  });

  it("keeps one to five obligations", async () => {
    await open();
    const add = screen.getByRole("button", { name: zh["revenue.addRow"] }) as HTMLButtonElement;
    const remove = () =>
      screen.getByRole("button", { name: "删除履约义务 1" }) as HTMLButtonElement;
    expect(remove().disabled).toBe(true);
    for (let n = 1; n < 5; n += 1) fireEvent.click(add);
    expect(add.disabled).toBe(true);
    expect(document.getElementById("revenue-4-ssp")).toBeTruthy();
    fireEvent.click(remove());
    expect(add.disabled).toBe(false);
    expect(document.getElementById("revenue-4-ssp")).toBeNull();
  });
});

describe("FAMA-41 ✦ state table", () => {
  it("an incomplete form blocks a closed ✦ with the reason; clicks open nothing", async () => {
    const fetcher = await open();
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["revenue.incomplete"]);
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("a field error hides the old result, closes the open panel and blocks ✦ (D1273 ②)", async () => {
    const fetcher = await open("?sample=FA-21");
    await openAndSend(fetcher);
    await screen.findByText("演示解读");
    const price = field(zh, "transactionPrice");
    price.focus();
    type(price, "12x");
    expect(resultTable()).toBeNull();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(price);
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["revenue.fixFields"]);
    fireEvent.click(explain());
    expect(panel()).toBeNull();
  });

  it("sends the page's current input without names, and ✦ is usable once calculated", async () => {
    const fetcher = await open("?sample=FA-21");
    type(field(zh, "received"), "95000");
    expect(explain().getAttribute("aria-disabled")).toBeNull();
    await openAndSend(fetcher);
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toMatchObject({ kind: "revenueRecognition" });
    expect(JSON.stringify(body?.scope)).toContain('"received":"95000"');
    expect(JSON.stringify(body)).not.toContain("设备");
  });

  it("a changed input marks the answer stale; changing it back clears the notice", async () => {
    const fetcher = await open("?sample=FA-21");
    await openAndSend(fetcher);
    await screen.findByText("演示解读");
    expect(stale()).toBe("");
    type(field(zh, "received"), "90000");
    expect(stale()).toBe("");
    type(field(zh, "received"), "80000");
    expect(stale()).toBe(zh["revenue.stale"]);
    expect(answer("演示解读")).toBeTruthy();
    type(field(zh, "received"), "90000.0");
    expect(stale()).toBe("");
  });

  it("loading FA-21 counts as changing the input", async () => {
    const fetcher = await open("?sample=FA-21");
    type(field(zh, "transactionPrice"), "120000");
    await openAndSend(fetcher);
    await screen.findByText("演示解读");
    fireEvent.click(screen.getByRole("button", { name: zh["revenue.sample"] }));
    expect(field(zh, "transactionPrice").value).toBe("100000.00");
    expect(stale()).toBe(zh["revenue.stale"]);
    collapse();
    expect(stale()).toBe("");
  });
});
