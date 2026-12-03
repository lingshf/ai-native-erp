import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { CloseChecklistDto } from "@erp/core/contracts/close-checklist";
import type { ClosePreviewDto } from "@erp/core/contracts/period-close";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { prefer } from "./cvp-stub.ts";

// AI-09 ACs 3 and 7 (D867): the close checklist above the preview's blockers, links only from the
// checklist, the AI answer as plain text even when it contains links, and both languages.
const company = {
  code: "M",
  name: "Synthetic monthly",
  currency: "CNY",
  scale: 2,
  year: 2026,
  closeMode: "monthly-teaching" as const,
  revision: 1,
};
const threeItems: CloseChecklistDto["items"] = [
  {
    key: "priorPeriods",
    count: 1,
    earliestPrior: "2026-01",
    href: "/period-close?company=M&month=2026-01",
  },
  { key: "drafts", count: 2, href: "/journals?company=M" },
  { key: "queue", count: 1, href: "/events?company=M&view=queue" },
];
const linkyAnswer =
  "先结 [2026-01](/period-close?company=M&month=2026-01)，见 https://example.test/x";
const reply = (value: unknown) => new Response(JSON.stringify(value));

type PeriodsReply = (url: URL) => unknown;
const onePeriod: PeriodsReply = () => ({
  items: [{ month: "2026-02", status: "open", revision: 1 }],
  nextCursor: null,
});

function serve(items: CloseChecklistDto["items"], periods = onePeriod) {
  const preview = (body: { revision: number; commandId: string }): ClosePreviewDto => ({
    company: "M",
    month: "2026-02",
    ...body,
    fingerprint: "b".repeat(64),
    action: "close",
    snapshot: { watermark: 1, accountRevision: 8 },
    date: "2026-02-28",
    netProfit: 0,
    blockers: (["drafts", "queue", "priorPeriods"] as const).filter((key) =>
      items.some((item) => item.key === key),
    ),
    lines: [],
  });
  const fetcher = vi.fn<typeof fetch>(async (path, init) => {
    const url = new URL(String(path), "http://localhost");
    if (url.pathname === "/api/v1/companies") return reply({ items: [company], nextCursor: null });
    if (url.pathname === "/api/v1/periods") return reply(await periods(url));
    if (url.pathname.endsWith("/close-preview"))
      return reply(preview(JSON.parse(String(init?.body))));
    if (url.pathname === "/api/v1/periods/close-checklist")
      return reply({ company: "M", month: "2026-02", status: "open", items });
    if (url.pathname === "/api/v1/ai/status")
      return reply({ provider: "demo", modes: ["draft", "explain", "intent", "interpret"] });
    if (url.pathname === "/api/v1/ai/interpret")
      return reply({ status: "answer", text: linkyAnswer });
    throw new Error(`Unexpected ${url}`);
  });
  vi.stubGlobal("fetch", fetcher);
  return fetcher;
}
async function openPreview(previewButton: string, heading: string) {
  window.history.replaceState(null, "", "/#/period-close?company=M&month=2026-02");
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: previewButton }));
  const title = await screen.findByRole("heading", { name: heading });
  return title.closest("section") as HTMLElement;
}

beforeEach(() => window.localStorage.clear());
afterEach(() => {
  vi.unstubAllGlobals();
  window.history.replaceState(null, "", "/");
});

it("lists each blocker with its link and interprets the close as plain text (AC3)", async () => {
  const fetcher = serve(threeItems);
  prefer("zh", false);
  const card = within(await openPreview("预览结账", "结账清单"));
  const links = await card.findAllByRole("link");
  expect(links.map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
    ["未结账的前期", "#/period-close?company=M&month=2026-01"],
    ["未过账的凭证草稿", "#/journals?company=M"],
    ["待转凭证的业务事件", "#/events?company=M&view=queue"],
  ]);
  expect(card.getByText("1 个，最早 2026-01")).toBeTruthy();
  expect(card.getByText("2 张")).toBeTruthy();
  fireEvent.click(card.getByRole("button", { name: "✦ AI 解读" }));
  const aside = await screen.findByRole("complementary", { name: interpretLabels.zh.title });
  expect(within(aside).getByText(interpretLabels.zh.scopes.close.summary)).toBeTruthy();
  fireEvent.click(
    await within(aside).findByRole("button", { name: `✦ ${interpretLabels.zh.demoSend}` }),
  );
  expect(await within(aside).findByText(linkyAnswer)).toBeTruthy();
  expect(within(aside).queryAllByRole("link")).toEqual([]);
  const sent = fetcher.mock.calls.filter(([path]) => String(path) === "/api/v1/ai/interpret");
  expect(sent.map(([, init]) => JSON.parse(String(init?.body)))).toEqual([
    { company: "M", month: "2026-02", scope: { kind: "close" }, teaching: false, language: "zh" },
  ]);
});

