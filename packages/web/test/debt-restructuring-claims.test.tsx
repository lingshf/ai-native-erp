// FAMA-59 (D1225 AC 6, S63 rules 27, 31): every contrast typed into the page shows exactly the
// claim wording of its own `result.claims` — the shared text, never another value's, never a
// "不说" phrase — beside its own figures, and the fixed note. A loss claim is emphasised and says
// 借记 in words, not by colour alone. The entry previews leave out lines of amount 0 (c, d, h, i).
import {
  debtRestructuringClaimFigures,
  debtRestructuringClaimText,
  debtRestructuringPrinciple,
} from "@erp/core/contracts/debt-restructuring";
import {
  type DebtRestructuringContrast,
  fa30Contrasts,
  fa30DebtRestructuring,
} from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { debtRestructuringEn as en } from "../src/debt-restructuring/debt-restructuring-labels-en.ts";
import { debtRestructuringZh as zh } from "../src/debt-restructuring/debt-restructuring-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import type { Language } from "../src/ui/labels.ts";
import {
  claimNotes,
  emphasised,
  entries,
  figures,
  fill,
  open,
  shown,
  type Text,
} from "./debt-restructuring-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const cases: [string, DebtRestructuringContrast][] = [
  ["sample", fa30DebtRestructuring],
  ...Object.entries(fa30Contrasts),
];

/** The two claim notes a contrast's expected result chooses, as the page words them. */
function notesOf({ expected }: DebtRestructuringContrast, language: Language) {
  const format = (value: string) => decimalText(value, language);
  // The contrast's expected figures have the core result's shape for the claim sentences.
  const result = expected as unknown as Parameters<typeof debtRestructuringClaimFigures>[0];
  const figures = debtRestructuringClaimFigures(result, format);
  const { creditor, debtor } = debtRestructuringClaimText(
    language,
    expected.method,
    expected.claims,
    figures,
  );
  return [creditor, debtor];
}

/** The task's "不说" column and the claims never allowed, in Chinese. */
const NEVER =
  /营业外|信用减值损失|冲回坏账准备|分为资产转让收益|计入资本公积|计入其他收益|按受让资产的公允价值计量|损失等于|所得税|增值税的结论/u;

/** The words only one claim value says, whatever the figures. */
const ownWords = {
  creditor: { loss: "借记投资收益", none: "不确认投资收益", gain: "贷记投资收益" },
  debtor: { loss: "借记", none: "差额为零，不确认损益", gain: "贷记" },
} as const;

describe("FAMA-59 claim notes per contrast (rule 31)", () => {
  it.each(cases)("%s: only its own claims' wording, its own figures", async (_name, contrast) => {
    await open();
    fill(contrast.inputs);
    const own = notesOf(contrast, "zh");
    expect(claimNotes()).toEqual(own);
    const others = cases.flatMap(([, other]) => notesOf(other, "zh"));
    for (const note of others.filter((note) => !own.includes(note)))
      expect(shown()).not.toContain(note);
    expect(shown()).not.toMatch(NEVER);
    const { creditor, debtor } = contrast.expected.claims;
    expect(own[0]).toContain(ownWords.creditor[creditor]);
    expect(own[1]).toContain(ownWords.debtor[debtor]);
    expect(shown()).toContain(debtRestructuringPrinciple("zh"));
    const losses = own.filter((_note, at) => [creditor, debtor][at] === "loss");
    expect(emphasised()).toEqual(losses);
    expect(figures("creditor").at(-1)?.[1]).toBe(
      decimalText(contrast.expected.creditor.gain, "zh"),
    );
  });

  it("the sample names 其他收益—债务重组收益, never 营业外收入", async () => {
    await open("?sample=FA-30");
    expect(claimNotes()[1]).toContain("贷记其他收益—债务重组收益");
    expect(shown()).not.toContain("营业外收入");
  });

  it.each([
    ["a", fa30Contrasts.equity, 1, "计入资本公积"],
    ["b", fa30Contrasts.creditorGain, 0, "冲回坏账准备"],
  ] as const)(
    "%s: the claim credits 投资收益 and never says %s",
    async (_n, contrast, at, never) => {
      await open();
      fill(contrast.inputs);
      expect(claimNotes()[at]).toContain("贷记投资收益");
      expect(shown()).not.toContain(never);
    },
  );

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("speaks the sample's claims and the fixed note in %s", async (language, t) => {
    await open("?sample=FA-30", [], t as Text);
    expect(claimNotes()).toEqual(notesOf(fa30DebtRestructuring, language));
    expect(shown()).toContain(debtRestructuringPrinciple(language));
    expect(shown()).toContain(t["dr.previewOnly"]);
  });
});

const line = ([account, side, amount]: readonly [string, "debit" | "credit", string]) => [
  zh[side === "debit" ? "dr.debit" : "dr.credit"],
  zh[`dr.account.${account}` as keyof typeof zh],
  decimalText(amount, "zh"),
];
const accounts = (side: "creditor" | "debtor") => entries(side).map(([, account]) => account);

describe("FAMA-59 entry previews", () => {
  it("the sample: both sides' entries, line by line", async () => {
    await open("?sample=FA-30");
    expect(entries("creditor")).toEqual(fa30DebtRestructuring.entries.creditor.map(line));
    expect(entries("debtor")).toEqual(fa30DebtRestructuring.entries.debtor.map(line));
  });

  it("a: the creditor debits 长期股权投资; the debtor credits 股本 and 资本公积—股本溢价", async () => {
    await open();
    fill(fa30Contrasts.equity.inputs);
    expect(accounts("creditor")[0]).toBe(zh["dr.account.longTermEquityInvestment"]);
    expect(accounts("debtor")).toEqual([
      zh["dr.account.accountsPayable"],
      zh["dr.account.shareCapital"],
      zh["dr.account.sharePremium"],
      zh["dr.account.investmentIncome"],
    ]);
  });

  it.each([
    ["c", fa30Contrasts.creditorNone, "creditor", "dr.account.investmentIncome"],
    ["d", fa30Contrasts.debtorNone, "debtor", "dr.account.otherIncome"],
    ["h", fa30Contrasts.noFees, "creditor", "dr.account.bankDeposits"],
    ["i", fa30Contrasts.noAllowance, "creditor", "dr.account.badDebtAllowance"],
  ] as const)("%s: the line of amount 0 is left out", async (_n, contrast, side, account) => {
    await open();
    fill(contrast.inputs);
    expect(accounts(side)).not.toContain(zh[account]);
    for (const [, , amount] of [...entries("creditor"), ...entries("debtor")])
      expect(amount).not.toBe("0.00");
  });
});
