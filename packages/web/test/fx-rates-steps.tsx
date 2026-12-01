// FX-03 page tests: rendering the page and the steps a user takes on it.
import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, vi } from "vitest";
import { App } from "../src/App.tsx";
import { fxText } from "../src/ui/fx-labels.ts";
import { preferenceStorageKey } from "../src/ui/index.ts";
import { currency, type Request, reset, serve, world } from "./fx-rates-fixtures.ts";

export const t = fxText("zh");

export function prefer(language: "zh" | "en", teaching: boolean) {
  const theme = language === "zh" ? "red" : "green";
  window.localStorage.setItem(preferenceStorageKey, JSON.stringify({ language, theme, teaching }));
}
export const open = (to = "") => window.history.replaceState(null, "", `/#/fx-rates${to}`);
export const address = () => new URLSearchParams(window.location.hash.split("?")[1] ?? "");

/** jsdom has no modal dialogs; each test leaves the address, preferences and fetch as found. */
export function preparePage() {
  const native = {
    showModal: HTMLDialogElement.prototype.showModal,
    close: HTMLDialogElement.prototype.close,
  };
  beforeAll(() => {
    HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
      this.open = false;
    };
  });
  afterAll(() => Object.assign(HTMLDialogElement.prototype, native));
  afterEach(() => {
    window.history.replaceState(null, "", "/");
    window.localStorage.clear();
    vi.unstubAllGlobals();
  });
}

/** Opens `/fx-rates<to>` in Chinese, teaching on or off, over a register of CNY plus `codes`. */
export function start(to = "", codes = [currency("USD")], setup = () => {}, teaching = false) {
  reset(codes);
  setup();
  const requests = serve();
  prefer("zh", teaching);
  open(to);
  render(<App />);
  return requests;
}

/** AC 2a: AUD (deactivated) and CNY | USD, VND | ZAR, two a page. */
export const threePages = [
  currency("AUD", false),
  currency("USD"),
  currency("VND"),
  currency("ZAR"),
];
export const paged = () => {
  world.currencyPage = 2;
};

/** A promise the test resolves when it wants the held answers to arrive. */
export function gate() {
  let release = () => {};
  const until = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { until, release: () => release() };
}
export const company = () =>
  document.querySelector<HTMLSelectElement>("#fx-company") as HTMLSelectElement;
export const switchCompany = (code: string) =>
  fireEvent.change(company(), { target: { value: code } });

export const gets = (requests: Request[], path: RegExp) =>
  requests.filter((request) => request.method === "GET" && path.test(request.url.pathname));
export const registerPages = /\/currencies$/u;
export const rateLists = /\/fx-rates$/u;
export const input = (id: string) =>
  document.querySelector<HTMLInputElement>(`#${id}`) as HTMLInputElement;
export const source = () => screen.findByLabelText<HTMLSelectElement>(t("fx.source"));
export const rowOf = async (code: string) =>
  (await screen.findByRole("cell", { name: code })).closest("tr") as HTMLElement;
export const versionRows = async () =>
  within(await screen.findByRole("table", { name: t("fx.rates") }))
    .getAllByRole("row")
    .slice(1);

export async function addCurrency(code: string) {
  const form = within(await screen.findByRole("form", { name: t("fx.addCurrency") }));
  fireEvent.change(form.getByLabelText(t("fx.code")), { target: { value: code } });
  fireEvent.click(form.getByRole("button", { name: t("fx.addCurrency") }));
}

export async function saveRate(rate: string, factor = "1") {
  await screen.findByRole("button", { name: t("fx.save") });
  fireEvent.change(input("fx-validFrom"), { target: { value: "2026-07-01" } });
  fireEvent.change(input("fx-rate"), { target: { value: rate } });
  fireEvent.change(input("fx-factor"), { target: { value: factor } });
  fireEvent.click(screen.getByRole("button", { name: t("fx.save") }));
}
