// FLAKE-16 (D962): a `?sample=` deep link is the page's first state (FLAKE-15 direction 1) — the
// sample is in every field when they first work, is written once, and never overwrites what the user
// typed — and FA-7's added row takes the focus however late React runs its effects (D953).
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fa7BadDebtAllowance } from "@erp/core/textbook";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { badDebtAllowanceZh as zh } from "../src/receivables/bad-debt-allowance-labels.ts";
import { prefer } from "./bank-reconciliation-support.ts";
import { bodies } from "./cvp-stub.ts";
import {
  companiesKnown,
  expectShown,
  onFirstField,
  type SamplePage,
  samplePages,
  sampleValues,
  shownValues,
  slowScheduler,
  withPendingPage,
} from "./prefill-support.ts";

const pending = new Set<string>();
afterEach(() => {
  cleanup();
  for (const module of pending) vi.doUnmock(module);
  pending.clear();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const timings = ["at once", "on a loaded scheduler", "with a late page chunk"] as const;
type Timing = (typeof timings)[number];
const cases = samplePages.flatMap((page) =>
  timings.map((timing) => [page.code, timing, page] as [string, Timing, SamplePage]),
);

/** Opens the page's deep link the given way; `strict` renders it in React's StrictMode. */
async function open(page: SamplePage, timing: Timing, strict = false) {
  window.history.replaceState(null, "", `/#${page.path}?sample=${page.code}`);
  const fetcher = page.serve();
  prefer("zh", false, "red");
  if (timing !== "at once") slowScheduler();
  const late = timing === "with a late page chunk" ? await withPendingPage(page.module) : undefined;
  if (late) pending.add(page.module);
  const Shell = late?.App ?? App;
  return {
    fetcher,
    show: async () => {
      render(
        strict ? (
          <StrictMode>
            <Shell />
          </StrictMode>
        ) : (
          <Shell />
        ),
      );
      if (!late) return;
      await companiesKnown();
      late.arrive();
    },
  };
}

const leftAddress = (page: SamplePage) =>
  vi.waitFor(() => expect(window.location.hash).toBe(`#${page.path}`));

describe("a deep link's sample is the first state (FLAKE-16 AC 1, 2, 4b)", () => {
  it.each(cases)("%s has the sample when its fields first work, %s", async (_, timing, page) => {
    const { show } = await open(page, timing);
    const first = onFirstField(shownValues);
    await show();
    expectShown(await first, sampleValues(page.sample));
    await leftAddress(page);
    expectShown(shownValues(), sampleValues(page.sample));
  });

  it.each(cases)("%s keeps a field typed on first use, %s", async (_, timing, page) => {
    const { fetcher, show } = await open(page, timing, true);
    const typed = onFirstField((field) => {
      fireEvent.change(field, { target: { value: "7" } });
      return field.id;
    });
    await show();
    const id = await typed;
    await leftAddress(page);
    await new Promise((resolve) => setTimeout(resolve));
    expect((document.getElementById(id) as HTMLInputElement).value).toBe("7");
    if (page.calculation)
      expect(bodies(fetcher, page.calculation.path).map(page.calculation.inputs)).toEqual([
        page.sample,
      ]);
  });
});

describe("✦ interprets the sample once (FLAKE-16 AC 4b)", () => {
  it.each(samplePages.map((page) => [page.code, page] as [string, SamplePage]))(
    "%s sends one request",
    async (_, page) => {
      const { fetcher, show } = await open(page, "at once", true);
      await show();
      await leftAddress(page);
      const explain = await screen.findByRole("button", { name: /^✦ .*解读/ });
      fireEvent.click(explain);
      const send = `✦ ${interpretLabels.zh.demoSend}`;
      fireEvent.click(await screen.findByRole("button", { name: send }));
      await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(1));
      await new Promise((resolve) => setTimeout(resolve));
      const sent = bodies(fetcher, "/api/v1/ai/interpret");
      expect(sent).toHaveLength(1);
      expect(sent[0].scope.inputs).toEqual(page.sample);
      const posted = fetcher.mock.calls.filter(([, init]) => init?.method === "POST");
      const calculations = page.calculation ? [page.calculation.path] : [];
      expect(posted.map(([url]) => String(url)).sort()).toEqual(
        ["/api/v1/ai/interpret", ...calculations].sort(),
      );
    },
  );
});

const fa7 = samplePages.find((page) => page.code === "FA-7") as SamplePage;
const nameOf = (row: number) => screen.getByLabelText(`第 ${row} 组：${zh["badDebt.label"]}`);

describe("FA-7 adds a row on first use (FLAKE-16 AC 3, 4)", () => {
  it.each(timings)("keeps the five groups and focuses row 6's name, %s", async (timing) => {
    const { show } = await open(fa7, timing);
    const added = onFirstField(() => {
      const before = shownValues();
      fireEvent.click(screen.getByRole("button", { name: zh["badDebt.addRow"] }));
      return before;
    });
    await show();
    expectShown(await added, sampleValues(fa7BadDebtAllowance.inputs));
    await leftAddress(fa7);
    expect(document.activeElement).toBe(nameOf(6));
    expectShown(shownValues(), [...sampleValues(fa7BadDebtAllowance.inputs), "", "", ""]);
  });
});
