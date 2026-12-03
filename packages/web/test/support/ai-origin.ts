import { type Mock, vi } from "vitest";
import { takeAiHandoff } from "../../src/ai-handoff.ts";
import { type Language, preferenceStorageKey } from "../../src/ui/index.ts";

// AI-10 (D870): helpers shared by the AI-origin label and request tests.

export const filledBar = "✦ 这些内容由 AI 填写，请核对后保存";

export function setLanguage(language: Language) {
  localStorage.setItem(
    preferenceStorageKey,
    JSON.stringify({ language, theme: "red", teaching: false }),
  );
}

/** Drops any hand-off a test left behind: the pending one is module state shared by files. */
export function clearAiHandoffs() {
  for (const page of ["journals", "tradeInvoices", "tradeOrders", "tradeQuotes"] as const)
    takeAiHandoff(page, () => true);
}

export type Write = { method: string; path: string; body: Record<string, unknown> };

/** Every non-GET request the fetch mock saw, with its JSON body. */
export function writesOf(fetchMock: Mock<typeof fetch>, path?: string): Write[] {
  return fetchMock.mock.calls
    .map(([url, init]) => ({
      method: init?.method ?? "GET",
      path: String(url).split("?")[0] ?? "",
      body: init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : {},
    }))
    .filter((call) => call.method !== "GET" && (path === undefined || call.path === path));
}

export const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

type Handler = (url: string, init?: RequestInit) => Response | Promise<Response> | undefined;

/** The company list and an empty currency register for every company. */
export const companiesOf =
  (...companies: unknown[]): Handler =>
  (url) => {
    if (/^\/api\/v1\/companies\/[^/?]+\/currencies/u.test(url))
      return json({ items: [], nextCursor: null });
    if (url.startsWith("/api/v1/companies")) return json({ items: companies, nextCursor: null });
    return undefined;
  };

/** A fetch stub that tries each handler in turn and answers 404 when none does. */
export function stubFetch(...handlers: Handler[]) {
  const fetchMock = vi.fn<typeof fetch>().mockImplementation(async (path, init) => {
    const url = String(path);
    for (const handler of handlers) {
      const reply = await handler(url, init);
      if (reply) return reply;
    }
    return json({}, 404);
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}
