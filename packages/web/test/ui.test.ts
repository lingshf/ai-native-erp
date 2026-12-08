import { describe, expect, it } from "vitest";
import {
  en,
  zh,
  label,
  loadPreferences,
  persistPreferences,
  defaultPreferences,
} from "../src/ui/index.ts";
import { dimensionEn, dimensionZh } from "../src/ui/dimension-labels.ts";
import { tradeReportEn, tradeReportZh } from "../src/ui/trade-report-labels.ts";
import { dimensionTextResources } from "../src/dimensions/dimension-text.ts";
import { tradeReportTextResources } from "../src/trade-reports/trade-report-text.ts";

type Resources = { zh: Readonly<Record<string, string>>; en: Readonly<Record<string, string>> };
const textResources: [string, Resources][] = [
  ["entry labels", { zh, en }],
  ["trade report route text", tradeReportTextResources],
  ["dimension route text", dimensionTextResources],
];

function placeholders(value: string) {
  return [...value.matchAll(/\{([^{}]+)\}/g)].map((match) => match[1]).sort();
}

describe("independent UI resources", () => {
  it.each(textResources)(
    "%s: has exactly matching nonempty language keys and interpolation placeholders",
    (_name, { zh, en }) => {
      expect(Object.keys(en).sort()).toEqual(Object.keys(zh).sort());
      for (const key of Object.keys(en)) {
        expect(en[key]?.trim().length).toBeGreaterThan(0);
        expect(zh[key]?.trim().length).toBeGreaterThan(0);
        expect(placeholders(en[key] ?? "")).toEqual(placeholders(zh[key] ?? ""));
      }
    },
  );

  it("keeps only the sidebar and cross-route trade report and dimension keys in the entry (REFAC-47)", () => {
    const trade = ["trpt.kind", "trpt.saved", "trpt.title"];
    const dimension = ["dim.save", "dim.title"];
    expect(Object.keys(tradeReportZh).sort()).toEqual(trade);
    expect(Object.keys(tradeReportEn).sort()).toEqual(trade);
    expect(Object.keys(dimensionZh).sort()).toEqual(dimension);
    expect(Object.keys(dimensionEn).sort()).toEqual(dimension);
    const routeKeys = [tradeReportTextResources, dimensionTextResources].flatMap(({ zh }) =>
      Object.keys(zh),
    );
    expect(routeKeys.filter((key) => Object.hasOwn(zh, key))).toEqual([]);
  });

  it("interpolates translated labels without evaluating replacement syntax", () => {
    expect(label("en", "shell.httpError", { status: 503 })).toContain("HTTP 503");
    expect(label("zh", "shell.httpError", { status: 500 })).toContain("HTTP 500");
    expect(label("en", "shell.httpError", { status: "$&" })).toContain("HTTP $&");
  });

  it("does not mutate or silently persist default recovery on reads", () => {
    let writes = 0;
    const storage = {
      getItem: () => "{broken",
      setItem: () => {
        writes++;
      },
    };
    expect(loadPreferences(() => storage)).toEqual({
      preferences: defaultPreferences,
      issues: ["storageCorrupt"],
    });
    expect(writes).toBe(0);
    expect(Object.isFrozen(defaultPreferences)).toBe(true);
    expect(
      persistPreferences(() => storage, { language: "en", theme: "green", teaching: true }),
    ).toBeUndefined();
    expect(writes).toBe(1);
  });
});
