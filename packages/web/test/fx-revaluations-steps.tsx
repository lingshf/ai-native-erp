// FX-08c page tests: rendering the revaluation page and the steps a user takes on it.
import { fireEvent, render, screen, within } from "@testing-library/react";
import { App } from "../src/App.tsx";
import { fxRevaluationText } from "../src/ui/fx-revaluation-labels.ts";
import { prefer } from "./fx-rates-steps.tsx";
import { type Request, reset, serve } from "./fx-revaluations-fixtures.ts";

export { preparePage } from "./fx-rates-steps.tsx";
export const t = fxRevaluationText("zh");

/** The page's local calendar day `offset` days from today. */
export function localDay(offset = 0) {
  const day = new Date();
  day.setDate(day.getDate() + offset);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;
}

/** Opens `/fx-revaluations<to>` in Chinese over the world `setup` prepares. */
export function start(to = "", setup = () => {}, teaching = false) {
  reset();
  setup();
  const requests = serve();
  prefer("zh", teaching);
  window.history.replaceState(null, "", `/#/fx-revaluations${to}`);
  render(<App />);
  return requests;
}

export const address = () => new URLSearchParams(window.location.hash.split("?")[1] ?? "");
export const field = <T extends HTMLElement = HTMLInputElement>(id: string) =>
  document.querySelector<T>(`#${id}`) as T;
export const change = (id: string, value: string) =>
  fireEvent.change(field(id), { target: { value } });
export const writes = (requests: Request[], path: RegExp) =>
  requests.filter((request) => request.method === "POST" && path.test(request.url.pathname));
export const reads = (requests: Request[], path: RegExp) =>
  requests.filter((request) => request.method === "GET" && path.test(request.url.pathname));

export const section = async (title: string) =>
  within((await screen.findByRole("heading", { name: title })).closest("section") as HTMLElement);
export const rowsOf = async (name: string) =>
  within(await screen.findByRole("table", { name }))
    .getAllByRole("row")
    .slice(1);
export const click = (scope: { getByRole: typeof screen.getByRole }, name: string) =>
  fireEvent.click(scope.getByRole("button", { name }));

/** Fills the four settings accounts and the valid-from day. */
export function fillSettings(effectiveFrom: string) {
  const accounts = {
    realizedGain: "6061",
    realizedLoss: "6603",
    unrealizedGain: "6062",
    unrealizedLoss: "6604",
  };
  for (const [name, code] of Object.entries(accounts)) change(`fxr-settings-${name}`, code);
  change("fxr-settings-effectiveFrom", effectiveFrom);
}

/** Runs a preview of the scope and day the page shows. */
export async function runPreview() {
  const run = await section(t("fx.run"));
  click(run, t("fx.preview"));
  return run;
}
