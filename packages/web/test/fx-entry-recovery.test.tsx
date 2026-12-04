import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { label } from "../src/ui/index.ts";
import { response } from "./support/trade-invoice-fixtures.ts";

// FX-08b review fixes: a failed currency read, or a failed FX chunk, shows [Retry] instead of
// passing for "no foreign currencies" or rendering nothing; retrying recovers and keeps the value.
const company = { code: "DEFAULT", currency: "EUR" };
const row = (code: string) => ({ code, active: true });
const failure = () => response({ code: "INTERNAL", messageKey: "api.error.internal" }, 500);
const retry = () => screen.getByRole("button", { name: label("zh", "master.retry") });
const options = () =>
  within(screen.getByLabelText("币种"))
    .getAllByRole("option")
    .map((option) => option.getAttribute("value"));

function wrap(children: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

let replies: (() => Response)[] = [];
beforeEach(() => {
  vi.resetModules();
  replies = [];
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>(async () => (replies.shift() ?? failure)()),
  );
});
afterEach(() => {
  // Files share a module graph (isolate: false): later files must get the real FX entry again.
  vi.doUnmock("../src/trade-fx/fx-entry.ts");
  vi.resetModules();
  vi.unstubAllGlobals();
});

async function renderPicker() {
  const { CurrencySelect } = await import("../src/trade-fx/currency-select.tsx");
  const props = { id: "c", label: "币种", company, language: "zh" as const, onChange: vi.fn() };
  const view = render(wrap(<CurrencySelect {...props} value="EUR" />));
  return (value: string) => view.rerender(wrap(<CurrencySelect {...props} value={value} />));
}

it("shows a failed first read with [Retry], then lists the currencies", async () => {
  replies = [failure, () => response({ items: [row("EUR"), row("USD")], nextCursor: null })];
  await renderPicker();
  fireEvent.focus(screen.getByLabelText("币种"));
  await screen.findByRole("alert");
  expect(screen.getByRole("alert").textContent).toContain(label("zh", "master.error"));
  expect(options()).toEqual(["EUR"]);
  fireEvent.click(retry());
  await waitFor(() => expect(options()).toEqual(["EUR", "USD"]));
  expect(screen.queryByRole("alert")).toBeNull();
});

it("retries only a failed next page and keeps the loaded options and the value", async () => {
  replies = [
    () => response({ items: [row("USD")], nextCursor: "USD" }),
    failure,
    () => response({ items: [row("JPY")], nextCursor: null }),
  ];
  const rerender = await renderPicker();
  fireEvent.focus(screen.getByLabelText("币种"));
  const more = await screen.findByRole("button", { name: "加载更多币种" });
  rerender("USD");
  fireEvent.click(more);
  await screen.findByRole("alert");
  expect(options()).toEqual(["EUR", "USD"]);
  expect(screen.queryByRole("button", { name: "加载更多币种" })).toBeNull();
  fireEvent.click(retry());
  await waitFor(() => expect(options()).toEqual(["EUR", "USD", "JPY"]));
  expect((screen.getByLabelText("币种") as HTMLSelectElement).value).toBe("USD");
  const urls = vi.mocked(fetch).mock.calls.map(([url]) => String(url));
  expect(urls.filter((url) => url.includes("cursor=USD"))).toHaveLength(2);
});

it("shows a failed FX chunk with [Retry] instead of nothing, and loads it on retry", async () => {
  let fail = true;
  const actual = await vi.importActual<object>("../src/trade-fx/fx-entry.ts");
  vi.doMock("../src/trade-fx/fx-entry.ts", () => {
    if (fail) throw new Error("chunk 404");
    return actual;
  });
  const rejections: unknown[] = [];
  const onRejection = (reason: unknown) => rejections.push(reason);
  process.on("unhandledRejection", onRejection);
  try {
    const { RealizedKpi } = await import("../src/trade-fx/fx-lazy.tsx");
    const money = (minor: number) => `${minor / 100} EUR`;
    render(
      wrap(
        <RealizedKpi
          language="zh"
          money={money}
          items={[{ realizedAccMinor: 500, realizedEffect: "gain" }]}
        />,
      ),
    );
    await screen.findByRole("alert");
    fail = false;
    await act(async () => fireEvent.click(retry()));
    await screen.findByText("5 EUR");
    expect(screen.queryByRole("alert")).toBeNull();
  } finally {
    process.off("unhandledRejection", onRejection);
  }
  expect(rejections).toEqual([]);
});
