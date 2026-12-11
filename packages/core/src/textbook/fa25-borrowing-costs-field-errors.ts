// FA-25 (FAMA-50, D1149): the task book's inputs that only raise field errors, 9′ and 13–13‴.
import type { BorrowingCostsSampleInputs } from "./borrowing-costs-types.ts";
import { fa25Inputs } from "./fa25-borrowing-costs.ts";

const withExpenditure = (index: number, month: string) =>
  fa25Inputs.expenditures.map((row, at) => (at === index ? { ...row, month } : row));

/** 9′ and 13–13‴; the codes are the contract's. */
export const fa25FieldErrors = {
  // 9′. 0.51% × 12 = 6.12% > 6%.
  idleRate: { ...fa25Inputs, specific: { ...fa25Inputs.specific, idleYield: "0.51" } },
  // 13. The end before the start: only `order`.
  order: { ...fa25Inputs, start: "4", end: "3" },
  // 13′. An interruption with only its first month.
  interruptionEnd: { ...fa25Inputs, interruption: { from: "6", to: "", abnormal: true } },
  // 13″. Ending in August: the interruption's September and the third row's are outside.
  outside: { ...fa25Inputs, end: "8", interruption: { from: "6", to: "9", abnormal: true } },
  // 13‴. Month 13 and a yield over 100%.
  outOfRange: {
    ...fa25Inputs,
    specific: { ...fa25Inputs.specific, idleYield: "100.01" },
    expenditures: withExpenditure(2, "13"),
  },
} as const satisfies Record<string, BorrowingCostsSampleInputs>;
