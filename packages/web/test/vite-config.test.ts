import { describe, expect, it } from "vitest";
import config from "../vite.config.ts";

// NAV-01s: only the client production build swaps react-router for its production build.
type Mode = { command: "build" | "serve"; isSsrBuild?: boolean };

function resolvesReactRouter({ command, isSsrBuild = false }: Mode): boolean {
  if (typeof config !== "function") throw new Error("vite.config.ts must export a function");
  const resolved = config({ command, mode: "production", isSsrBuild, isPreview: false });
  if (resolved instanceof Promise) throw new Error("vite.config.ts must be synchronous");
  const alias = resolved.resolve?.alias;
  return Array.isArray(alias) && alias.some(({ find }) => String(find) === "/^react-router$/");
}

describe("web vite config", () => {
  it("aliases react-router only for the client production build", () => {
    expect(resolvesReactRouter({ command: "build" })).toBe(true);
    expect(resolvesReactRouter({ command: "serve" })).toBe(false);
    expect(resolvesReactRouter({ command: "build", isSsrBuild: true })).toBe(false);
  });

  it("Vitest itself resolves react-router to its normal development entry", () => {
    expect(import.meta.resolve("react-router")).toContain("/dist/development/");
  });
});
