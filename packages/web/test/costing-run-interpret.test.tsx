import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { costingText } from "../src/costing-posting/costing-labels.ts";
import { type Language, preferenceStorageKey } from "../src/ui/index.ts";
import { companiesOf, json, stubFetch } from "./support/ai-origin.ts";
import { runDetail, runIds, type SourceType } from "./support/costing-run-details.ts";
import { company } from "./trade-orders-fixtures.ts";

// AI-22 AC5, AC6 (D1067): every recorded run's detail carries ✦ "explain this posting" in its title
// row, reversed or not; it sends only the run id, returns focus on Esc and discloses the whitelist.
const answer = "演示解读：合成回答";
const runPath = (runId: string) => `/api/v1/companies/${company.code}/costing-postings/${runId}`;
afterEach(() => {
  window.history.replaceState(null, "", "/");
  window.localStorage.clear();
});

/** Opens `runId`'s detail; `run` answers its read (undefined: never answers). */
function openRun(runId: string, run: () => Response | undefined, language: Language = "zh") {
  const teaching = language === "en";
  const theme = language === "en" ? "green" : "red";
  window.localStorage.setItem(preferenceStorageKey, JSON.stringify({ language, theme, teaching }));
  window.history.replaceState(null, "", `/#/costing-postings/${runId}`);
  const sent: unknown[] = [];
  const handler = (url: string, init?: RequestInit) => {
    const path = url.split("?")[0];
    if (path === "/api/v1/ai/status")
      return json({ provider: "demo", modes: ["draft", "explain", "intent", "interpret"] });
    if (path === "/api/v1/ai/interpret") {
      sent.push(JSON.parse(String(init?.body)));
      return json({ status: "answer", text: answer });
    }
    if (path === runPath(runId)) return run() ?? new Promise<Response>(() => {});
    if (path?.endsWith("/accounts")) return json({ items: [], nextCursor: null });
    return undefined;
  };
  stubFetch(handler, companiesOf(company));
  render(<App />);
  return sent;
}
const opener = (language: Language) => `✦ ${costingText(language)("costing.explainRun")}`;

const cases = [
  ["jobCosting", false, "zh"],
  ["processCosting", false, "en"],
  ["activityCosting", false, "zh"],
  ["jobCosting", true, "en"],
] as const satisfies readonly (readonly [SourceType, boolean, Language])[];

describe.each(cases)("%s run (reversed: %s) ✦ in %s", (sourceType, reversed, language) => {
  const text = interpretLabels[language];
  it("sits in the title row, sends only the run id and returns focus on Esc", async () => {
    const runId = runIds[sourceType];
    const sent = openRun(runId, () => json(runDetail(sourceType, reversed)), language);
    const button = await screen.findByRole("button", { name: opener(language) });
    const sourceRef = runDetail(sourceType).sourceRef;
    const heading = costingText(language)("costing.detail", { sourceRef, period: "2026-11" });
    expect(button.parentElement?.querySelector("h2")?.textContent).toBe(heading);
    expect(button.tabIndex).toBe(0);
    button.focus();
    fireEvent.click(button);
    const aside = await screen.findByRole("complementary", { name: text.title });
    expect(within(aside).getByText(text.scopes.costingRun.summary)).toBeTruthy();
    fireEvent.click(await within(aside).findByRole("button", { name: `✦ ${text.demoSend}` }));
    await within(aside).findByText(answer);
    expect(sent).toEqual([
      {
        company: company.code,
        month: "2026-11",
        scope: { kind: "costingRun", runId },
        teaching: language === "en",
        language,
      },
    ]);
    fireEvent.keyDown(aside, { key: "Escape" });
    expect(screen.queryByRole("complementary", { name: text.title })).toBeNull();
    expect(document.activeElement).toBe(button);
  });
});

it("shows no ✦ while the run loads or when its read fails", async () => {
  openRun(runIds.jobCosting, () => undefined);
  expect(await screen.findByRole("status")).toBeTruthy();
  expect(screen.queryByRole("button", { name: opener("zh") })).toBeNull();
});

it("shows no ✦ when the run cannot be read", async () => {
  openRun(runIds.processCosting, () => json({ code: "INTERNAL" }, 500));
  expect(await screen.findByRole("alert")).toBeTruthy();
  expect(screen.queryByRole("button", { name: opener("zh") })).toBeNull();
});

it("has the entry and disclosure wording in both languages", () => {
  for (const language of ["zh", "en"] as const) {
    expect(costingText(language)("costing.explainRun")).not.toBe("costing.explainRun");
    const { summary, detail } = interpretLabels[language].scopes.costingRun;
    expect(summary).not.toBe("");
    expect(detail).not.toBe("");
  }
});

/** AI-22's whitelist row by row (task book §2), each with the words the disclosure must use. */
const whitelist = {
  question: ["你的追问", "Your question"],
  teaching: ["教学模式", "teaching flag"],
  language: ["界面语言", "language"],
  currency: ["币种", "currency"],
  sourceType: ["来源类型", "source type"],
  period: ["期间", "period"],
  jobCount: ["订单数", "job count"],
  method: ["方法（加权平均或先进先出）", "method (weighted average or FIFO)"],
  amounts: ["总成本", "total cost"],
  lines: ["每行的借贷方向、金额与科目类别", "line's side, amount and account category"],
  reversed: ["是否已冲销", "whether it was reversed"],
  withheld: [
    "不发运行编号、批次号、凭证编号、记账日期",
    "No run id, batch number, journal id, accounting date",
  ],
} as const;

it("discloses exactly the whitelist in both languages, and names what is withheld", () => {
  for (const [index, language] of (["zh", "en"] as const).entries()) {
    const { detail } = interpretLabels[language].scopes.costingRun;
    for (const words of Object.values(whitelist)) expect(detail).toContain(words[index]);
  }
});
