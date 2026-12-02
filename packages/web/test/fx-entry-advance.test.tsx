import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { tradeActionConfirmSchema } from "@erp/core/contracts/trade-documents";
import { App } from "../src/App.tsx";
import { explain } from "../src/fx-revaluation/revaluation-problem.tsx";
import { MasterDataFailure } from "../src/master-data-client.ts";
import { fxProblem } from "../src/trade-fx/fx-problem.ts";
import { fxProblemText } from "../src/trade-fx/fx-problem-text.tsx";
import { fxRevaluationText } from "../src/ui/fx-revaluation-labels.ts";
import { label, preferenceStorageKey, type LabelKey } from "../src/ui/index.ts";
import { serveFx } from "./support/fx-interim-fixtures.ts";
import { currencyReply, fxError, type FxReason } from "./support/fx-entry-fixtures.ts";
import { setUpInvoicePageTests } from "./support/trade-invoice-fixtures.ts";

// FX-08b acceptance b7: a USD advance shows the rate line and its accounting-currency gross (no net
// or tax there) and pins the previewed rate; a corrected rate is previewed again before posting.
setUpInvoicePageTests();
const t = (key: Exclude<LabelKey, "shell.httpError">) => label("zh", key);

type Rejection = { path: string; reason: FxReason };
const staleConfirm: Rejection = { path: "/api/v1/trade/actions", reason: "FX_RATE_STALE" };

/** The FX fixtures plus the currency register; the first request to `reject.path` is rejected. */
function serve(reject?: Rejection) {
  const api = serveFx({});
  const fx = globalThis.fetch;
  let rejected = !reject;
  const answer = (url: string, init?: RequestInit) => {
    const path = url.split("?")[0] ?? "";
    const currencies = currencyReply(path);
    if (currencies) {
      api.requests.push({ url, body: "" });
      return currencies;
    }
    if (path === reject?.path && !rejected) {
      rejected = true;
      api.requests.push({ url, body: String(init?.body) });
      return fxError(reject.reason, { currency: "USD", date: "2026-07-01" });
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
  fireEvent.focus(select);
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
  const { previews, requests } = serve(staleConfirm);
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

it("a missing source document is explained with its next step on the action page", async () => {
  serve({ path: "/api/v1/trade/actions/preview", reason: "FX_ITEM_SOURCE_MISSING" });
  await enterUsdAdvance();
  const alert = await screen.findByText("原单据缺失，请刷新后重试。");
  expect(alert.closest("[role=alert]")).not.toBeNull();
});

// Acceptance x1 (D830 ④): a code both the entry pages and the revaluation page explain, and that
// means the same thing on both, reads the same in Chinese and English.
it.each(["FX_ITEM_SOURCE_MISSING", "FX_CASH_CURRENCY", "FX_CURRENCY_UNKNOWN"] as const)(
  "%s reads the same on the entry and revaluation pages",
  (reason) => {
    const detail = { code: "CONFLICT", messageKey: "api.error.fx.x", params: { reason } };
    const error = new MasterDataFailure("http", 409, detail as never);
    const key = explain(error)?.key;
    const problem = fxProblem(error);
    expect(key && problem).toBeTruthy();
    for (const language of ["zh", "en"] as const) {
      const entry = fxProblemText(language, problem as NonNullable<typeof problem>);
      expect(entry).toBe(fxRevaluationText(language)(key as NonNullable<typeof key>));
    }
  },
);
