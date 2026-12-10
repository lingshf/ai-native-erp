import { act, fireEvent } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { accountInterpretWords } from "../src/accounts/account-interpret.tsx";
import { account, accountsUi, openAccounts } from "./support/account-interpret-api.tsx";

// AI-27 (D1104 ⑤, D1115): a row owns the one panel from its click, while the panel's code is still
// loading. The panel module is held until the test releases it; once loaded it stays cached, so the
// whole first load is one test.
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

afterEach(() => {
  window.history.replaceState(null, "", "/");
  window.localStorage.clear();
});
const zh = accountInterpretWords.zh;
const ui = accountsUi();
const disabled = (code: string) => ui.star(code).getAttribute("aria-disabled");

it("while the panel first loads, only the pressed row opens; collapsing or leaving the company frees the others", async () => {
  const held = openAccounts([account("1500"), account("1600")]);
  const x = await ui.findStar("1500");
  const y = ui.star("1600");
  fireEvent.click(x);
  expect(disabled("1600")).toBe("true");
  expect(y.title).toBe(zh.other);
  fireEvent.click(y);
  expect(y.getAttribute("aria-expanded")).toBe("false");
  fireEvent.click(x);
  expect(disabled("1600")).toBeNull();

  fireEvent.click(y);
  expect(disabled("1500")).toBe("true");
  const shell = document.getElementById("workspace-company") as HTMLSelectElement;
  fireEvent.change(shell, { target: { value: "AI" } });
  await ui.findStar("1001");
  expect(disabled("1001")).toBeNull();
  fireEvent.change(shell, { target: { value: "DEFAULT" } });
  await ui.findStar("1500");
  expect(disabled("1500")).toBeNull();
  expect(disabled("1600")).toBeNull();

  fireEvent.click(ui.star("1500"));
  fireEvent.click(ui.star("1600"));
  await act(async () => gate.release());
  await ui.findPanel();
  expect(ui.panels()).toHaveLength(1);
  expect(ui.star("1500").getAttribute("aria-expanded")).toBe("true");
  expect(ui.star("1600").getAttribute("aria-expanded")).toBe("false");
  expect(held).toEqual([]);
});
