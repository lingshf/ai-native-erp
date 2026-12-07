import type { DemoLanguage } from "./demo-ai-scripts.ts";

// AI-LEN-01 (D990): a demo answer quotes a list's items only while they fit the room its template
// leaves under the interpret answer limit (1,200 characters), and names how many it left out —
// those stay in the page's table — so a long list never makes the answer unusable.
const more: Record<DemoLanguage, (count: number) => string> = {
  zh: (count) => `另有 ${count} 项见页面表格`,
  en: (count) => `${count} more in the table on the page`,
};

/** `items` joined by `separator`, cut to at most `room` characters including the "N more" note. */
export function demoFitted(
  items: readonly string[],
  room: number,
  separator: string,
  language: DemoLanguage,
): string {
  const kept: string[] = [];
  let used = 0;
  for (const item of items) {
    const length = used + (kept.length ? separator.length : 0) + item.length;
    const left = items.length - kept.length - 1;
    const note = left ? separator.length + more[language](left).length : 0;
    if (length + note > room) break;
    kept.push(item);
    used = length;
  }
  const omitted = items.length - kept.length;
  return [...kept, ...(omitted ? [more[language](omitted)] : [])].join(separator);
}
