// FAMA-75 (D1309) AC 1, 2 and 3: FA-38's hand-calculated sample and contrasts a–f, e′, n4′ and
// w1–w3 to the 0.01 in every key and its order (each title names the mistake its case catches),
// the sample's five schedule rows, the schedule's identities (Σ interest = UF, the last row closes
// at U, no schedule for an operating lease), a fixed witness for each of the four claim cells and
// the two claim boundaries, the widest rows, the strict five-key wire schema and the Claim 渲染清单
// row by row in Chinese and English, amounts grouped as the page shows them.
import { lessorLeaseFieldText, lessorLeaseInputSchema } from "@erp/core/application";
import { lessorLeaseClaims } from "@erp/core/contracts/lessor-lease-claims";
import {
  fa38Contrasts as contrasts,
  fa38FieldErrors,
  fa38Inputs,
  fa38LessorLease as fa38,
  fa38Rows,
  fa38RuleBreaks,
  type LessorLeaseContrast,
  withFa38,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import {
  cellOf,
  cents,
  claimText,
  everyCell,
  figuresOf,
  grouped,
  headlineOf,
} from "../support/lessor-lease.ts";

type Name = "sample" | keyof typeof contrasts;
const guards: Record<Name, string> = {
  sample: "sample: N = FV includes the residual's present value; G = 5 × P + U",
  longLife: "a: L = 7 fails the term test, the present-value test alone makes a finance lease",
  largeResidual: "b: U = 200,000 fails the present-value test, the term test alone suffices",
  operating: "c: neither test met: an operating lease, no investment figures",
  exactTerm: "d: n = 75% of L exactly meets the term test",
  exactPresentValue: "e: PVp = 90% of FV exactly meets the present-value test",
  belowPresentValue: "e′: one cent more residual falls under 90%",
  noResidual: "f: U = 0 gives FV = PVp and G = n × P",
  termEqualsLife: "n4′: n = L is legal",
  w1: "w1: the widest gross investment",
  w2: "w2: the highest rate, the widest unearned income",
  w3: "w3: one cent for one period",
};
const cases = [["sample", fa38], ...Object.entries(contrasts)].map(
  ([name, example]) => [guards[name as Name], example] as const,
) as [string, LessorLeaseContrast][];
const accepts = (input: unknown) => lessorLeaseInputSchema.safeParse(input).success;
const sum = (values: readonly bigint[]) => values.reduce((total, value) => total + value, 0n);

describe("FA-38 lessor lease", () => {
  it.each(cases)("%s: every hand-calculated figure, keys in order", (_, example) => {
    expect(JSON.stringify(headlineOf(example.inputs))).toBe(JSON.stringify(example.expected));
  });

  it("the sample's schedule: five rows, each closing the rounded value still to come", () => {
    expect(figuresOf(fa38.inputs).schedule).toEqual(fa38Rows);
  });

  it.each(cases)("%s: Σ interest = UF, the last row closes at U, N = FV", (_, example) => {
    const { schedule, unearnedFinanceIncome, netInvestment, fairValue } = figuresOf(example.inputs);
    if (unearnedFinanceIncome === null) {
      expect([schedule, netInvestment]).toEqual([[], null]);
      return;
    }
    const residual = lessorLeaseFieldText(
      "unguaranteedResidual",
      example.inputs.unguaranteedResidual,
    );
    expect(schedule).toHaveLength(Number(example.inputs.periods));
    expect(sum(schedule.map(({ interest }) => cents(interest)))).toBe(cents(unearnedFinanceIncome));
    expect([schedule.at(-1)?.closing, schedule[0]?.opening]).toEqual([residual, fairValue]);
    expect(netInvestment).toBe(fairValue);
  });

  it("each row: opening + interest − receipt = closing, and the next row opens there", () => {
    const { schedule } = figuresOf(contrasts.w2.inputs);
    for (const [index, row] of schedule.entries()) {
      const { opening, interest, receipt, closing } = row;
      expect(cents(opening) + cents(interest) - cents(receipt)).toBe(cents(closing));
      if (index > 0) expect(opening).toBe(schedule[index - 1]?.closing);
    }
  });

  it("fixed witnesses cover all four claim cells, both classifications", () => {
    const witnesses = [fa38, contrasts.largeResidual, contrasts.longLife, contrasts.operating];
    expect(witnesses.map(({ inputs }) => cellOf(inputs))).toEqual(everyCell);
    const classes = witnesses.map(({ inputs }) => figuresOf(inputs).classification);
    expect(classes).toEqual(["finance", "finance", "finance", "operating"]);
  });

  it("the claim boundaries: exactly 75% and exactly 90% are met, just under is not", () => {
    const exact = { periods: 3n, usefulLife: 4n, receiptsNumerator: 9n, fairValueNumerator: 10n };
    expect(lessorLeaseClaims(exact)).toEqual({ term: "met", presentValue: "met" });
    expect(lessorLeaseClaims({ ...exact, usefulLife: 5n, fairValueNumerator: 11n })).toEqual({
      term: "notMet",
      presentValue: "notMet",
    });
    expect(cellOf(contrasts.exactTerm.inputs)).toBe("met met");
    expect(cellOf(contrasts.exactPresentValue.inputs)).toBe("notMet met");
    expect(cellOf(contrasts.belowPresentValue.inputs)).toBe("notMet notMet");
  });

  it("the widest rows: G 17 characters grouped (w1), w2's first interest", () => {
    expect(grouped(contrasts.w1.expected.grossInvestment ?? "")).toBe("60,999,999,999.39");
    expect(grouped(contrasts.w2.expected.unearnedFinanceIncome ?? "")).toBe("56,000,070,987.49");
    expect(figuresOf(contrasts.w1.inputs).schedule).toHaveLength(60);
  });
});

describe("FA-38 wire schema (D1309)", () => {
  it("accepts what the page accepts: leading zeros, whole numbers, 20 characters, blanks", () => {
    expect(accepts(fa38.inputs)).toBe(true);
    expect(accepts(withFa38({ ratePercent: "06", periods: "05" }))).toBe(true);
    expect(accepts(withFa38({ rent: "  00000000000100000.00  " }))).toBe(true);
    expect(accepts(withFa38({ ratePercent: "0", unguaranteedResidual: "0" }))).toBe(true);
  });

  it("accepts a broken whole-set rule: it is answered 200 with `invalid`, not 400", () => {
    for (const { inputs } of fa38RuleBreaks) expect(accepts(inputs)).toBe(true);
  });

  it("n3′: rejects a missing key, extra keys, a result, a number and every field issue", () => {
    const { usefulLife: _, ...missing } = fa38Inputs;
    expect(accepts(missing)).toBe(false);
    expect(accepts({ ...fa38Inputs, result: fa38.expected })).toBe(false);
    expect(accepts({ ...fa38Inputs, note: "" })).toBe(false);
    expect(accepts({ ...fa38Inputs, periods: 5 })).toBe(false);
    for (const { inputs, issues } of fa38FieldErrors)
      expect(accepts(inputs), issues.join(", ")).toBe(false);
  });

  it("names each field issue at its field", () => {
    const parsed = lessorLeaseInputSchema.safeParse(
      withFa38({ rent: "", ratePercent: "6%", usefulLife: "101" }),
    );
    expect(parsed.error?.issues.map(({ path, message }) => `${path.join(".")} ${message}`)).toEqual(
      ["rent required", "ratePercent invalid", "usefulLife out_of_range"],
    );
  });
});

describe("FA-38 Claim 渲染清单 (D1253 ②)", () => {
  const both = (input: LessorLeaseContrast["inputs"]) => [
    claimText("zh", input),
    claimText("en", input),
  ];

  it("term met, present value met, finance (sample)", () => {
    expect(both(fa38.inputs)).toEqual([
      [
        "租赁期 5 期达到使用寿命 6 期的 75%，满足租赁期标准。",
        "租赁收款额现值 421,236.38 达到公允价值 436,181.54 的 90%，满足现值标准。",
        "据此分类为融资租赁：租赁投资总额 520,000.00，租赁投资净额 436,181.54，未实现融资收益 83,818.46。",
      ],
      [
        "The 5-period term is at least 75% of the 6-period useful life, so the term test is met.",
        "The receipts' present value of 421,236.38 is at least 90% of the 436,181.54 fair value, so the present-value test is met.",
        "So it is a finance lease: gross investment 520,000.00, net investment 436,181.54, unearned finance income 83,818.46.",
      ],
    ]);
  });

  it("neither test met, operating (c)", () => {
    expect(both(contrasts.operating.inputs)).toEqual([
      [
        "租赁期 5 期不到使用寿命 7 期的 75%，不满足租赁期标准。",
        "租赁收款额现值 421,236.38 不到公允价值 570,688.01 的 90%，不满足现值标准。",
        "据此分类为经营租赁：每期确认租金收入 100,000.00，租赁期合计 500,000.00。",
      ],
      [
        "The 5-period term is under 75% of the 7-period useful life, so the term test is not met.",
        "The receipts' present value of 421,236.38 is under 90% of the 570,688.01 fair value, so the present-value test is not met.",
        "So it is an operating lease: rental income of 100,000.00 each period, 500,000.00 over the term.",
      ],
    ]);
  });

  it("the periods and rent are quoted normalised: n = 05, P = 18000", () => {
    expect(claimText("zh", withFa38({ periods: "05" }))[0]).toBe(
      "租赁期 5 期达到使用寿命 6 期的 75%，满足租赁期标准。",
    );
    expect(claimText("en", contrasts.belowPresentValue.inputs)[2]).toBe(
      "So it is an operating lease: rental income of 18,000.00 each period, 90,000.00 over the term.",
    );
  });
});
