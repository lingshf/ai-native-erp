// FA-3 (FAMA §4, D843): the direct-method cash flow statement of FA-1's January. It has no data
// of its own: its expected classes are FA-1's `expected.cashFlow` (FAMA-09, D880).
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

export const fa3CashFlow: {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
} = {
  id: "FA-3",
  title: "晨光设计工作室一月：现金流量表（直接法） / Cash flow statement (direct method)",
  source: "自编，仿教材例题风格",
  references: [
    { book: "openstax-fa", chapters: ["16 Statement of Cash Flows"] },
    { book: "chuji-shiwu", chapters: ["第八章 财务报告"] },
    { book: "cpa-kuaiji", chapters: ["财务报告"] },
  ],
};
