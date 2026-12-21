// FAMA-79 (D1315) AC 1, 2 and 3: FA-39's hand-calculated sample and contrasts a–h, d′, e′, g′ and
// w1–w3 to the 0.01 in every key and its order, the entry included (each title names the mistake
// its case catches); the identities on every case (GW − BG = C − SF, SF + NCI = V; under common
// control SB + KR + RE = C or SB = C + KA; debits equal credits); a fixed witness for each of the
// four claim cells and the tie going to notExceeds; the widest figures; the strict six-key wire
// schema; and the Claim 渲染清单 row by row in Chinese and English, amounts grouped.
import {
  type BusinessCombinationFigures,
  type BusinessCombinationInput,
  businessCombinationFieldText,
  businessCombinationInputSchema,
} from "@erp/core/application";
import { businessCombinationClaims } from "@erp/core/contracts/business-combination-claims";
import {
  type BusinessCombinationContrast,
  fa39Contrasts as contrasts,
  fa39BusinessCombination as fa39,
  fa39FieldErrors,
  fa39Inputs,
  withFa39,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import {
  cellOf,
  cents,
  claimText,
  everyCell,
  figuresOf,
  grouped,
} from "../support/business-combination.ts";

type Name = "sample" | keyof typeof contrasts;
const guards: Record<Name, string> = {
  sample: "sample: SF = 80% of V, not of B; the cost above it is goodwill",
  common: "a: under common control SB = 80% of B; KR stops at K, RE takes the rest",
  bargain: "b: a cost below SF is a bargain gain, no goodwill",
  premiumAdded: "c: a price below SB adds to share premium, nothing reduced",
  equalFairShare: "d: C = SF does not exceed: no goodwill, no gain",
  equalBookShare: "d′: C = SB does not exceed: a two-line entry",
  enoughPremium: "e: K covers D: no retained earnings line",
  exactPremium: "e′: K exactly equals D: still no retained earnings line",
  whole: "f: p = 100% leaves no non-controlling interest",
  rounding: "g: SF rounded half a cent away from zero",
  roundingCommon: "g′: SB rounded the same way under common control",
  noNetAssets: "h: V = 0: the whole cost is goodwill",
  w1: "w1: the widest figures not under common control",
  w2: "w2: the widest figures under common control, an investment of zero",
  w3: "w3: one cent for the whole of nothing",
};
const cases = [["sample", fa39], ...Object.entries(contrasts)].map(
  ([name, example]) => [guards[name as Name], example] as const,
) as [string, BusinessCombinationContrast][];
const accepts = (input: unknown) => businessCombinationInputSchema.safeParse(input).success;
const amountOf = (input: BusinessCombinationInput, field: "consideration" | "fairNetAssets") =>
  cents(businessCombinationFieldText(field, input[field]));
/** Σ debits and Σ credits of the entry, in cents. */
function sides({ entries }: BusinessCombinationFigures) {
  const total = (side: string) =>
    entries
      .filter((line) => line.side === side)
      .reduce((sum, line) => sum + cents(line.amount), 0n);
  return [total("debit"), total("credit")];
}

describe("FA-39 business combination", () => {
  it.each(cases)("%s: every hand-calculated figure and entry line, keys in order", (_, example) => {
    expect(JSON.stringify(figuresOf(example.inputs))).toBe(JSON.stringify(example.expected));
  });

  it.each(cases)("%s: the identities hold to the cent and the entry balances", (_, example) => {
    const got = figuresOf(example.inputs);
    const price = amountOf(example.inputs, "consideration");
    const [debits, credits] = sides(got);
    expect(debits).toBe(credits);
    expect(got.entries[0]).toEqual({
      side: "debit",
      account: "investment",
      amount:
        got.bookShare ??
        businessCombinationFieldText("consideration", example.inputs.consideration),
    });
    const shownZero = ({ account, amount }: BusinessCombinationFigures["entries"][number]) =>
      amount === "0.00" && account !== "investment" && account !== "cash";
    expect(got.entries.filter(shownZero)).toEqual([]);
    if (got.controlType === "nonCommon") {
      expect(cents(got.goodwill) - cents(got.bargainGain)).toBe(price - cents(got.fairShare));
      const fair = amountOf(example.inputs, "fairNetAssets");
      expect(cents(got.fairShare) + cents(got.nonControllingInterest)).toBe(fair);
      return;
    }
    const [share, reduced, retained, added] = [
      got.bookShare,
      got.premiumReduced,
      got.retainedReduced,
      got.premiumAdded,
    ].map(cents) as [bigint, bigint, bigint, bigint];
    expect(share + reduced + retained - added).toBe(price);
    expect(reduced === 0n || added === 0n).toBe(true);
  });

  it("fixed witnesses cover all four claim cells", () => {
    const witnesses = [fa39, contrasts.bargain, contrasts.common, contrasts.premiumAdded];
    expect(witnesses.map(({ inputs }) => cellOf(inputs))).toEqual(everyCell);
  });

  it("the claim boundary: a price equal to the share does not exceed it, one cent more does", () => {
    expect(businessCombinationClaims("nonCommon", 800n, 800n).consideration).toBe("notExceeds");
    expect(businessCombinationClaims("common", 801n, 800n).consideration).toBe("exceeds");
    expect(cellOf(contrasts.equalFairShare.inputs)).toBe("nonCommon notExceeds");
    expect(cellOf(contrasts.equalBookShare.inputs)).toBe("common notExceeds");
    expect(cellOf(withFa39({ consideration: "8000000.01" }))).toBe("nonCommon exceeds");
  });

  it("the widest figures: 14 characters grouped (w1, w2)", () => {
    expect(grouped(contrasts.w1.expected.fairShare ?? "")).toBe("500,099,999.99");
    expect(grouped(contrasts.w2.expected.retainedReduced ?? "")).toBe("999,999,999.99");
    expect(figuresOf(contrasts.w2.inputs).entries).toHaveLength(3);
  });
});

describe("FA-39 wire schema (D1315)", () => {
  it("accepts what the page accepts: leading zeros, whole numbers, 20 characters, blanks", () => {
    expect(accepts(fa39.inputs)).toBe(true);
    expect(accepts(withFa39({ sharePercent: "080", consideration: "9000000" }))).toBe(true);
    expect(accepts(withFa39({ sharePremium: "  00000000000500000.00  " }))).toBe(true);
    expect(accepts(withFa39({ controlType: "common", sharePremium: "0" }))).toBe(true);
  });

  it("rejects a missing key, extra keys, a result, a number, an unknown type and every field issue", () => {
    const { controlType: _, ...missing } = fa39Inputs;
    expect(accepts(missing)).toBe(false);
    expect(accepts({ ...fa39Inputs, result: fa39.expected })).toBe(false);
    expect(accepts({ ...fa39Inputs, note: "" })).toBe(false);
    expect(accepts({ ...fa39Inputs, sharePercent: 80 })).toBe(false);
    expect(accepts(withFa39({ controlType: "Common" }))).toBe(false);
    for (const { inputs, issues } of fa39FieldErrors)
      expect(accepts(inputs), issues.join(", ")).toBe(false);
  });

  it("names each field issue at its field", () => {
    const parsed = businessCombinationInputSchema.safeParse(
      withFa39({ consideration: "", sharePercent: "80%", fairNetAssets: "1000000000" }),
    );
    expect(parsed.error?.issues.map(({ path, message }) => `${path.join(".")} ${message}`)).toEqual(
      ["consideration required", "sharePercent invalid", "fairNetAssets out_of_range"],
    );
  });
});

describe("FA-39 Claim 渲染清单 (D1253 ②)", () => {
  const both = (input: BusinessCombinationInput) => [
    claimText("zh", input),
    claimText("en", input),
  ];

  it("not under common control, exceeds (sample)", () => {
    expect(both(fa39.inputs)).toEqual([
      [
        "非同一控制：长期股权投资按合并成本 9,000,000.00 入账，可辨认净资产公允价值份额 8,000,000.00，少数股东权益 2,000,000.00。",
        "合并成本 9,000,000.00 超过所取得份额 8,000,000.00，差额 1,000,000.00 在合并财务报表中确认为商誉。",
      ],
      [
        "Not under common control: the investment is carried at the 9,000,000.00 cost; the share of net assets at fair value is 8,000,000.00 and the non-controlling interest 2,000,000.00.",
        "The 9,000,000.00 cost exceeds the 8,000,000.00 share, so the 1,000,000.00 difference is goodwill in the consolidated statements.",
      ],
    ]);
  });

  it("not under common control, not exceeding (b)", () => {
    expect(both(contrasts.bargain.inputs).map(([, sentence]) => sentence)).toEqual([
      "合并成本 7,000,000.00 不超过所取得份额 8,000,000.00，差额 1,000,000.00 计入当期营业外收入。",
      "The 7,000,000.00 cost does not exceed the 8,000,000.00 share, so the 1,000,000.00 difference is non-operating income of the period.",
    ]);
  });

  it("under common control, exceeds (a)", () => {
    expect(both(contrasts.common.inputs)).toEqual([
      [
        "同一控制：长期股权投资按被合并方账面净资产的 80.00% 入账，初始投资成本 6,400,000.00，不确认商誉。",
        "支付的对价 9,000,000.00 超过初始投资成本 6,400,000.00，差额 2,600,000.00 先冲减资本公积（股本溢价）500,000.00，不足部分冲减留存收益 2,100,000.00。",
      ],
      [
        "Under common control: the investment is carried at 80.00% of book net assets, 6,400,000.00, with no goodwill.",
        "The 9,000,000.00 paid exceeds the 6,400,000.00 initial cost, so the 2,600,000.00 difference reduces share premium by 500,000.00, then retained earnings by 2,100,000.00.",
      ],
    ]);
  });

  it("under common control, not exceeding (c)", () => {
    expect(both(contrasts.premiumAdded.inputs).map(([, sentence]) => sentence)).toEqual([
      "支付的对价 6,000,000.00 不超过初始投资成本 6,400,000.00，差额 400,000.00 计入资本公积（股本溢价）。",
      "The 6,000,000.00 paid does not exceed the 6,400,000.00 initial cost, so the 400,000.00 difference is added to share premium.",
    ]);
  });

  it("the inputs are quoted normalised: C = 9000000, p = 080.0", () => {
    const input = withFa39({ sharePercent: "080.0", consideration: "9000000" });
    expect(claimText("zh", input)).toEqual(claimText("zh", fa39.inputs));
  });
});
