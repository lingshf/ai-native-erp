// TAX-04 page tests: rendering the page and the steps a user takes on it.
import { fireEvent, render, screen } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, vi } from "vitest";
import { App } from "../src/App.tsx";
import { preferenceStorageKey } from "../src/ui/index.ts";
import { taxText } from "../src/ui/tax-labels.ts";
import { type Request, reset, serve } from "./tax-settlement-fixtures.ts";

export const t = taxText("zh");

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

/** Opens `/tax-settlements<to>` in Chinese over the world `setup` arranges. */
export function start(to = "?period=2026-09", setup = () => {}, teaching = false) {
  reset();
  setup();
  const requests = serve();
  const preferences = { language: "zh", theme: "red", teaching };
  window.localStorage.setItem(preferenceStorageKey, JSON.stringify(preferences));
  window.history.replaceState(null, "", `/#/tax-settlements${to}`);
  render(<App />);
  return requests;
}

export const address = () => new URLSearchParams(window.location.hash.split("?")[1] ?? "");
export const input = (id: string) =>
  document.querySelector<HTMLInputElement>(`#${id}`) as HTMLInputElement;
export const change = (id: string, value: string) =>
  fireEvent.change(input(id), { target: { value } });
export const button = (name: string) => screen.getByRole<HTMLButtonElement>("button", { name });
export const click = (name: string) => fireEvent.click(button(name));
export const posts = (requests: Request[]) =>
  requests.filter((request) => request.method === "POST");
export const rowOf = async (text: string) =>
  (await screen.findByRole("cell", { name: text })).closest("tr") as HTMLElement;

/** Waits until the position has loaded and every panel (each loads lazily) is shown. */
export async function ready() {
  await screen.findByRole("button", { name: t("tax.pay") });
  await screen.findByRole("heading", { name: t("tax.history") });
  return screen.findByRole("button", { name: t("tax.preview") });
}

/** A promise the test resolves when it wants the held answers to arrive. */
export function gate() {
  let release = () => {};
  const until = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { until, release: () => release() };
}
