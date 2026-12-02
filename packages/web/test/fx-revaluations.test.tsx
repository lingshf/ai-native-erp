import { fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { fxEn, fxZh } from "../src/ui/fx-labels.ts";
import { fxRevaluationEn, fxRevaluationZh } from "../src/ui/fx-revaluation-labels.ts";
import { label } from "../src/ui/labels.ts";
import { cash, settings, world } from "./fx-revaluations-fixtures.ts";
import {
  change,
  click,
  field,
  fillSettings,
  localDay,
  preparePage,
  reads,
  rowsOf,
  section,
  start,
  t,
  writes,
} from "./fx-revaluations-steps.tsx";

preparePage();

const effectiveReads = (requests: ReturnType<typeof start>) => reads(requests, /\/effective$/u);
const accountsLoaded = () => screen.findAllByRole("option", { name: "6062 · Account 6062" });
/** A full first page (1002, 1100–1198); registering 1199 lands on page two. */
async function registerPastPageOne(failing: RegExp | null = null) {
  const requests = start("", () => {
    world.cash = [
      ...Array.from({ length: 99 }, (_, index) => cash(String(1100 + index))),
      cash("1002"),
    ].sort((a, b) => a.account.localeCompare(b.account));
  });
  await waitFor(async () => expect(await rowsOf(t("fx.cash"))).toHaveLength(100));
  await screen.findAllByRole("option", { name: "1199 · Account 1199" });
  world.failing = failing;
  change("fxr-cash-account", "1199");
  change("fxr-cash-currency", "usd");
  click(await section(t("fx.cash")), t("fx.cash.register"));
  return requests;
}
const save = async () => click(await section(t("fx.settings")), t("fx.save"));

describe("FX-08c settings", () => {
  it("c2: shows the settings in effect, saves the next revision, and keeps a backdated day by its field", async () => {
    start();
    expect(
      await screen.findByText(t("fx.settings.current", settings(1, "2000-01-01"))),
    ).toBeTruthy();
    await accountsLoaded();
    expect(field<HTMLSelectElement>("fxr-settings-unrealizedLoss").value).toBe("6604");
    change("fxr-settings-effectiveFrom", "1999-12-31");
    await save();
    expect(await screen.findByText(t("fx.error.backdated"))).toBeTruthy();
    await waitFor(() => expect(document.activeElement?.id).toBe("fxr-settings-effectiveFrom"));
    change("fxr-settings-effectiveFrom", localDay());
    await save();
    const revision2 = { revision: 2, effectiveFrom: localDay() };
    expect(await screen.findByText(t("fx.settings.saved", revision2))).toBeTruthy();
    expect(await screen.findByText(t("fx.settings.current", revision2))).toBeTruthy();
  });

  it("c2a (i): with no revision the empty state offers the form; today's revision becomes current", async () => {
    const requests = start("", () => {
      world.settings = [];
    });
    expect(await screen.findByText(t("fx.settings.none"))).toBeTruthy();
    await accountsLoaded();
    fillSettings(localDay());
    await save();
    const revision1 = { revision: 1, effectiveFrom: localDay() };
    expect(await screen.findByText(t("fx.settings.saved", revision1))).toBeTruthy();
    expect(await screen.findByText(t("fx.settings.current", revision1))).toBeTruthy();
    expect(effectiveReads(requests)[0]?.url.searchParams.get("date")).toBe(localDay());
  });

  it("c2a (ii): a revision from tomorrow is never shown as current, nor one saved for later", async () => {
    const requests = start("", () => {
      world.settings = [settings(1, localDay(1))];
    });
    expect(await screen.findByText(t("fx.settings.none"))).toBeTruthy();
    await accountsLoaded();
    expect(field<HTMLSelectElement>("fxr-settings-realizedGain").value).toBe("");
    fillSettings(localDay(2));
    await save();
    expect(
      await screen.findByText(t("fx.settings.saved", { revision: 2, effectiveFrom: localDay(2) })),
    ).toBeTruthy();
    await waitFor(() => expect(effectiveReads(requests)).toHaveLength(2));
    expect(await screen.findByText(t("fx.settings.none"))).toBeTruthy();
    for (const [revision, offset] of [
      [1, 1],
      [2, 2],
    ])
      expect(
        screen.queryByText(t("fx.settings.current", { revision, effectiveFrom: localDay(offset) })),
      ).toBeNull();
  });

  it.each(["500", "network"] as const)(
    "c2a (iii): a failed read (%s) shows [Retry], not the empty state",
    async (failure) => {
      start("", () => {
        world.effectiveFails = failure;
      });
      const settingsArea = await section(t("fx.settings"));
      expect(await settingsArea.findByRole("button", { name: t("master.retry") })).toBeTruthy();
      expect(settingsArea.queryByText(t("fx.settings.none"))).toBeNull();
      expect(
        (settingsArea.getByRole("button", { name: t("fx.save") }) as HTMLButtonElement).disabled,
      ).toBe(true);
      world.effectiveFails = null;
      click(settingsArea, t("master.retry"));
      expect(
        await settingsArea.findByText(t("fx.settings.current", settings(1, "2000-01-01"))),
      ).toBeTruthy();
    },
  );
});

describe("FX-08c cash accounts", () => {
  it("c3: 100 a page, [Load more] without repeats, a new account listed, a currency refusal by its field", async () => {
    const requests = start("", () => {
      world.cash = Array.from({ length: 101 }, (_, index) => cash(String(2000 + index)));
    });
    await waitFor(async () => expect(await rowsOf(t("fx.cash"))).toHaveLength(100));
    click(await section(t("fx.cash")), t("fx.loadMore"));
    await waitFor(async () => expect(await rowsOf(t("fx.cash"))).toHaveLength(101));
    const codes = (await rowsOf(t("fx.cash"))).map((row) => row.querySelector("td")?.textContent);
    expect(new Set(codes).size).toBe(101);
    expect(reads(requests, /\/account-currencies$/u)[0]?.url.searchParams.get("limit")).toBe("100");

    await screen.findAllByRole("option", { name: "1002 · Account 1002" });
    change("fxr-cash-account", "1002");
    change("fxr-cash-currency", "cny");
    click(await section(t("fx.cash")), t("fx.cash.register"));
    expect(await screen.findByText(t("fx.error.cashCurrency"))).toBeTruthy();
    expect(field("fxr-cash-currency").getAttribute("aria-invalid")).toBe("true");
    change("fxr-cash-currency", "usd");
    click(await section(t("fx.cash")), t("fx.cash.register"));
    await waitFor(async () =>
      expect((await rowsOf(t("fx.cash")))[0]?.textContent).toContain("1002USD"),
    );
    expect(writes(requests, /\/account-currencies$/u).at(-1)?.body).toEqual({
      account: "1002",
      currency: "USD",
    });
  });

  it("c3: a registration past page one pages on until the saved account is listed", async () => {
    await registerPastPageOne();
    await waitFor(async () =>
      expect((await rowsOf(t("fx.cash"))).at(-1)?.textContent).toContain("1199USD"),
    );
    const codes = (await rowsOf(t("fx.cash"))).map((row) => row.querySelector("td")?.textContent);
    expect(new Set(codes).size).toBe(101);
  });

  it("c3: a failing next page stops the paging and shows [Retry], which recovers", async () => {
    const requests = await registerPastPageOne(/account-currencies\?.*cursor=/u);
    const cashSection = await section(t("fx.cash"));
    const retry = await cashSection.findByRole("button", { name: t("master.retry") });
    const nextPages = () =>
      reads(requests, /\/account-currencies$/u).filter((r) => r.url.searchParams.has("cursor"));
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(nextPages()).toHaveLength(1);
    expect(await rowsOf(t("fx.cash"))).toHaveLength(100);
    world.failing = null;
    fireEvent.click(retry);
    await waitFor(async () =>
      expect((await rowsOf(t("fx.cash"))).at(-1)?.textContent).toContain("1199USD"),
    );
    expect(nextPages()).toHaveLength(2);
    expect(cashSection.queryByRole("button", { name: t("master.retry") })).toBeNull();
  });

  it("c3: a failed refresh after the first registration shows [Retry], not the empty list", async () => {
    start("");
    const cashSection = await section(t("fx.cash"));
    await cashSection.findByText(t("fx.cash.none"));
    await screen.findAllByRole("option", { name: "1002 · Account 1002" });
    world.failing = /account-currencies\?/u;
    change("fxr-cash-account", "1002");
    change("fxr-cash-currency", "usd");
    click(cashSection, t("fx.cash.register"));
    const retry = await cashSection.findByRole("button", { name: t("master.retry") });
    expect(cashSection.queryByText(t("fx.cash.none"))).toBeNull();
    world.failing = null;
    fireEvent.click(retry);
    await waitFor(async () =>
      expect((await rowsOf(t("fx.cash")))[0]?.textContent).toContain("1002USD"),
    );
  });

  it("c2/c3: a failed account read is shown with [Retry]; both forms wait for the accounts", async () => {
    start("", () => {
      world.failing = /\/accounts(\?|$)/u;
    });
    await waitFor(() =>
      expect(screen.getAllByRole("button", { name: t("master.retry") })).toHaveLength(2),
    );
    const retries = screen.getAllByRole("button", { name: t("master.retry") });
    expect(field("fxr-settings-realizedGain").disabled).toBe(true);
    expect(field("fxr-cash-account").disabled).toBe(true);
    world.failing = null;
    fireEvent.click(retries[0] as HTMLElement);
    await waitFor(() => expect(field("fxr-cash-account").disabled).toBe(false));
    expect(field("fxr-settings-realizedGain").disabled).toBe(false);
    expect(screen.queryByRole("button", { name: t("master.retry") })).toBeNull();
  });
});

describe("FX-08c preferences and texts", () => {
  it("x1: language, theme and teaching keep the input and write nothing", async () => {
    const requests = start("", () => {}, true);
    expect(await screen.findByText(t("fx.teaching.revaluation"))).toBeTruthy();
    await accountsLoaded();
    change("fxr-settings-effectiveFrom", "2030-01-02");
    change("fxr-cash-currency", "usd");
    change("fxr-run-revaluationDate", "2026-07-31");
    fireEvent.change(screen.getByLabelText(label("zh", "shell.language")), {
      target: { value: "en" },
    });
    fireEvent.change(screen.getByLabelText(label("en", "shell.theme")), {
      target: { value: "green" },
    });
    fireEvent.click(field("workspace-teaching"));
    await screen.findByRole("heading", { name: fxRevaluationEn["fx.settings"] });
    expect(screen.queryByText(fxRevaluationEn["fx.teaching.revaluation"])).toBeNull();
    expect(field("fxr-settings-effectiveFrom").value).toBe("2030-01-02");
    expect(field("fxr-cash-currency").value).toBe("USD");
    expect(field("fxr-run-revaluationDate").value).toBe("2026-07-31");
    expect(requests.some((request) => request.method !== "GET")).toBe(false);
  });

  it("x1: a key shared with the rates page reads the same in both languages", () => {
    const shared = Object.keys(fxRevaluationEn).filter((key) => key in fxEn);
    expect(shared.length).toBeGreaterThan(5);
    for (const key of shared) {
      expect([key, fxRevaluationEn[key as keyof typeof fxRevaluationEn]]).toEqual([
        key,
        fxEn[key as keyof typeof fxEn],
      ]);
      expect([key, fxRevaluationZh[key as keyof typeof fxRevaluationZh]]).toEqual([
        key,
        fxZh[key as keyof typeof fxZh],
      ]);
    }
  });
});
