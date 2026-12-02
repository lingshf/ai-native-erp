import { render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { expect, it, onTestFinished, vi } from "vitest";
import { type AiPanelSlot, panelRetryUrl } from "../src/journals/ai-panel-slot.tsx";

// AI-LAZY (D855): [Retry] imports only the failed panel chunk of this build, under a fresh query.
const origin = "https://erp.example";
const retry = (message: string, base = "/") => panelRetryUrl(message, origin, base, 7);

it("accepts the failed same-origin assets chunk and replaces any earlier query", () => {
  const chunk = `${origin}/assets/AiPanel-Ab12_-x.js`;
  expect(retry(`Failed to fetch dynamically imported module: ${chunk}`)).toBe(`${chunk}?retry=7`);
  expect(retry(`error loading dynamically imported module: ${chunk}?retry=3`)).toBe(
    `${chunk}?retry=7`,
  );
  expect(retry(`Failed: ${origin}/erp/assets/AiPanel-x.js`, "/erp/")).toBe(
    `${origin}/erp/assets/AiPanel-x.js?retry=7`,
  );
});

it("rejects other origins, paths outside assets, non-JS files and messages without a URL", () => {
  for (const message of [
    "Importing a module script failed.",
    "Failed: https://evil.example/assets/AiPanel-x.js",
    "Failed: http://erp.example/assets/AiPanel-x.js",
    `Failed: ${origin}/src/AiPanel.js`,
    `Failed: ${origin}/assets/../api/AiPanel.js`,
    `Failed: ${origin}/assets/AiPanel-x.json`,
    "Failed: http://[malformed/assets/AiPanel-x.js",
    `Failed: ${origin}/other/assets/AiPanel-x.js`,
  ])
    expect(retry(message), message).toBeUndefined();
  expect(retry(`Failed: ${origin}/assets/AiPanel-x.js`, "/erp/")).toBeUndefined();
});

it("asks to save and reload, without [Retry], when the failure names no chunk to fetch again", async () => {
  // Files share a module graph (isolate: false): an earlier file may already have loaded the real
  // panel into the slot's module state, so the slot is imported fresh under the failing mock, and
  // the mock is removed again so later files get the real panel.
  vi.resetModules();
  vi.doMock("../src/AiPanel.tsx", () => {
    throw new Error("Importing a module script failed.");
  });
  onTestFinished(() => {
    vi.doUnmock("../src/AiPanel.tsx");
    vi.resetModules();
  });
  const { AiPanelSlot: FreshSlot } = await import("../src/journals/ai-panel-slot.tsx");
  const props = { language: "zh" } as ComponentProps<typeof AiPanelSlot>;
  render(<FreshSlot {...props} />);
  expect((await screen.findByRole("alert")).textContent).toContain(
    "AI 面板加载失败，请保存后刷新页面",
  );
  expect(screen.queryByRole("button")).toBeNull();
});
