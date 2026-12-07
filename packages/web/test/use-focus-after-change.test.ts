import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { copyPerImporter } from "../vite-copy-per-importer.ts";

// CHUNK-01 (D974): the focus hook has one source; the build copies it into each page's chunk.
const src = resolve(import.meta.dirname, "../src");
const hook = "src/ui/use-focus-after-change.ts";
const pages = [
  "bank/bank-reconciliation-inputs.tsx",
  "inventory/inventory-costing-inputs.tsx",
  "inventory/inventory-write-down-inputs.tsx",
  "receivables/bad-debt-allowance-inputs.tsx",
];
const sources = readdirSync(src, { recursive: true, encoding: "utf8" })
  .filter((file) => /\.tsx?$/.test(file))
  .map((file) => ({
    file: file.replaceAll("\\", "/"),
    text: readFileSync(resolve(src, file), "utf8"),
  }));

describe("useFocusAfterChange has one source (CHUNK-01)", () => {
  it("is defined only in the shared hook, never again inline in a page", () => {
    const defining = sources.filter(({ text }) =>
      /\b(function|const|let)\s+useFocusAfterChange\b|type PendingFocus\b/.test(text),
    );
    expect(defining.map(({ file }) => file)).toEqual(["ui/use-focus-after-change.ts"]);
  });

  it("is imported by every page that adds rows", () => {
    for (const page of pages) {
      const text = sources.find(({ file }) => file === page)?.text ?? "";
      expect(text, page).toContain(
        'import { useFocusAfterChange } from "../ui/use-focus-after-change.ts";',
      );
    }
  });
});

describe("copyPerImporter", () => {
  const plugin = copyPerImporter([hook]);
  const resolveId = plugin.resolveId as (
    source: string,
    importer: string | undefined,
    options: object,
  ) => Promise<string | null>;
  const context = {
    resolve: async (source: string) => ({ id: resolve(src, "ui", source.split("/").pop() ?? "") }),
  };
  const copyFor = (importer: string | undefined, source = "../ui/use-focus-after-change.ts") =>
    resolveId.call(context, source, importer, {});

  it("runs in the build only, before other resolvers", () => {
    expect(plugin.apply).toBe("build");
    expect(plugin.enforce).toBe("pre");
  });

  it("gives each importer its own copy, the same one every time", async () => {
    const bank = await copyFor(resolve(src, pages[0]));
    const fa7 = await copyFor(resolve(src, pages[2]));
    expect(bank).toMatch(/use-focus-after-change\.ts\?copy=[0-9a-f]{8}$/);
    expect(fa7).toMatch(/use-focus-after-change\.ts\?copy=[0-9a-f]{8}$/);
    expect(bank).not.toBe(fa7);
    expect(await copyFor(resolve(src, pages[0]))).toBe(bank);
  });

  it("leaves other modules and entry points alone", async () => {
    expect(await copyFor(resolve(src, pages[0]), "./use-bank-reconciliation.ts")).toBeNull();
    expect(await copyFor(undefined)).toBeNull();
  });
});
