import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { demoFitted } from "../src/demo-ai-list.ts";
import type { DemoLanguage } from "../src/demo-ai-scripts.ts";
import type { AnswerCase } from "./support/demo-answer-cases-calculators.ts";

// D999: demoFitted keeps the whole list when it fits, else the longest prefix that fits with a
// note counting every item it leaves out.
const languages = [
  { language: "zh", separator: "；", note: /^另有 (\d+) 项见页面表格$/ },
  { language: "en", separator: "; ", note: /^(\d+) more in the table on the page$/ },
] as const satisfies readonly { language: DemoLanguage; separator: string; note: RegExp }[];

const items = Array.from(
  { length: 12 },
  (_, index) => `Item ${index + 1} 金额 ${1_000 * (index + 1)}.00`,
);

describe.each(languages)("demoFitted ($language)", ({ language, separator, note }) => {
  const full = items.join(separator);

  /** The answer keeps a prefix, counts the rest, fits `room`, and one more item would not fit. */
  function expectCounted(answer: string, room: number) {
    const parts = answer.split(separator);
    const omitted = Number(note.exec(parts.at(-1) ?? "")?.[1]);
    const kept = parts.slice(0, -1);
    expect(omitted).toBeGreaterThan(0);
    expect(answer.length).toBeLessThanOrEqual(room);
    expect(kept).toEqual(items.slice(0, kept.length));
    expect(kept.length + omitted).toBe(items.length);
    const nextNote = omitted > 1 ? [parts.at(-1)?.replace(`${omitted}`, `${omitted - 1}`)] : [];
    expect([...kept, items[kept.length], ...nextNote].join(separator).length).toBeGreaterThan(room);
  }

  it("keeps every item without a note when they all fit (N = 0)", () => {
    expect(demoFitted(items, full.length + 100, separator, language)).toBe(full);
  });

  it("keeps every item when the room equals the full list exactly", () => {
    expect(demoFitted(items, full.length, separator, language)).toBe(full);
  });

  it("cuts to the longest prefix and counts the rest one character short of the full list", () => {
    expectCounted(demoFitted(items, full.length - 1, separator, language), full.length - 1);
  });

  it.each([40, 80, 120, 200])("counts the omitted items within a room of %i (N > 0)", (room) => {
    expectCounted(demoFitted(items, room, separator, language), room);
  });
});

function segment(names: readonly string[]): AnswerCase["context"] {
  const income = { revenue: "1.00", expense: "1.00", profit: "1.00" };
  return {
    scope: "segment",
    language: "en",
    teaching: false,
    month: "2026-01",
    dimension: { code: "DEPT", name: "Department" },
    columns: names.map((name, at) => ({ code: `D${at}`, name, active: true, ...income })),
    unassigned: income,
  };
}

describe("segment answer columns (D999)", () => {
  it("lists every column whose list exactly fills the room (review 6227033543)", () => {
    const names = ["a".repeat(72), "b".repeat(80), "c".repeat(8)];
    const text = demoInterpretAnswer(segment(names));
    for (const name of names) expect(text).toContain(`${name} profit 1.00`);
    expect(text).not.toContain("more in the table");
  });

  it("totals the omitted columns too", () => {
    const names = Array.from({ length: 60 }, (_, at) => `Department ${at + 1}`);
    const text = demoInterpretAnswer(segment(names));
    expect(text).toMatch(/\d+ more in the table on the page/u);
    expect(text).toContain("total profit 61.00");
  });
});
