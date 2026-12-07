import type { DemoLanguage } from "./demo-ai-scripts.ts";

// AI-LEN-01 (D990): a demo answer quotes a list's items only while they fit the room its template
// leaves under the interpret answer limit (1,200 characters), and names how many it left out —
// those stay in the page's table — so a long list never makes the answer unusable.
const more: Record<DemoLanguage, (count: number) => string> = {
  zh: (count) => `另有 ${count} 项见页面表格`,
  en: (count) => `${count} more in the table on the page`,
};

/**
 * `items` joined by `separator` when that fits in `room` characters; otherwise the longest prefix
 * that fits together with the "N more" note naming every item left out.
 */
export function demoFitted(
  items: readonly string[],
  room: number,
  separator: string,
  language: DemoLanguage,
): string {
  const full = items.join(separator);
  if (full.length <= room) return full;
  for (let kept = items.length - 1; kept > 0; kept--) {
    const answer = [...items.slice(0, kept), more[language](items.length - kept)].join(separator);
    if (answer.length <= room) return answer;
  }
  return more[language](items.length);
}
