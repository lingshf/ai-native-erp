import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { aiDemoExamples } from "@erp/core/contracts/ai-assistant";
import { AiPanel } from "../src/AiPanel.tsx";
import { aiStatusLabels } from "../src/ai-panel/ai-status-labels.ts";
import { label, type Language } from "../src/ui/index.ts";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const candidate = {
  status: "candidate",
  rationale: "Demo script",
  draft: {
    id: "00000000-0000-4000-8000-000000000001",
    revision: 0,
    sourceRef: "AI-DEMO",
    date: "2026-01-01",
    memo: "Demo: rent paid in cash",
    kind: "normal",
    operation: "journal",
    originalId: null,
    headerDimensions: {},
    lines: [
      { account: "5000", debit: "3000", credit: "0", dimensions: {}, suspense: null },
      { account: "1000", debit: "0", credit: "3000", dimensions: {}, suspense: null },
    ],
  },
};
function serve(status: unknown) {
  const fetcher = vi.fn<typeof fetch>(async (path) => {
    const url = String(path);
    if (url === "/api/v1/ai/status") return status instanceof Response ? status : json(status);
    if (url === "/api/v1/ai/explain") return json({ text: "Demo explanation: fixed" });
    return json(candidate);
  });
  vi.stubGlobal("fetch", fetcher);
  return fetcher;
}
const panel = (language: Language, teaching = true) =>
  render(
    <AiPanel
      company="AI"
      month="2026-01"
      language={language}
      teaching={teaching}
      disabled={false}
      adopt={() => {}}
    />,
  );
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it.each(["zh", "en"] as const)(
  "explains how to enable AI instead of offering a dead form when off (%s)",
  async (language) => {
    serve({ provider: "off", modes: [] });
    panel(language);
    const note = await screen.findByText(aiStatusLabels[language].guide);
    expect(note.closest("a")?.getAttribute("href")).toContain("docs/ai-assistant.md");
    expect(screen.getByRole("status").textContent).toContain("AI_PROVIDER=demo");
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByRole("button", { name: label(language, "ai.send") })).toBeNull();
  },
);

it.each(["zh", "en"] as const)(
  "keeps the full demo badge on the panel and on every result (%s)",
  async (language) => {
    serve({ provider: "demo", modes: ["draft", "explain"] });
    panel(language);
    const region = screen.getByRole("region", { name: label(language, "ai.title") });
    const { demo: badge, send, disclosure } = aiStatusLabels[language];
    expect(await within(region).findByText(badge)).toBeTruthy();
    expect(region.textContent).toContain(disclosure);
    expect(region.textContent).not.toContain("Copilot");
    fireEvent.click(screen.getByRole("button", { name: aiDemoExamples[language][0] }));
    expect((screen.getByRole("textbox") as HTMLTextAreaElement).value).toBe(
      aiDemoExamples[language][0],
    );
    fireEvent.click(screen.getByRole("button", { name: send }));
    const result = (await screen.findByText(/Demo: rent paid in cash/)).closest("article");
    expect(result && within(result).getByText(badge)).toBeTruthy();
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "explain" } });
    fireEvent.click(screen.getByRole("button", { name: send }));
    const explanation = (await screen.findByText("Demo explanation: fixed")).closest("article");
    expect(explanation && within(explanation).getByText(badge)).toBeTruthy();
    expect(screen.getAllByText(badge)).toHaveLength(2);
  },
);

it("keeps today's form without a badge when the status is copilot or cannot be read", async () => {
  for (const status of [{ provider: "copilot", modes: ["draft", "explain"] }, json({}, 404)]) {
    const fetcher = serve(status);
    panel("en", false);
    await vi.waitFor(() =>
      expect(fetcher).toHaveBeenCalledWith("/api/v1/ai/status", expect.anything()),
    );
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(screen.getByRole("textbox")).toBeTruthy();
    expect(screen.getByRole("button", { name: label("en", "ai.send") })).toBeTruthy();
    expect(screen.queryByText(aiStatusLabels.en.demo)).toBeNull();
    expect(screen.queryByText(aiStatusLabels.en.guide)).toBeNull();
    expect(screen.queryByRole("option", { name: label("en", "ai.explain") })).toBeNull();
    cleanup();
  }
});
