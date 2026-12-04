import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { preferenceStorageKey } from "../src/ui/index.ts";
import {
  run,
  world as fxWorld,
  reset as resetFx,
  serve as serveFx,
} from "./fx-revaluations-fixtures.ts";
import { prefer } from "./fx-rates-steps.tsx";
import { section, t as fx } from "./fx-revaluations-steps.tsx";
import { reset as resetTax, serve as serveTax } from "./tax-settlement-fixtures.ts";
import { change, input, preparePage, ready } from "./tax-settlement-steps.tsx";

// AI-12 AC7 (D893, D894): the tax page's ✦ needs a complete period, the revaluation history's ✦
// targets the run whose lines are open; both send their scope, clear on another target and return
// focus on Esc; both languages label the new scopes.
preparePage();
const text = interpretLabels.zh;
const answer = "演示解读：合成回答";
const panel = () => screen.queryByRole("complementary", { name: text.title });

/** Routes the AI status and interpret calls to a demo answer, the rest to the page's world. */
function withAi() {
  const page = globalThis.fetch;
  const sent: unknown[] = [];
  vi.stubGlobal("fetch", async (path: string, init?: RequestInit) => {
    if (String(path) === "/api/v1/ai/status")
      return Response.json({
        provider: "demo",
        modes: ["draft", "explain", "intent", "interpret"],
      });
    if (String(path) !== "/api/v1/ai/interpret") return page(path, init);
    sent.push(JSON.parse(String(init?.body)));
    return Response.json({ status: "answer", text: answer });
  });
  return sent;
}

async function interpret(opener: HTMLElement) {
  expect(opener.tabIndex).toBe(0);
  fireEvent.click(opener);
  const aside = await screen.findByRole("complementary", { name: text.title });
  fireEvent.click(await within(aside).findByRole("button", { name: `✦ ${text.demoSend}` }));
  await within(aside).findByText(answer);
  return aside;
}
const body = (month: string, scope: object) => ({
  company: "DEFAULT",
  month,
  scope,
  teaching: false,
  language: "zh",
});

describe("tax statement ✦", () => {
  const opener = () => screen.getByRole<HTMLButtonElement>("button", { name: "✦ AI 解读" });
  function openTax() {
    resetTax();
    serveTax();
    const sent = withAi();
    const preferences = { language: "zh", theme: "red", teaching: false };
    window.localStorage.setItem(preferenceStorageKey, JSON.stringify(preferences));
    window.history.replaceState(null, "", "/#/tax-settlements?period=2026-09");
    render(<App />);
    return sent;
  }

  it("is disabled with the reason while the period is incomplete", async () => {
    openTax();
    await ready();
    expect(opener().matches(":disabled")).toBe(false);
    change("tax-period", "2026-");
    expect(opener().matches(":disabled")).toBe(true);
    const hint = screen.getByText("选择税期后可解读");
    expect(opener().closest("fieldset")?.getAttribute("aria-describedby")).toBe(hint.id);
    expect(opener().closest("fieldset")?.getAttribute("style")).not.toMatch(/#[0-9a-f]{3}/iu);
    change("tax-period", "2026-08");
    expect(opener().matches(":disabled")).toBe(false);
    expect(screen.queryByText("选择税期后可解读")).toBeNull();
  });

  it("sends the period, returns focus on Esc and clears on another period", async () => {
    const sent = openTax();
    await ready();
    await interpret(opener());
    expect(sent).toEqual([body("2026-09", { kind: "taxStatement" })]);
    fireEvent.keyDown(panel() as HTMLElement, { key: "Escape" });
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(opener());
    await interpret(opener());
    change("tax-period", "2026-08");
    await waitFor(() => expect(panel()).toBeNull());
    expect(screen.queryByText(answer)).toBeNull();
    expect(input("tax-period").value).toBe("2026-08");
  });
});

describe("revaluation run ✦", () => {
  it("targets the open run in its month, returns focus on Esc and clears on another run", async () => {
    resetFx();
    fxWorld.runs = [run(2, { revaluationDate: "2026-07-31" }), run(1)];
    serveFx();
    const sent = withAi();
    prefer("zh", false);
    window.history.replaceState(null, "", "/#/fx-revaluations?company=DEFAULT");
    render(<App />);
    const history = await section(fx("fx.history"));
    const [july, june] = await history.findAllByRole("button", { name: fx("fx.lines") });
    fireEvent.click(june as HTMLElement);
    const lines = await section(fx("fx.lines.title", { runId: "R-1" }));
    const opener = () => lines.getByRole("button", { name: "✦ AI 解读" });
    await interpret(opener());
    expect(sent).toEqual([body("2026-06", { kind: "fxRevaluation", runId: "R-1" })]);
    fireEvent.keyDown(panel() as HTMLElement, { key: "Escape" });
    expect(document.activeElement).toBe(opener());
    await interpret(opener());
    fireEvent.click(july as HTMLElement);
    await section(fx("fx.lines.title", { runId: "R-2" }));
    await waitFor(() => expect(panel()).toBeNull());
    expect(screen.queryByText(answer)).toBeNull();
  });
});

it("labels the tax and revaluation scopes in both languages", () => {
  for (const language of ["zh", "en"] as const)
    for (const kind of ["taxStatement", "fxRevaluation"] as const) {
      expect(interpretLabels[language].scopes[kind].summary).not.toBe("");
      expect(interpretLabels[language].scopes[kind].detail).not.toBe("");
    }
});
