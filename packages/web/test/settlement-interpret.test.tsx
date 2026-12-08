import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { TradeSettlementCommandDto } from "@erp/core/contracts";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { InterpretButton } from "../src/ai-interpret/interpret-button.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { tradeSettlementInterpretLabels } from "../src/ai-interpret/interpret-labels-trade-settlement.ts";
import type { InterpretTarget } from "../src/ai-interpret/use-interpret.ts";
import { label, type LabelKey, type Language, preferenceStorageKey } from "../src/ui/index.ts";
import { company, ids, items, preview } from "./support/settlement-ai.ts";

// AI-23 AC4, AC5 (D1072 ③): after a preview the settlement result tab offers ✦ "explain this
// settlement", which sends the previewed command and its fingerprint; a receipt, a running or a
// failed preview offers none. The real 409 fingerprint / stale body (captured from
// infra/test/http/ai-interpret-trade-settlement.test.ts) shows "preview again"; every other error
// keeps AiErrorBar's words, also for other scopes.
const opener = { zh: "✦ 解读这笔核销", en: "✦ Explain this settlement" } as const;
const answer = "演示解读：合成回答";
const failure = (status: number, code: string, fieldErrors: object[], messageKey: string) =>
  new Response(
    JSON.stringify({
      ...{ code, messageKey, params: {}, fieldErrors },
      ...{ requestId: "00000000-0000-4000-8000-000000000099", retryable: false },
    }),
    { status, headers: { "content-type": "application/json" } },
  );
const staleField = { path: "fingerprint", messageKey: "api.error.tradeDocument.stale" };
const revisionField = { ...staleField, path: "items.0.revision" };
const staleBody = () => failure(409, "CONFLICT", [staleField], "api.error.conflict");
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

type Api = {
  /** The interpret reply; a demo answer by default. */
  interpret?: () => Response;
  /** The preview reply; undefined holds the preview, a function replaces the fake preview. */
  preview?: ((command: TradeSettlementCommandDto) => Response) | "hold";
};
/** The settlement page's fake API; returns the preview and interpret bodies it received. */
function mockApi(api: Api = {}) {
  const sent = { previews: [] as TradeSettlementCommandDto[], interprets: [] as unknown[] };
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>().mockImplementation(async (path, init) => {
      const url = String(path);
      const body = init?.body ? JSON.parse(String(init.body)) : undefined;
      if (url.startsWith("/api/v1/companies")) return json({ items: [company], nextCursor: null });
      if (url.startsWith("/api/v1/trade/open-items")) return json({ items, nextCursor: null });
      if (url === "/api/v1/ai/status") return json({ provider: "demo", modes: ["interpret"] });
      if (url === "/api/v1/ai/interpret") {
        sent.interprets.push(body);
        return api.interpret?.() ?? json({ status: "answer", text: answer });
      }
      if (url === "/api/v1/trade/settlements/preview") {
        sent.previews.push(body);
        if (api.preview === "hold") return new Promise<Response>(() => {});
        return api.preview?.(body) ?? json(preview(body));
      }
      if (url === "/api/v1/trade/settlements") return json(receipt(body), 201);
      throw new Error(`Unexpected request ${url}`);
    }),
  );
  return sent;
}

/** The confirm reply: the preview's amounts posted under the envelope's key. */
function receipt({
  command,
  idempotencyKey,
}: {
  command: TradeSettlementCommandDto;
  idempotencyKey: string;
}) {
  const { journal: _, ...amounts } = preview(command);
  const sourceRef = `TRADE-PAY:${command.paymentId}`;
  return {
    ...amounts,
    company: "DEFAULT",
    paymentId: command.paymentId,
    journalIds: [ids[0]],
    ...{ idempotencyKey, sourceRef, postedAt: "2026-01-25T10:00:00.000Z" },
  };
}

/** Opens the settlements in `language`, picks INV-1 of V1 and asks for its preview. */
async function previewFirst(language: Language = "zh") {
  const theme = language === "en" ? "green" : "red";
  window.localStorage.setItem(
    preferenceStorageKey,
    JSON.stringify({ language, theme, teaching: language === "en" }),
  );
  render(<App />);
  const t = (key: Exclude<LabelKey, "shell.httpError">) => label(language, key);
  await screen.findByText("INV-1");
  fireEvent.change(screen.getByLabelText(t("tinv.party")), { target: { value: "V1" } });
  fireEvent.click(screen.getByLabelText(`${t("tset.select")} INV-1`));
  fireEvent.click(screen.getByRole("button", { name: t("tinv.preview") }));
  return t;
}
const findOpener = (language: Language = "zh") =>
  screen.findByRole("button", { name: opener[language] });

/** Opens the panel from the ✦ button and sends the demo question. */
async function ask(language: Language = "zh") {
  const text = interpretLabels[language];
  const button = await findOpener(language);
  button.focus();
  fireEvent.click(button);
  const aside = await screen.findByRole("complementary", { name: text.title });
  fireEvent.click(await within(aside).findByRole("button", { name: `✦ ${text.demoSend}` }));
  return { aside, button, text };
}

