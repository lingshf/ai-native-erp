import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { InterpretButton } from "../src/ai-interpret/interpret-button.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { aiStatusLabels } from "../src/ai-panel/ai-status-labels.ts";
import { label, type Language } from "../src/ui/index.ts";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const target = {
  company: "AI",
  month: "2026-02",
  scope: { kind: "statements", stage: "adjusted" },
};
const demo = { provider: "demo", modes: ["draft", "explain", "intent", "interpret"] };
const unavailable = {
  code: "AI_UNAVAILABLE",
  messageKey: "api.error.ai.unavailable",
  params: {},
  fieldErrors: [],
  requestId: "00000000-0000-4000-8000-000000000099",
  retryable: true,
};

function serve(status: unknown, answer: () => Response) {
  const fetcher = vi.fn<typeof fetch>(async (path) =>
    String(path) === "/api/v1/ai/status" ? json(status) : answer(),
  );
  vi.stubGlobal("fetch", fetcher);
  return fetcher;
}
async function open(language: Language, teaching = false) {
  render(
    <InterpretButton
      target={target as Parameters<typeof InterpretButton>[0]["target"]}
      teaching={teaching}
      language={language}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: /✦/u }));
  return screen.findByRole("heading", { name: interpretLabels[language].title });
}
const sendButton = (language: Language) =>
  screen.getByRole("button", { name: `✦ ${interpretLabels[language].demoSend}` });
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it.each(["zh", "en"] as const)(
  "sends the page target with the question, teaching flag and language and shows the demo answer (%s)",
  async (language) => {
    const fetcher = serve(demo, () =>
      json({ status: "answer", text: "Demo interpretation: fixed" }),
    );
    await open(language, true);
    const text = interpretLabels[language];
    expect(await screen.findAllByText(aiStatusLabels[language].demo)).toHaveLength(1);
    expect(screen.getByText(text.scopes.statements.summary)).toBeTruthy();
    expect(screen.getByText(text.empty)).toBeTruthy();
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "  Why a loss?  " } });
    fireEvent.click(sendButton(language));
    expect(await screen.findByText("Demo interpretation: fixed")).toBeTruthy();
    expect(screen.getAllByText(aiStatusLabels[language].demo)).toHaveLength(2);
    const [, init] = fetcher.mock.calls[1] ?? [];
    expect(fetcher.mock.calls[1]?.[0]).toBe("/api/v1/ai/interpret");
    expect(JSON.parse(String(init?.body))).toEqual({
      ...target,
      teaching: true,
      language,
      question: "Why a loss?",
    });
  },
);

it("omits an empty question", async () => {
  const fetcher = serve(demo, () => json({ status: "answer", text: "ok" }));
  await open("zh");
  await screen.findAllByText(aiStatusLabels.zh.demo);
  fireEvent.click(sendButton("zh"));
  await screen.findByText("ok");
  expect(JSON.parse(String(fetcher.mock.calls[1]?.[1]?.body))).toEqual({
    ...target,
    teaching: false,
    language: "zh",
  });
});

it.each(["zh", "en"] as const)(
  "shows only the setup guide when interpret is not offered (%s)",
  async (language) => {
    serve({ provider: "copilot", modes: ["draft", "explain", "intent"] }, () => json({}));
    await open(language);
    const note = await screen.findByText(aiStatusLabels[language].off);
    expect(note.closest("a")?.getAttribute("href")).toContain("docs/ai-assistant.md");
    expect(screen.queryByText(interpretLabels[language].scopes.statements.summary)).toBeNull();
    expect(screen.getByRole("textbox")).toHaveProperty("disabled", true);
    const send = screen.getByRole("button", { name: `✦ ${interpretLabels[language].send}` });
    expect(send).toHaveProperty("disabled", true);
  },
);

it("lists invalid issues and shows an unavailable AI as an alert", async () => {
  let reply = json({ status: "invalid", issues: [{ path: [], code: "scope_too_large" }] });
  serve(demo, () => reply);
  await open("zh");
  await screen.findAllByText(aiStatusLabels.zh.demo);
  fireEvent.click(sendButton("zh"));
  expect(await screen.findByText(interpretLabels.zh.issues.scope_too_large)).toBeTruthy();
  reply = json(unavailable, 503);
  fireEvent.click(sendButton("zh"));
  expect((await screen.findByRole("alert")).textContent).toContain(label("zh", "ai.unavailable"));
});

it("collapses on Escape and returns focus to the button", async () => {
  serve(demo, () => json({}));
  await open("en");
  const opener = screen.getByRole("button", { name: /AI interpret$/u });
  expect(opener.getAttribute("aria-expanded")).toBe("true");
  fireEvent.keyDown(screen.getByRole("complementary"), { key: "Escape" });
  expect(screen.queryByRole("complementary")).toBeNull();
  expect(document.activeElement).toBe(opener);
  expect(opener.getAttribute("aria-expanded")).toBe("false");
});
