import { act, fireEvent, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { currency, rate } from "./fx-rates-fixtures.ts";
import { preparePage, source, t } from "./fx-rates-steps.tsx";
import { panel, star, startInterpret, text, words } from "./support/fx-rate-interpret.tsx";

// AI-28 AC5 (D1105 §5, D1115): a row owns the one panel from its click, while the panel's code is
// still loading. The panel module is held until the test releases it; once loaded it stays cached,
// so the whole first load is one test.
const gate = vi.hoisted(() => {
  let release = () => {};
  const loaded = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { loaded, release: () => release() };
});
vi.mock("../src/ai-interpret/interpret-panel.tsx", async (importOriginal) => {
  await gate.loaded;
  return importOriginal();
});

preparePage();
const day = "2026-07-01";

it("while the panel first loads, only the pressed row opens; collapsing or leaving the list frees the others", async () => {
  const { held } = startInterpret([rate(day, 1), rate(day, 2)], [currency("USD"), currency("VND")]);
  const x = await star(day, 1);
  const y = await star(day, 2);
  fireEvent.click(x);
  expect(y.getAttribute("aria-disabled")).toBe("true");
  expect(y.title).toBe(words.busy);
  fireEvent.click(y);
  expect(y.getAttribute("aria-expanded")).toBe("false");
  fireEvent.click(x);
  expect(y.getAttribute("aria-disabled")).toBeNull();

  fireEvent.click(y);
  expect(x.getAttribute("aria-disabled")).toBe("true");
  fireEvent.change(await source(), { target: { value: "VND" } });
  await screen.findByText(t("fx.noRates", { currency: "VND", type: t("fx.rateType.spot") }));
  fireEvent.change(await source(), { target: { value: "USD" } });
  const again = await star(day, 1);
  expect(again.getAttribute("aria-disabled")).toBeNull();
  expect((await star(day, 2)).getAttribute("aria-disabled")).toBeNull();

  fireEvent.click(again);
  fireEvent.click(await star(day, 2));
  await act(async () => gate.release());
  await screen.findByRole("complementary", { name: text.title });
  expect(screen.getAllByRole("complementary", { name: text.title })).toHaveLength(1);
  expect(again.getAttribute("aria-expanded")).toBe("true");
  expect((await star(day, 2)).getAttribute("aria-expanded")).toBe("false");
  expect(panel()).toBeTruthy();
  expect(held).toEqual([]);
});
