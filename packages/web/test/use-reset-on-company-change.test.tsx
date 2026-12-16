// UI-19 (D1255): the shared company-change reset used by every ✦ page that keeps `opened`.
import { act, renderHook } from "@testing-library/react";
import { expect, it } from "vitest";
import { useResetOnCompanyChange } from "../src/ui/use-reset-on-company-change.ts";

const held = (company: string) =>
  renderHook(({ company }) => useResetOnCompanyChange(company, false), {
    initialProps: { company },
  });

it("A → B → A reads the initial value again, not A's earlier one", () => {
  const hook = held("A");
  act(() => hook.result.current[1](true));
  hook.rerender({ company: "B" });
  expect(hook.result.current[0]).toBe(false);
  hook.rerender({ company: "A" });
  expect(hook.result.current[0]).toBe(false);
});

it("a value set on B belongs to B only", () => {
  const hook = held("A");
  hook.rerender({ company: "B" });
  act(() => hook.result.current[1](true));
  expect(hook.result.current[0]).toBe(true);
  hook.rerender({ company: "A" });
  expect(hook.result.current[0]).toBe(false);
});

it("keeps the value over renders of the same company", () => {
  const hook = held("A");
  act(() => hook.result.current[1](true));
  hook.rerender({ company: "A" });
  hook.rerender({ company: "A" });
  expect(hook.result.current[0]).toBe(true);
});