/** The one alert carries exactly `words` (beside MessageBar's icon). */
async function expectAlert(root: Pick<typeof screen, "findByRole">, words: string) {
  const alert = await root.findByRole("alert");
  expect(within(alert).getByText(words).textContent).toBe(words);
}

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  window.history.replaceState(null, "", "/#/trade-settlements");
});
afterEach(() => {
  vi.unstubAllGlobals();
  window.sessionStorage.clear();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

describe.each(["zh", "en"] as const)("the settlement preview's ✦ in %s", (language) => {
  it("sends the previewed command with its fingerprint and closes on Esc", async () => {
    const sent = mockApi();
    await previewFirst(language);
    const { aside, button, text } = await ask(language);
    expect(within(aside).getByText(text.scopes.tradeSettlement.summary)).toBeTruthy();
    await within(aside).findByText(answer);
    const [command] = sent.previews;
    expect(sent.interprets).toEqual([
      {
        company: "DEFAULT",
        month: command?.accountingDate.slice(0, 7),
        scope: { kind: "tradeSettlement", command, fingerprint: "a".repeat(64) },
        teaching: language === "en",
        language,
      },
    ]);
    fireEvent.keyDown(aside, { key: "Escape" });
    expect(screen.queryByRole("complementary", { name: text.title })).toBeNull();
    expect(document.activeElement).toBe(button);
  });

  it("shows the stale notice for the real 409 fingerprint / stale body", async () => {
    mockApi({ interpret: staleBody });
    await previewFirst(language);
    const { aside } = await ask(language);
    await expectAlert(within(aside), tradeSettlementInterpretLabels[language].stale);
  });
});

it.each([
  ["another 409", () => failure(409, "CONFLICT", [revisionField], "api.error.conflict")],
  ["a 400", () => failure(400, "INVALID_REQUEST", [], "api.error.invalidRequest")],
  ["a 500", () => failure(500, "INTERNAL", [], "api.error.internal")],
])("keeps AiErrorBar's words for %s", async (_, interpret) => {
  mockApi({ interpret });
  await previewFirst();
  const { aside } = await ask();
  await expectAlert(within(aside), label("zh", "ai.error"));
});

it("keeps AiErrorBar's words when another scope gets a 409 stale", async () => {
  mockApi({ interpret: staleBody });
  const target: InterpretTarget = {
    ...{ company: "AI", month: "2026-02" },
    scope: { kind: "statements", stage: "adjusted" },
  };
  render(<InterpretButton target={target} teaching={false} language="zh" />);
  fireEvent.click(screen.getByRole("button", { name: /✦/u }));
  const send = await screen.findByRole("button", { name: `✦ ${interpretLabels.zh.demoSend}` });
  fireEvent.click(send);
  await expectAlert(screen, label("zh", "ai.error"));
});

it("shows no ✦ while the preview runs", async () => {
  const sent = mockApi({ preview: "hold" });
  await previewFirst();
  await waitFor(() => expect(sent.previews).toHaveLength(1));
  expect(screen.queryByRole("button", { name: opener.zh })).toBeNull();
});

it.each([0, 1])("shows no ✦ when a preview fails after %i successful", async (successes) => {
  const fail = () => failure(500, "INTERNAL", [], "api.error.internal");
  let calls = 0;
  mockApi({ preview: (command) => (calls++ < successes ? json(preview(command)) : fail()) });
  const t = await previewFirst();
  if (successes > 0) {
    await findOpener();
    fireEvent.click(screen.getByRole("button", { name: t("tinv.preview") }));
  }
  expect(await screen.findByRole("alert")).toBeTruthy();
  expect(screen.queryByRole("button", { name: opener.zh })).toBeNull();
});

it("shows no ✦ on the receipt once the settlement is posted", async () => {
  mockApi();
  const t = await previewFirst();
  await findOpener();
  const confirm = screen.getByRole("button", { name: t("tset.confirm") });
  await waitFor(() => expect(confirm.matches(":disabled")).toBe(false));
  fireEvent.click(confirm);
  await screen.findByRole("status");
  expect(screen.queryByRole("button", { name: opener.zh })).toBeNull();
});

/** D1072 ②'s whitelist row by row, each with the words the disclosure must use. */
const whitelist = {
  side: ["付款 / 收款方向", "payment / receipt side"],
  currency: ["币种", "currency"],
  accountingDate: ["记账日期", "accounting date"],
  itemCount: ["项数", "item count"],
  totals: ["核销金额、现金与折扣合计", "settled amount, cash and discount totals"],
  allocations: ["前 10 项", "first 10 items"],
  allocationAmounts: ["不含税金额、税额、折扣、现金", "net amount, tax, discount, cash"],
  discountFlags: ["可否取折扣与是否取折扣", "whether a discount was available and taken"],
  balances: ["累计核销与剩余金额", "settled-to-date and remaining amounts"],
  fx: [
    "核销汇率、本位币与已实现汇兑损益净额及其方向",
    "settlement rate, the accounting currency and the net realized exchange difference with its direction",
  ],
  question: ["你的追问、教学模式与界面语言", "Your question, the teaching flag and language"],
  withheld: [
    "伙伴、付款与未结项编号、单据号与科目不发送",
    "The party, payment and open-item ids, document numbers and accounts are not sent",
  ],
} as const;

it("discloses the whitelist in both languages, names what is withheld and misses no key", () => {
  const { zh, en } = tradeSettlementInterpretLabels;
  expect(Object.keys(en).sort()).toEqual(Object.keys(zh).sort());
  for (const [index, language] of (["zh", "en"] as const).entries()) {
    const scope = interpretLabels[language].scopes.tradeSettlement;
    expect(scope).toEqual(tradeSettlementInterpretLabels[language]);
    for (const value of Object.values(scope)) expect(value.trim()).not.toBe("");
    const disclosure = `${scope.summary} ${scope.detail}`;
    for (const words of Object.values(whitelist)) expect(disclosure).toContain(words[index]);
  }
});