it("says nothing blocks in English (AC7)", async () => {
  serve([]);
  prefer("en", true);
  const card = within(await openPreview("Preview close", "Close checklist"));
  expect(await card.findByText("Nothing blocks the close; you can close this month")).toBeTruthy();
  expect(card.queryAllByRole("link")).toEqual([]);
  expect(card.getByRole("button", { name: "✦ AI interpret" })).toBeTruthy();
});

it("follows a checklist link to the page that resolves the blocker", async () => {
  serve(threeItems);
  prefer("en", false);
  const card = within(await openPreview("Preview close", "Close checklist"));
  const drafts = await card.findByRole("link", { name: "Unposted journal drafts" });
  expect(card.getByText("2")).toBeTruthy();
  fireEvent.click(drafts);
  await waitFor(() => expect(window.location.hash).toBe("#/journals?company=M"));
});

it("cold-opens a prior-period link on the second page, quietly while it pages (AC3)", async () => {
  const closed = Array.from({ length: 100 }, (_, index) => ({
    month: `${2010 + Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, "0")}`,
    status: "closed" as const,
    revision: 2,
  }));
  const later = ["2018-05", "2018-06"].map((month) => ({ month, status: "open", revision: 1 }));
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  const fetcher = serve(threeItems, async (url) => {
    if (url.searchParams.get("cursor") !== "2018-04")
      return { items: closed, nextCursor: "2018-04" };
    await held;
    return { items: later, nextCursor: "2018-06" };
  });
  const listed = () =>
    fetcher.mock.calls
      .map(([path]) => new URL(String(path), "http://localhost"))
      .filter((url) => url.pathname === "/api/v1/periods");
  prefer("en", false);
  window.history.replaceState(null, "", "/#/period-close?company=M&month=2018-05");
  render(<App />);
  await waitFor(() => expect(listed()).toHaveLength(2));
  expect(screen.queryByRole("alert")).toBeNull();
  expect(screen.getByRole("status").textContent).toBe("Loading…");
  release();
  const preview = await screen.findByRole("button", { name: "Preview close" });
  expect(screen.queryByRole("alert")).toBeNull();
  fireEvent.click(preview);
  await waitFor(() =>
    expect(fetcher.mock.calls.some(([path]) => String(path).endsWith("/close-preview"))).toBe(true),
  );
  const previewed = fetcher.mock.calls.find(([path]) => String(path).endsWith("/close-preview"));
  expect(String(previewed?.[0])).toContain("2018-05");
  expect(listed().map((url) => url.searchParams.get("cursor"))).toEqual([null, "2018-04"]);
});

it("stops paging at the cap and says the linked month was not found", async () => {
  const fetcher = serve(threeItems, (url) => {
    const page = Number(url.searchParams.get("cursor")?.slice(0, 4) ?? 1900);
    const items = Array.from({ length: 100 }, (_, index) => ({
      month: `${page + 1 + index}-01`,
      status: "closed" as const,
      revision: 2,
    }));
    return { items, nextCursor: `${page + 100}-01` };
  });
  prefer("en", false);
  window.history.replaceState(null, "", "/#/period-close?company=M&month=9000-01");
  render(<App />);
  expect(await screen.findByText(/^Invalid selection\./u, {}, { timeout: 5000 })).toBeTruthy();
  const listed = () =>
    fetcher.mock.calls.filter(([path]) => String(path).startsWith("/api/v1/periods?"));
  await waitFor(() => expect(listed()).toHaveLength(10));
  await new Promise((resolve) => setTimeout(resolve, 100));
  expect(listed()).toHaveLength(10);
  expect(screen.queryByRole("button", { name: "Preview close" })).toBeNull();
});

it("stops paging when a later page fails and offers only a retry", async () => {
  const fetcher = serve(threeItems, (url) => {
    if (url.searchParams.has("cursor")) throw new TypeError("Lost page");
    return { items: [{ month: "2026-02", status: "open", revision: 1 }], nextCursor: "2026-02" };
  });
  prefer("en", false);
  window.history.replaceState(null, "", "/#/period-close?company=M&month=2026-05");
  render(<App />);
  expect(await screen.findByRole("button", { name: "Retry" })).toBeTruthy();
  await new Promise((resolve) => setTimeout(resolve, 100));
  const listed = fetcher.mock.calls.filter(([path]) => String(path).startsWith("/api/v1/periods?"));
  expect(listed).toHaveLength(2);
  expect(screen.getAllByRole("alert")).toHaveLength(1);
  expect(screen.queryByText(/^Invalid selection\./u)).toBeNull();
});
