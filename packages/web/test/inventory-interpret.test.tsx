import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { type Language, preferenceStorageKey } from "../src/ui/index.ts";
import { companiesOf, json, stubFetch } from "./support/ai-origin.ts";
import { company } from "./trade-orders-fixtures.ts";

// AI-15 AC8 (D995): the inventory item detail carries ✦ in its header; it sends the product and
// the as-of day it shows, returns focus on Esc, and its disclosure lists the whitelist.
const answer = "演示解读：合成回答";
const opens = { zh: "✦ AI 解读这项存货", en: "✦ Interpret this item" } as const;
const root = "/api/v1/trade/inventory";
const widget = { product: "WIDGET", name: "Fictional widget", quantityMicros: 1, valueMinor: 1 };

const dialogStub = {
  showModal: HTMLDialogElement.prototype.showModal,
  close: HTMLDialogElement.prototype.close,
};
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    this.open = false;
  };
});
afterAll(() => Object.assign(HTMLDialogElement.prototype, dialogStub));
afterEach(() => {
  window.history.replaceState(null, "", "/");
  window.localStorage.clear();
});

/** Opens WIDGET's detail at `query` with the demo AI answering every interpretation. */
function openDetail(language: Language, theme: "red" | "green", query: string) {
  const teaching = theme === "green";
  window.localStorage.setItem(preferenceStorageKey, JSON.stringify({ language, theme, teaching }));
  window.history.replaceState(null, "", `/#/inventory?product=WIDGET${query}`);
  const sent: unknown[] = [];
  const page = (items: unknown[]) => json({ items, nextCursor: null });
  stubFetch(companiesOf(company), (url, init) => {
    const path = url.split("?")[0];
    if (path === "/api/v1/ai/status")
      return json({ provider: "demo", modes: ["draft", "explain", "intent", "interpret"] });
    if (path === "/api/v1/ai/interpret") {
      sent.push(JSON.parse(String(init?.body)));
      return json({ status: "answer", text: answer });
    }
    if (path === root) return page([widget]);
    if (path === `${root}/WIDGET`) return json(widget);
    if (path === `${root}/WIDGET/movements` || path === `${root}/WIDGET/layers`) return page([]);
    return undefined;
  });
  render(<App />);
  return sent;
}

const thisMonth = () => new Date().toISOString().slice(0, 7);

describe.each([
  ["zh", "red", "", null],
  ["en", "green", "&asOf=2026-06-04", "2026-06-04"],
] as const)("inventory item ✦ in %s on %s", (language, theme, query, asOf) => {
  const text = interpretLabels[language];
  it("sends the product and the shown day, and returns focus on Esc", async () => {
    const sent = openDetail(language, theme, query);
    const header = (await screen.findByRole("dialog")).querySelector("header") as HTMLElement;
    const opener = await within(header).findByRole("button", { name: opens[language] });
    expect(opener.tabIndex).toBe(0);
    opener.focus();
    fireEvent.click(opener);
    const aside = await screen.findByRole("complementary", { name: text.title });
    expect(within(aside).getByText(text.scopes.inventoryItem.summary)).toBeTruthy();
    fireEvent.click(await within(aside).findByRole("button", { name: `✦ ${text.demoSend}` }));
    await within(aside).findByText(answer);
    const scope = asOf
      ? { kind: "inventoryItem", product: "WIDGET", asOf }
      : { kind: "inventoryItem", product: "WIDGET" };
    expect(sent).toEqual([
      {
        company: "DEFAULT",
        month: asOf ? asOf.slice(0, 7) : thisMonth(),
        scope,
        teaching: theme === "green",
        language,
      },
    ]);
    fireEvent.keyDown(aside, { key: "Escape" });
    expect(screen.queryByRole("complementary", { name: text.title })).toBeNull();
    expect(document.activeElement).toBe(opener);
  });
});

/** AI-15's whitelist row by row (task book §2), each with the words the disclosure must use. */
const whitelist = {
  question: ["你的追问", "Your question"],
  teaching: ["教学模式", "teaching flag"],
  language: ["界面语言", "language"],
  asOf: ["查询日", "as-of day"],
  balance: ["结存与平均成本", "balance and average cost"],
  movementsByKind: ["各类型收发的笔数、数量与金额", "count, quantity and value per movement kind"],
  layers: ["前 10 个剩余成本层", "first 10 open cost layers"],
  omittedLayers: ["未列出", "not listed"],
  exhaustedLayers: ["已用完", "used up"],
  layersAreCurrent: ["不按查询日回溯", "not rolled back"],
} as const;

it("discloses exactly the whitelist in both languages, and names what is withheld", () => {
  for (const [index, language] of (["zh", "en"] as const).entries()) {
    const { summary, detail } = interpretLabels[language].scopes.inventoryItem;
    for (const words of Object.values(whitelist)) expect(detail).toContain(words[index]);
    expect(summary).toContain(
      ["不含产品名称、单号与往来单位", "no product name, document numbers or parties"][index],
    );
  }
});
