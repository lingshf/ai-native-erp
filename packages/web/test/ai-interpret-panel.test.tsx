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

function serve(status: unknown, answer: () => Response | Promise<Response>) {
  const fetcher = vi.fn<typeof fetch>(async (path) =>
    String(path) === "/api/v1/ai/status" ? json(status) : answer(),
  );
  vi.stubGlobal("fetch", fetcher);
  return fetcher;
}
async function open(language: Language, teaching = false, page: object = target) {
  render(
    <InterpretButton
      target={page as Parameters<typeof InterpretButton>[0]["target"]}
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

// FOCUS-03 (D907, D917): no user-event in the repo, so a key press is the keydown plus the click
// the browser fires for Enter or Space on a focused button; focus is read from activeElement.
function press(button: HTMLElement, key: "Enter" | " ") {
  button.focus();
  fireEvent.keyDown(button, { key });
  if (key === " ") fireEvent.keyUp(button, { key });
  fireEvent.click(button);
}
function deferredReply() {
  let resolve: (reply: Response) => void = () => {};
  const promise = new Promise<Response>((settle) => {
    resolve = settle;
  });
  return { promise, resolve };
}
async function openReady() {
  await open("en");
  await screen.findAllByText(aiStatusLabels.en.demo);
}
const panel = () => screen.getByRole("complementary");
const findCancel = () => screen.findByRole("button", { name: interpretLabels.en.cancel });
const findAnswer = () => screen.findByRole("article", { name: interpretLabels.en.answer });

it.each(["Enter", " "] as const)(
  "moves focus to Cancel while sending from the keyboard and then to the answer (%j)",
  async (key) => {
    const reply = deferredReply();
    const fetcher = serve(demo, () => reply.promise);
    await openReady();
    const question = screen.getByRole("textbox");
    question.focus();
    fireEvent.keyDown(question, { key: "Enter" });
    fireEvent.change(question, { target: { value: "Why\na loss?" } });
    expect(fetcher).toHaveBeenCalledTimes(1);
    press(sendButton("en"), key);
    const cancel = await findCancel();
    expect(document.activeElement).toBe(cancel);
    expect(panel().getAttribute("aria-busy")).toBe("true");
    reply.resolve(json({ status: "answer", text: "ok" }));
    const answer = await findAnswer();
    expect(document.activeElement).toBe(answer);
    expect(panel().hasAttribute("aria-busy")).toBe(false);
    expect(JSON.parse(String(fetcher.mock.calls[1]?.[1]?.body)).question).toBe("Why\na loss?");
  },
);

it.each([
  ["an invalid result", () => json({ status: "invalid", issues: [{ path: [], code: "x" }] })],
  ["an unavailable AI", () => json(unavailable, 503)],
])("moves focus to the question after %s", async (_, reply) => {
  serve(demo, reply);
  await openReady();
  press(sendButton("en"), "Enter");
  expect((await screen.findByRole("alert")).textContent).not.toBe("");
  expect(document.activeElement).toBe(screen.getByRole("textbox"));
});

it("moves focus back to Send when the request is cancelled from the keyboard", async () => {
  serve(demo, () => new Promise<Response>(() => {}));
  await openReady();
  press(sendButton("en"), "Enter");
  press(await findCancel(), "Enter");
  expect(document.activeElement).toBe(sendButton("en"));
  expect(screen.queryByRole("article")).toBeNull();
  expect(screen.queryByRole("alert")).toBeNull();
});

it("leaves focus outside the panel when the user moved it there while waiting", async () => {
  const reply = deferredReply();
  serve(demo, () => reply.promise);
  await openReady();
  render(<button type="button">Outside</button>);
  press(sendButton("en"), "Enter");
  await findCancel();
  const outside = screen.getByRole("button", { name: "Outside" });
  outside.focus();
  reply.resolve(json({ status: "answer", text: "ok" }));
  await findAnswer();
  expect(document.activeElement).toBe(outside);
});

// F1 (D1273 ②): a 400 on page inputs says the inputs are wrong, not that the AI failed.
const invalidRequest = {
  ...unavailable,
  code: "INVALID_REQUEST",
  messageKey: "api.error.invalidRequest",
  retryable: false,
};
const cvpTarget = {
  company: "AI",
  month: "2026-02",
  scope: { kind: "cvp", inputs: { price: "" } },
};

it.each(["zh", "en"] as const)(
  "points a 400 on page inputs at the inputs and keeps the question (f4, %s)",
  async (language) => {
    serve(demo, () => json(invalidRequest, 400));
    await open(language, false, cvpTarget);
    await screen.findAllByText(aiStatusLabels[language].demo);
    const question = screen.getByRole("textbox");
    fireEvent.change(question, { target: { value: "Why?" } });
    press(sendButton(language), "Enter");
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain(interpretLabels[language].invalidInputs);
    expect(screen.queryByText(label(language, "ai.error"))).toBeNull();
    expect(question).toHaveProperty("value", "Why?");
    expect(document.activeElement).toBe(question);
  },
);

it("keeps the AI error for a 400 on a trade scope, which has no inputs (f4)", async () => {
  serve(demo, () => json(invalidRequest, 400));
  await open("en", false, { ...cvpTarget, scope: { kind: "tradeOrder", orderId: "PO-1" } });
  await screen.findAllByText(aiStatusLabels.en.demo);
  press(sendButton("en"), "Enter");
  expect((await screen.findByRole("alert")).textContent).toContain(label("en", "ai.error"));
});
