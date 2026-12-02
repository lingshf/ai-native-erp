import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { tradeActionConfirmSchema } from "@erp/core/contracts/trade-documents";
import { App } from "../src/App.tsx";
import { label, preferenceStorageKey, type LabelKey } from "../src/ui/index.ts";
import { serveFx } from "./support/fx-interim-fixtures.ts";
import { currencyReply, fxError } from "./support/fx-entry-fixtures.ts";
import { setUpInvoicePageTests } from "./support/trade-invoice-fixtures.ts";

// FX-08b acceptance b7: a USD advance shows the rate line and its accounting-currency gross (no net
// or tax there) and pins the previewed rate; a corrected rate is previewed again before posting.
setUpInvoicePageTests();
const t = (key: Exclude<LabelKey, "shell.httpError">) => label("zh", key);

/** The FX fixtures plus the currency register; `stale` answers the first post FX_RATE_STALE. */
function serve(stale = false) {
  const api = serveFx({});
  const fx = globalThis.fetch;
  let rejected = !stale;
  const answer = (url: string, init?: RequestInit) => {
    const path = url.split("?")[0] ?? "";
    const currencies = currencyReply(path);
    if (currencies) {
      api.requests.push({ url, body: "" });
      return currencies;
    }
    if (path === "/api/v1/trade/actions" && !rejected) {
      rejected = true;
      api.requests.push({ url, body: String(init?.body) });
      return fxError("FX_RATE_STALE", { currency: "USD", date: "2026-07-01" });
    }
    return fx(url, init);
  };
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>().mockImplementation(async (path, init) => answer(String(path), init)),
  );
  const confirmations = () =>
    api.posts().map(({ body }) => tradeActionConfirmSchema.parse(JSON.parse(body)));
  return { ...api, confirmations };
}

async function enterUsdAdvance() {
  render(<App />);
  const select = await screen.findByLabelText<HTMLSelectElement>("币种");
  await within(select).findByRole("option", { name: "USD" });
  fireEvent.change(select, { target: { value: "USD" } });
  fireEvent.change(screen.getByLabelText(t("tinv.party")), { target: { value: "V1" } });
  fireEvent.change(screen.getByLabelText(t("tadj.gross")), { target: { value: "10000" } });
  fireEvent.click(screen.getByRole("button", { name: t("tinv.preview") }));
  return select;
}
const confirm = () => screen.getByRole("button", { name: t("tadj.confirm") });

beforeEach(() => {
  window.history.replaceState(null, "", "/#/trade-adjustments");
  localStorage.setItem(
    preferenceStorageKey,
    JSON.stringify({ language: "zh", theme: "red", teaching: false }),
  );
});
afterEach(() => vi.unstubAllGlobals());

it("b7: a USD advance shows the rate and the accounting gross only, and pins the rate", async () => {
  const { previews, confirmations } = serve();
  await enterUsdAdvance();
  const accounting = await screen.findByRole("region", { name: "会计币金额" });
  expect(screen.getByText("即期 0.91234567（2026-07-01 v1）")).toBeTruthy();
  expect(within(accounting).getByText("预收/预付金额").nextSibling?.textContent).toBe("91.23 EUR");
  for (const key of ["tinv.net", "tinv.tax"] as const)
    expect(within(accounting).queryByText(t(key))).toBeNull();
  expect(JSON.parse(previews()[0]?.body ?? "{}")).toMatchObject({ currency: "USD", gross: 10000 });

  await waitFor(() => expect(confirm().matches(":disabled")).toBe(false));
  fireEvent.click(confirm());
  await screen.findByRole("status");
  expect(confirmations()[0]?.command).toMatchObject({ kind: "advance", currency: "USD" });
  expect(confirmations()[0]?.rate).toEqual({ validFrom: "2026-07-01", version: 1 });
});

it("b7: a corrected rate is previewed again with a notice and nothing is posted", async () => {
  const { previews, requests } = serve(true);
  await enterUsdAdvance();
  await waitFor(() => expect(confirm().matches(":disabled")).toBe(false));
  fireEvent.click(confirm());
  const notice = await screen.findByText(/汇率已更正/u);
  expect(notice.closest(".message-bar, [role=alert]")).not.toBeNull();
  await waitFor(() => expect(previews()).toHaveLength(2));
  await waitFor(() => expect(confirm().matches(":disabled")).toBe(false));
  const posts = requests.filter(({ url }) => url === "/api/v1/trade/actions");
  expect(posts).toHaveLength(1);
  expect(screen.getByText(/汇率已更正/u)).toBeTruthy();
});

it("(x1) keeps a previewed USD advance through language, theme and teaching changes", async () => {
  const { requests } = serve();
  const select = await enterUsdAdvance();
  await screen.findByRole("region", { name: "会计币金额" });
  expect(document.querySelector(".teaching-tip")).toBeNull();
  const before = requests.length;
  const workspace = (id: string, value: string) =>
    fireEvent.change(document.querySelector(`#workspace-${id}`) as HTMLElement, {
      target: { value },
    });
  workspace("language", "en");
  workspace("theme", "green");
  fireEvent.click(document.querySelector("#workspace-teaching") as HTMLElement);
  expect(await screen.findByRole("region", { name: "Accounting-currency amounts" })).toBeTruthy();
  expect(screen.getByText("Spot 0.91234567 (2026-07-01 v1)")).toBeTruthy();
  expect(document.querySelector(".teaching-tip")).not.toBeNull();
  expect(select.value).toBe("USD");
  expect(screen.getByLabelText<HTMLInputElement>(label("en", "tadj.gross")).value).toBe("10000");
  expect(
    screen.getByRole("button", { name: label("en", "tadj.confirm") }).matches(":disabled"),
  ).toBe(false);
  expect(requests.slice(before)).toEqual([]);
});
