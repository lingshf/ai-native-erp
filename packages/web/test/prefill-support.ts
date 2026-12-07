// FLAKE-16 (D962): the calculator pages a `?sample=` deep link prefills, and the ways the page can
// come up late — a loaded scheduler (#687) and a page chunk that arrives after the companies (D953).
import { screen } from "@testing-library/react";
import { expect, vi } from "vitest";
import {
  fa7BadDebtAllowance,
  ma1Cvp,
  ma2StandardCost,
  ma5FlexibleBudget,
  ma6CapitalBudgeting,
  ma7ActivityCosting,
  ma8ProcessCosting,
  ma9SpecialOrder,
} from "@erp/core/textbook";
import { serve } from "./cvp-stub.ts";
import { serveVariance } from "./variance-stub.ts";

export type SamplePage = {
  code: string;
  path: string;
  /** The lazily loaded page module, as App.tsx imports it. */
  module: string;
  sample: object;
  serve: () => ReturnType<typeof serve>;
  /** MA-1 and MA-2 calculate on the server: the request and where its body keeps the inputs. */
  calculation?: { path: string; inputs: (body: { inputs?: object }) => object | undefined };
};

export const samplePages: readonly SamplePage[] = [
  {
    code: "FA-7",
    path: "/bad-debt-allowance",
    module: "../src/receivables/BadDebtAllowance.tsx",
    sample: fa7BadDebtAllowance.inputs,
    serve: () => serve(),
  },
  {
    code: "MA-1",
    path: "/management/cvp",
    module: "../src/management/Cvp.tsx",
    sample: ma1Cvp.inputs,
    serve: () => serve(),
    calculation: { path: "/api/v1/ma/cvp", inputs: (body) => body },
  },
  {
    code: "MA-2",
    path: "/management/variance",
    module: "../src/management/Variance.tsx",
    sample: ma2StandardCost.inputs,
    serve: () => serveVariance(),
    calculation: { path: "/api/v1/ma/variance", inputs: (body) => body.inputs },
  },
  ...(
    [
      ["MA-5", "flexible-budget", "FlexibleBudget", ma5FlexibleBudget.inputs],
      ["MA-6", "capital-budgeting", "CapitalBudgeting", ma6CapitalBudgeting.inputs],
      ["MA-7", "activity-costing", "ActivityCosting", ma7ActivityCosting.inputs],
      ["MA-8", "process-costing", "ProcessCosting", ma8ProcessCosting.inputs],
      ["MA-9", "special-order", "SpecialOrder", ma9SpecialOrder.inputs],
    ] as const
  ).map(([code, route, file, sample]) => ({
    code,
    path: `/management/${route}`,
    module: `../src/management/${file}.tsx`,
    sample,
    serve: () => serve(),
  })),
];

/** Every string in the sample, each as many times as it occurs: what its fields must show. */
export function sampleValues(sample: unknown): string[] {
  if (typeof sample === "string") return [sample];
  return Object.values(sample as object).flatMap(sampleValues);
}

/** Every text field's value; the page's own fields are the only text fields these pages have. */
export const shownValues = () =>
  screen.queryAllByRole<HTMLInputElement>("textbox").map((field) => field.value);

/** Each of `expected` is shown, in as many fields as it occurs in `expected`. */
export function expectShown(shown: readonly string[], expected: readonly string[]) {
  const left = [...shown];
  for (const value of expected) {
    const at = left.indexOf(value);
    expect(at, `"${value}" in ${JSON.stringify(shown)}`).toBeGreaterThanOrEqual(0);
    left.splice(at, 1);
  }
}

/**
 * A loaded machine, as on the CI runner that failed (#687): every clock read of React's scheduler
 * reports 10 ms more, so the scheduler hands the thread back between a commit and its effects.
 */
export function slowScheduler() {
  const now = performance.now.bind(performance);
  let spent = 0;
  vi.spyOn(performance, "now").mockImplementation(() => {
    spent += 10;
    return now() + spent;
  });
}

/**
 * D953: a fresh App whose page chunk has not arrived yet; `arrive` delivers it later, outside any
 * act, so the page mounts in a scheduler task of its own, as a chunk fetched over the network does.
 */
export async function withPendingPage(module: string) {
  let arrive = () => {};
  const arrived = new Promise<void>((resolve) => (arrive = resolve));
  vi.resetModules();
  vi.doMock(module, async (load) => {
    await arrived;
    return load();
  });
  return { App: (await import("../src/App.tsx")).App, arrive };
}

/** Resolves once the companies request has answered and React Query has told its readers. */
export async function companiesKnown() {
  const companies = () =>
    vi.mocked(fetch).mock.calls.findIndex(([path]) => String(path).startsWith("/api/v1/companies"));
  await vi.waitFor(() => expect(companies()).toBeGreaterThanOrEqual(0));
  await vi.mocked(fetch).mock.results[companies()]?.value;
  await new Promise((resolve) => setTimeout(resolve));
}

/**
 * Runs `use` in the microtask the page's first text field appears, before React has run the
 * effects of the commit that showed it; resolves with what `use` returned.
 */
export function onFirstField<T>(use: (field: HTMLInputElement) => T) {
  return new Promise<T>((resolve) => {
    const observer = new MutationObserver(() => {
      const field = screen.queryAllByRole<HTMLInputElement>("textbox")[0];
      if (!field || field.disabled) return;
      observer.disconnect();
      resolve(use(field));
    });
    observer.observe(document.body, { childList: true, subtree: true });
  });
}
