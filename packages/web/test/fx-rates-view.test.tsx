import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { label } from "../src/ui/labels.ts";
import { currency, rate, world } from "./fx-rates-fixtures.ts";
import {
  address,
  gate,
  gets,
  input,
  preparePage,
  rateLists,
  source,
  start,
  switchCompany,
  t,
  versionRows,
} from "./fx-rates-steps.tsx";

preparePage();

const day = (offset: number) => new Date(Date.UTC(2026, 0, 1 + offset)).toISOString().slice(0, 10);
const select = (id: string) =>
  document.querySelector<HTMLSelectElement>(`#${id}`) as HTMLSelectElement;
const nextPage = () => fireEvent.click(screen.getByRole("button", { name: t("fx.nextPage") }));
const effectiveOn = (requests: ReturnType<typeof start>, date: string) =>
  gets(requests, /\/fx-rates\/effective$/u).filter(
    (request) => request.url.searchParams.get("date") === date,
  );

describe("FX-03 version pages", () => {
  it("AC 5: 150 versions show 100, then all 150 without repeats after [Next page]", async () => {
    start("", [currency("USD")], () => {
      world.rates = Array.from({ length: 150 }, (_, index) => rate(day(index), 1));
    });
    await waitFor(async () => expect(await versionRows()).toHaveLength(100));
    nextPage();
    await waitFor(async () => expect(await versionRows()).toHaveLength(150));
    const days = (await versionRows()).map((row) => row.querySelector("td")?.textContent);
    expect(new Set(days).size).toBe(150);
  });

  it("AC 5a: a day split across pages is corrected from the first page on", async () => {
    const requests = start("", [currency("USD")], () => {
      world.rates = Array.from({ length: 101 }, (_, index) => rate("2026-07-01", index + 1));
    });
    await waitFor(async () => expect(await versionRows()).toHaveLength(100));
    const first = await versionRows();
    expect(first.every((row) => row.textContent?.includes(t("fx.corrected", { n: 101 })))).toBe(
      true,
    );
    expect(first.some((row) => row.textContent?.includes(t("fx.current")))).toBe(false);
    expect(effectiveOn(requests, "2026-07-01")).toHaveLength(1);
    nextPage();
    await waitFor(async () => expect(await versionRows()).toHaveLength(101));
    expect((await versionRows()).at(-1)?.textContent).toContain(t("fx.current"));
  });
});

describe("FX-03 preferences and address", () => {
  it("AC 6: language, theme and teaching keep the input and write nothing", async () => {
    const requests = start("", [currency("USD")], () => {}, true);
    expect(await screen.findByText(t("fx.teaching.rates"))).toBeTruthy();
    await screen.findByRole("button", { name: t("fx.save") });
    fireEvent.change(input("fx-rate"), { target: { value: "0.5" } });
    fireEvent.change(input("fx-note"), { target: { value: "draft" } });
    fireEvent.change(screen.getByLabelText(label("zh", "shell.language")), {
      target: { value: "en" },
    });
    fireEvent.change(screen.getByLabelText(label("en", "shell.theme")), {
      target: { value: "green" },
    });
    fireEvent.click(document.querySelector("#workspace-teaching") as HTMLInputElement);
    await screen.findByRole("button", { name: "Save" });
    expect(screen.queryByText(/The source currency is the currency/u)).toBeNull();
    expect(input("fx-rate").value).toBe("0.5");
    expect(input("fx-note").value).toBe("draft");
    expect(requests.some((request) => request.method !== "GET")).toBe(false);
  });

  it("AC 6a: the address restores all four filters, goes back, and a company switch starts afresh", async () => {
    const to = "?company=DEFAULT&type=closing&currency=USD&from=2026-07-01";
    const requests = start(to, [currency("USD"), currency("VND")], () => {
      world.currencies.get("SECOND")?.push(currency("EUR"));
    });
    await waitFor(async () => expect((await source()).value).toBe("USD"));
    expect(select("fx-type").value).toBe("closing");
    expect(input("fx-from").value).toBe("2026-07-01");
    await waitFor(() => expect(gets(requests, rateLists)).toHaveLength(1));
    const [list] = gets(requests, rateLists);
    expect(list?.url.searchParams.get("type")).toBe("closing");
    expect(list?.url.searchParams.get("from")).toBe("2026-07-01");
    expect(list?.url.searchParams.has("cursor")).toBe(false);

    fireEvent.change(await source(), { target: { value: "VND" } });
    await waitFor(() => expect(address().get("currency")).toBe("VND"));
    window.history.back();
    await waitFor(async () => expect((await source()).value).toBe("USD"));

    fireEvent.change(input("fx-rate"), { target: { value: "0.5" } });
    fireEvent.change(select("fx-company"), { target: { value: "SECOND" } });
    await waitFor(async () => expect((await source()).value).toBe("EUR"));
    expect(address().toString()).toBe("company=SECOND");
    expect(select("fx-type").value).toBe("spot");
    expect(input("fx-from").value).toBe("");
    expect(input("fx-rate").value).toBe("");
  });

  it("AC 6a: a deactivated address currency is replaced by the default with a note", async () => {
    start("?currency=AUD", [currency("AUD", false), currency("USD")]);
    await waitFor(() => expect(address().get("currency")).toBe("USD"));
    expect(
      await screen.findByText(t("fx.addressCurrency", { code: "AUD", next: "USD" })),
    ).toBeTruthy();
    await waitFor(async () => expect((await source()).value).toBe("USD"));
  });

  it("AC 6a: a deactivation answered after a company switch leaves the new company in place", async () => {
    const held = gate();
    const requests = start("?currency=USD", [currency("USD")], () => {
      world.currencies.get("SECOND")?.push(currency("EUR"));
      world.holdWrites = held.until;
    });
    await waitFor(async () => expect((await source()).value).toBe("USD"));
    fireEvent.click(screen.getByRole("button", { name: t("fx.deactivate") }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: t("fx.deactivate") }));
    switchCompany("SECOND");
    await waitFor(async () => expect((await source()).value).toBe("EUR"));

    held.release();
    // The late answer still refreshes the old company's register: its handler has run.
    const defaultPages = /\/DEFAULT\/currencies$/u;
    await waitFor(() => expect(gets(requests, defaultPages)).toHaveLength(2));
    expect(address().toString()).toBe("company=SECOND");
    expect((await source()).value).toBe("EUR");
  });
});
