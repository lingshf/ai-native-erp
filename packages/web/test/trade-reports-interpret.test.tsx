import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { id, mockApi, reply, t } from "./support/trade-reports-api.ts";

// AI-06 ACs 6 and 8 (D864): the trade reports' interpret buttons need a month, send their page's
// scope, clear on a month change and return focus on Esc; both languages label every new scope.
const text = interpretLabels.zh;
const opener = () => screen.getByRole("button", { name: "✦ AI 解读" });
const panel = () => screen.queryByRole("complementary", { name: text.title });

/** The report API plus a demo AI that answers every interpretation; returns the bodies sent. */
function mockAi() {
  mockApi();
  const reports = globalThis.fetch;
  const sent: unknown[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>(async (path, init) => {
      if (String(path) === "/api/v1/ai/status")
        return reply({ provider: "demo", modes: ["draft", "explain", "intent", "interpret"] });
      if (String(path) !== "/api/v1/ai/interpret") return reports(path, init);
      sent.push(JSON.parse(String(init?.body)));
      return reply({ status: "answer", text: "演示解读：合成回答" });
    }),
  );
  return sent;
}
async function interpret() {
  fireEvent.click(opener());
  const aside = await screen.findByRole("complementary", { name: text.title });
  fireEvent.click(await within(aside).findByRole("button", { name: `✦ ${text.demoSend}` }));
  await within(aside).findByText("演示解读：合成回答");
  return aside;
}
const visit = (query: string) =>
  window.history.replaceState(null, "", `/#/trade-reports?company=DEFAULT${query}`);
const body = (scope: object, month = "2026-01") => ({
  company: "DEFAULT",
  month,
  scope,
  teaching: false,
  language: "zh",
});

beforeEach(() => window.localStorage.clear());
afterEach(() => {
  vi.unstubAllGlobals();
  window.history.replaceState(null, "", "/");
});

it("disables the button with the reason until a month is chosen", async () => {
  mockAi();
  visit("&view=ageing");
  render(<App />);
  await screen.findByRole("button", { name: "INV-HISTORY" });
  expect((opener() as HTMLButtonElement).matches(":disabled")).toBe(true);
  const hint = screen.getByText("选择月份后可解读");
  expect(opener().closest("fieldset")?.getAttribute("aria-describedby")).toBe(hint.id);
  fireEvent.change(screen.getByLabelText(t("trpt.month")), { target: { value: "2026-01" } });
  fireEvent.click(screen.getByRole("button", { name: t("trpt.apply") }));
  await waitFor(() => expect((opener() as HTMLButtonElement).matches(":disabled")).toBe(false));
  expect(screen.queryByText("选择月份后可解读")).toBeNull();
});

it("sends the ageing scope with the side, clears on a month change and returns focus on Esc", async () => {
  const sent = mockAi();
  visit("&month=2026-01&view=ageing&side=AP");
  render(<App />);
  await screen.findByRole("button", { name: "INV-HISTORY" });
  await interpret();
  expect(sent).toEqual([body({ kind: "ageing", side: "AP" })]);
  fireEvent.keyDown(panel() as HTMLElement, { key: "Escape" });
  expect(panel()).toBeNull();
  expect(document.activeElement).toBe(opener());
  await interpret();
  fireEvent.change(screen.getByLabelText(t("trpt.month")), { target: { value: "2026-02" } });
  fireEvent.click(screen.getByRole("button", { name: t("trpt.apply") }));
  await waitFor(() => expect(panel()).toBeNull());
  expect(screen.queryByText("演示解读：合成回答")).toBeNull();
});

it("says up front that ageing ignores a chosen party and sends the side only", async () => {
  const sent = mockAi();
  visit("&month=2026-01&view=ageing&side=AP&party=V1");
  render(<App />);
  await screen.findByRole("button", { name: "INV-HISTORY" });
  const aside = await interpret();
  expect(within(aside).getByText(text.scopes.ageing.summary)).toBeTruthy();
  expect(text.scopes.ageing.summary).toContain("不按往来单位筛选");
  expect(interpretLabels.en.scopes.ageing.summary).toContain("ignores the party filter");
  expect(sent).toEqual([body({ kind: "ageing", side: "AP" })]);
});

it("sends the reconciliation and open-item scopes; the open-items list has no button", async () => {
  const sent = mockAi();
  visit("&month=2026-01");
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: "INV-HISTORY" }));
  const detail = await screen.findByRole("region", { name: t("trpt.detail") });
  expect(screen.getAllByRole("button", { name: "✦ AI 解读" })).toHaveLength(1);
  expect(within(detail).getByRole("button", { name: "✦ AI 解读" })).toBe(opener());
  await interpret();
  fireEvent.click(screen.getByRole("button", { name: t("trpt.reconciliation") }));
  await screen.findByRole("table", { name: t("trpt.reconciliation") });
  await interpret();
  expect(sent).toEqual([body({ kind: "tradeItem", itemId: id }), body({ kind: "reconciliation" })]);
});

it("labels the new scopes in both languages with the same keys", () => {
  const keys = (value: object): string[] =>
    Object.entries(value).flatMap(([key, child]) =>
      typeof child === "object" && child ? keys(child).map((k) => `${key}.${k}`) : [key],
    );
  expect(keys(interpretLabels.en).sort()).toEqual(keys(interpretLabels.zh).sort());
  for (const language of ["zh", "en"] as const)
    for (const kind of ["ageing", "reconciliation", "tradeItem"] as const) {
      expect(interpretLabels[language].scopes[kind].summary).not.toBe("");
      expect(interpretLabels[language].scopes[kind].detail).not.toBe("");
    }
});
