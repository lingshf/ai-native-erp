import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { currency, world } from "./fx-rates-fixtures.ts";
import {
  addCurrency,
  address,
  gets,
  input,
  paged,
  preparePage,
  rateLists,
  registerPages,
  rowOf,
  saveRate,
  source,
  start,
  t,
  threePages,
  versionRows,
} from "./fx-rates-steps.tsx";

preparePage();
describe("FX-03 currency register", () => {
  it("AC 2/4: adds, selects and deactivates a currency; accounting has no [Deactivate]", async () => {
    start("", []);
    expect(await screen.findByText(t("fx.addFirst"))).toBeTruthy();
    const cny = await rowOf("CNY");
    expect(within(cny).getByText(t("fx.accounting"))).toBeTruthy();
    expect(within(cny).queryByRole("button")).toBeNull();
    fireEvent.click(within(screen.getByRole("status")).getByRole("button"));
    expect(document.activeElement).toBe(input("fx-code"));

    await addCurrency("USD");
    await waitFor(() => expect(address().get("currency")).toBe("USD"));
    expect((await source()).value).toBe("USD");
    expect(within(await rowOf("USD")).getByText(t("fx.active"))).toBeTruthy();
    await addCurrency("USD");
    expect(await screen.findByText(t("fx.error.duplicate"))).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: t("fx.deactivate") }));
    const dialog = await screen.findByRole("dialog");
    expect(document.activeElement).toBe(
      within(dialog).getByRole("button", { name: t("master.cancel") }),
    );
    fireEvent.click(within(dialog).getByRole("button", { name: t("fx.deactivate") }));
    await waitFor(async () => expect((await rowOf("USD")).textContent).toContain(t("fx.inactive")));
    expect(screen.queryByRole("option", { name: "USD" })).toBeNull();
    expect(address().get("currency")).toBeNull();
  });

  it("AC 2a ①: an address currency costs one by-code read and no further register page", async () => {
    let release = () => {};
    const requests = start("?currency=USD", threePages, () => {
      world.currencyPage = 2;
      world.hold = new Promise<void>((resolve) => {
        release = resolve;
      });
    });
    await rowOf("CNY");
    expect(screen.queryByText(t("fx.addFirst"))).toBeNull();
    expect(address().get("currency")).toBe("USD");
    release();
    await waitFor(async () => expect((await source()).value).toBe("USD"));
    await waitFor(() => expect(gets(requests, rateLists)).toHaveLength(1));
    expect(gets(requests, rateLists)[0]?.url.searchParams.get("currency")).toBe("USD");
    expect(gets(requests, registerPages)).toHaveLength(1);
    expect(gets(requests, /\/currencies\/USD$/u)).toHaveLength(1);
    expect(address().get("currency")).toBe("USD");
  });

  it("AC 2a ②: no address currency asks for one and loads more only on request", async () => {
    const requests = start("", threePages, paged);
    expect(await screen.findByText(t("fx.choose"), { selector: "p" })).toBeTruthy();
    expect(screen.queryByText(t("fx.addFirst"))).toBeNull();
    expect(gets(requests, registerPages)).toHaveLength(1);
    fireEvent.click(
      screen.getAllByRole("button", { name: t("fx.loadMoreCurrencies") })[0] as HTMLElement,
    );
    await screen.findByRole("option", { name: "USD" });
    expect(
      gets(requests, registerPages).map((request) => request.url.searchParams.get("cursor")),
    ).toEqual([null, "CNY"]);
    fireEvent.change(await source(), { target: { value: "USD" } });
    await waitFor(() => expect(address().get("currency")).toBe("USD"));
  });

  it("AC 2a ③: an unknown address currency is replaced by the default with a note", async () => {
    const before = window.history.length;
    start("?currency=XYZ", threePages, paged);
    await waitFor(() => expect(address().get("currency")).toBeNull());
    expect((await screen.findAllByText(t("fx.choose"))).length).toBeGreaterThan(1);
    expect(window.history.length).toBe(before);
  });

  it("AC 2a ④: a new currency is chosen and only the first register page is read again", async () => {
    const requests = start("", threePages, paged);
    await addCurrency("EUR");
    await waitFor(async () => expect((await source()).value).toBe("EUR"));
    await waitFor(() => expect(gets(requests, registerPages)).toHaveLength(2));
    expect(
      gets(requests, registerPages).every((request) => !request.url.searchParams.has("cursor")),
    ).toBe(true);
  });
});

describe("FX-03 rate entry", () => {
  it("AC 3: a same-day save is the next version; the older one is greyed and named", async () => {
    const requests = start();
    expect(
      await screen.findByText(t("fx.noRates", { currency: "USD", type: "即期" })),
    ).toBeTruthy();
    await saveRate("0.91234567");
    await screen.findByText(t("fx.saved", { date: "2026-07-01", n: 1 }));
    await saveRate("0.91");
    await screen.findByText(t("fx.saved", { date: "2026-07-01", n: 2 }));
    await waitFor(async () => expect(await versionRows()).toHaveLength(2));
    const [v1, v2] = (await versionRows()) as [HTMLElement, HTMLElement];
    expect(v1.textContent).toContain("0.91234567");
    expect(v1.textContent).toContain(t("fx.corrected", { n: 2 }));
    expect(v1.getAttribute("style")).toContain("--color-text-muted");
    expect(v2.textContent).toContain("0.91000000");
    expect(v2.textContent).toContain(t("fx.current"));
    const lists = gets(requests, rateLists);
    expect(lists.every((request) => !request.url.searchParams.has("cursor"))).toBe(true);
    expect(lists).toHaveLength(3);

    await saveRate("0.123456789");
    await waitFor(() => expect(document.activeElement).toBe(input("fx-rate")));
    expect(input("fx-rate").getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByText(t("fx.error.format"))).toBeTruthy();
    await saveRate("0.9", "3");
    await waitFor(() => expect(document.activeElement).toBe(input("fx-factor")));
    expect(input("fx-factor").getAttribute("aria-invalid")).toBe("true");
    expect(requests.some((request) => ["PUT", "DELETE"].includes(request.method))).toBe(false);
  });

  it("AC 4: failed reads and writes say so, keep the input and succeed on [Retry]", async () => {
    start("", [currency("USD")], () => {
      world.failOnce.add("GET /api/v1/companies/DEFAULT/currencies");
      world.failOnce.add("POST /api/v1/companies/DEFAULT/fx-rates");
    });
    fireEvent.click(await screen.findByRole("button", { name: t("master.retry") }));
    await rowOf("USD");
    await saveRate("0.95");
    const retry = await screen.findByRole("button", { name: t("master.retry") });
    expect(screen.getByText(t("master.error"))).toBeTruthy();
    expect(input("fx-rate").value).toBe("0.95");
    fireEvent.click(retry);
    await screen.findByText(t("fx.saved", { date: "2026-07-01", n: 1 }));
    expect(world.rates[0]?.rate).toBe("0.95000000");
  });
});
