// FG26-B web tests: the statement detail page with its matching routes stubbed, and the match,
// candidate and reconciliation replies the matching tests share.
import { screen } from "@testing-library/react";
import type { DetailLine } from "../../src/bank-statement/bank-api.ts";
import { json } from "./ai-origin.ts";
import { base, detailLine, openPage, pathOf, statementId } from "./bank-statements.tsx";

export const statementPath = `${base}/bank-statements/${statementId}`;
export const entryId = "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d";
export const match: NonNullable<DetailLine["match"]> = {
  id: "1c2d3e4f-5a6b-4c7d-8e9f-0a1b2c3d4e5f",
  rule: "manual",
  entryId,
  journalLineNo: 1,
  dayGap: 2,
};
export const matched = (lineNo: number): DetailLine => ({
  ...detailLine(lineNo),
  status: "matched",
  match,
});
export const journalLine = (sourceRef: string, journalLineNo = 1) => ({
  entryId,
  journalLineNo,
  date: "2026-03-07",
  amount: "100.00",
  sourceRef,
  memo: "",
});
/** A posting's draft entry as the service previews it (FG26-C §6). */
export const draft = (sourceRef: string, dayGap = 0) => ({
  date: "2026-03-05",
  dayGap,
  sourceRef,
  lines: [
    { account: "6603", name: "Bank charges", debit: "100.00", credit: "0.00" },
    { account: "1002", name: "Main bank", debit: "0.00", credit: "100.00" },
  ],
  fingerprint: "b".repeat(64),
});
/** An outstanding item of the reconciliation; `settled` when reversed or a reversal (§6). */
export const outstandingLine = (sourceRef: string, settled = false) => ({
  ...journalLine(sourceRef),
  settled,
});
export const candidate = (dayGap: number, journalLineNo: number) => ({
  ...journalLine(`INV-${dayGap}`, journalLineNo),
  dayGap,
});
export const figures = (difference: string, over: Record<string, unknown> = {}) => ({
  bEnd: "1100.00",
  tOut: "0.00",
  tAhead: "0.00",
  difference,
  outstanding: [],
  nextCursor: null,
  unmatchedLines: [],
  ...over,
});

/** Each route's replies in order; a promise stays unanswered until the test settles it. */
export type Replies = Partial<
  Record<"detail" | "candidates" | "reconciliation" | "command", (Response | Promise<Response>)[]>
>;
export const twoCandidates = () =>
  json({ items: [candidate(2, 1), candidate(5, 2)], nextCursor: null });
export const adjustmentId = "5e6f7a8b-9c0d-4e1f-8a2b-3c4d5e6f7a8b";
export const commandPaths = [
  `${statementPath}/auto-match`,
  `${base}/bank-matches`,
  `${base}/bank-matches/${match.id}/unmatch`,
  `${base}/bank-adjustments/preview`,
  `${base}/bank-adjustments`,
  `${base}/bank-adjustments/${adjustmentId}/reverse`,
  `${statementPath}/complete`,
  `${statementPath}/reopen`,
];

/**
 * The detail page; each route answers from its own queue, the last reply repeating. Line 1's
 * candidates default to one 2 days away and one 5 days away (beyond the auto-match window).
 * `teaching` turns the teaching preference on (FG26-C §11).
 */
export function openDetail(replies: Replies, teaching = false) {
  const next = (queue: Replies[keyof Replies]) => {
    if (queue && queue.length > 1) return queue.shift();
    const last = queue?.[0];
    return last instanceof Response ? last.clone() : last;
  };
  const opened = openPage(
    `/${statementId}`,
    (url, init) => {
      const path = pathOf(url);
      if (init?.method === "POST" && commandPaths.includes(path)) return next(replies.command);
      if (path === `${statementPath}/lines/1/candidates`)
        return next(replies.candidates) ?? twoCandidates();
      if (path === `${statementPath}/reconciliation`) return next(replies.reconciliation);
      if (path === statementPath) return next(replies.detail);
      return undefined;
    },
    "en",
    teaching,
  );
  const sent = (path: string) =>
    opened.fetchMock.mock.calls
      .filter(([url, call]) => pathOf(String(url)) === path && call?.method === "POST")
      .map(([, call]) => JSON.parse(String(call?.body)));
  return { ...opened, sent };
}
export const button = (name: string) => screen.getByRole("button", { name }) as HTMLButtonElement;
