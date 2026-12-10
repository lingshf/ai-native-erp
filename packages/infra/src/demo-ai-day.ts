import type { DemoLanguage } from "./demo-ai-scripts.ts";

const monthNames = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");

/** A `YYYY-MM-DD` day in words: Chrome may break "2026-01-10" after a hyphen on a 390 px screen. */
export function dayInWords(date: string, language: DemoLanguage): string {
  const [year, month, dayOfMonth] = date.split("-").map(Number);
  return language === "zh"
    ? `${year}年${month}月${dayOfMonth}日`
    : `${monthNames[month - 1]} ${dayOfMonth}, ${year}`;
}
