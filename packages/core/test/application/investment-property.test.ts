// FAMA-54 (D1183) AC 1–3 and 6: FA-27's hand-calculated figures and contrasts 2–6 and 10–13 in
// every key and its order; the field rules of cases 7–9, n's error suppressing
// `years_exceed_life`; the strict wire schema; and each claim value against its counterexample.
// Properties over random input are in investment-property-properties.test.ts.
import {
  calculateInvestmentProperty,
  type InvestmentPropertyFigures,
  type InvestmentPropertyForm,
  type InvestmentPropertyInput,
  investmentPropertyClaimFigures,
  investmentPropertyClaimText,
  investmentPropertyContextResult,
  investmentPropertyForm,
  investmentPropertyInputSchema,
  investmentPropertyModeNote,
} from "@erp/core/application";
import {
  fa27Contrasts as contrasts,
  fa27FieldErrors as errors,
  fa27InvestmentProperty as fa27,
  fa27Inputs,
  withFa27,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";

const formOf = (change: Partial<InvestmentPropertyForm> = {}): InvestmentPropertyForm => ({
  ...investmentPropertyForm(fa27Inputs),
  ...change,
});
const figuresOf = (input: InvestmentPropertyInput): InvestmentPropertyFigures => {
  const result = calculateInvestmentProperty(investmentPropertyForm(input));
  if (result.status !== "calculated") throw new Error("no figures");
  return result;
};
const codesOf = (form: InvestmentPropertyForm) => {
  const result = calculateInvestmentProperty(form);
  return result.status === "fieldIssues"
    ? result.issues.map(({ path, code }) => `${path.join(".")} ${code}`)
    : [];
};
/** The figures in the textbook's shape: each year's three columns, totals, end, claims. */
function expectationOf(input: InvestmentPropertyInput) {
  const { schedule, totals, end, claims } = figuresOf(input);
  return {
    depreciation: schedule.map((row) => row.costDepreciation),
    changes: schedule.map((row) => row.fairValueChange),
    differences: schedule.map((row) => row.difference),
    totals,
    end,
    claims,
  };
}

describe("FA-27 investment property", () => {
  it("matches every hand-calculated figure, keys in order", () => {
    expect(JSON.stringify(expectationOf(fa27.inputs))).toBe(JSON.stringify(fa27.expected));
  });

  it.each(Object.entries(contrasts))("matches the %s contrast in every key", (_, contrast) => {
    expect(JSON.stringify(expectationOf(contrast.inputs))).toBe(JSON.stringify(contrast.expected));
  });

  it("each row carries both carrying amounts and the cumulative difference FV_k − CA_k", () => {
    expect(figuresOf(fa27.inputs).schedule).toEqual([
      {
        costDepreciation: "500000.00",
        fairValueChange: "600000.00",
        difference: "1100000.00",
        year: 1,
        costCarrying: "9500000.00",
        fairValue: "10600000.00",
        cumulative: "1100000.00",
      },
      expect.objectContaining({ year: 2, costCarrying: "9000000.00", cumulative: "1300000.00" }),
      expect.objectContaining({ year: 3, costCarrying: "8500000.00", cumulative: "2700000.00" }),
    ]);
  });

  it("the context result is the whitelist: m, totals, end and the four claim keys", () => {
    const result = investmentPropertyContextResult(figuresOf(fa27.inputs));
    expect(Object.keys(result)).toEqual(["years", "totals", "end", "claims"]);
    expect(Object.keys(result.claims)).toEqual([
      "cumulative",
      "fvLoss",
      "firstLossYear",
      "lossYears",
    ]);
    expect(result.years).toBe(3);
  });
});

describe("FA-27 field rules", () => {
  it.each([
    ["7: m = 21 with n = 20", { years: "21" }, ["years out_of_range"]],
    ["7: n = 2, m = 3", { life: "2" }, ["years years_exceed_life"]],
    ["8: R = C", { residual: "10000000.00" }, ["residual out_of_range"]],
    [
      "8: FV_2 left empty",
      { fairValues: ["10600000.00", "", "11200000.00"] },
      ["fairValues.1 required"],
    ],
    [
      "8: FV_1 = 1.234",
      { fairValues: ["1.234", "10300000.00", "11200000.00"] },
      ["fairValues.0 invalid"],
    ],
    ["9: n = 0", { life: "0" }, ["life out_of_range"]],
    ["9: n = 51", { life: "51" }, ["life out_of_range"]],
    ["9: m = 0", { years: "0" }, ["years out_of_range"]],
    ["9: m = 11", { years: "11" }, ["years out_of_range"]],
    ["9: m = 2.5", { years: "2.5" }, ["years invalid"]],
  ] as const)("%s", (_, change, codes) => {
    expect(codesOf(formOf(change))).toEqual(codes);
  });

  it("each field by its own rule; years_exceed_life waits for n and m", () => {
    expect(codesOf(formOf({ cost: "" }))).toEqual(["cost required"]);
    expect(codesOf(formOf({ cost: "0" }))).toEqual(["cost out_of_range"]);
    expect(codesOf(formOf({ cost: "1000000000.00" }))).toEqual(["cost out_of_range"]);
    expect(codesOf(formOf({ cost: "x", residual: "20000000.00" }))).toEqual(["cost invalid"]);
    expect(codesOf(formOf({ residual: "-1" }))).toEqual(["residual out_of_range"]);
    expect(codesOf(formOf({ life: "20.00" }))).toEqual(["life invalid"]);
    expect(codesOf(formOf({ life: "0", years: "3" }))).toEqual(["life out_of_range"]);
    expect(codesOf(formOf({ life: "x", years: "30" }))).toEqual([
      "life invalid",
      "years out_of_range",
    ]);
    expect(codesOf(formOf({ fairValues: ["-0.01", "0", "1000000000"] }))).toEqual([
      "fairValues.0 out_of_range",
      "fairValues.2 out_of_range",
    ]);
  });

  it("equivalent spellings are the same valid input: leading zeros, 1.5 and 1.50", () => {
    const same = (change: Partial<InvestmentPropertyForm>) =>
      expect(calculateInvestmentProperty(formOf(change))).toEqual(
        calculateInvestmentProperty(formOf()),
      );
    same({ cost: "010000000.00" });
    same({ cost: "10000000", life: "020" });
    expect(codesOf(formOf({ fairValues: ["1.5", "1.50", "01.5"] }))).toEqual([]);
  });

  it("the wire schema takes exactly the four inputs and carries the codes", () => {
    const fails = (input: unknown) => !investmentPropertyInputSchema.safeParse(input).success;
    expect(fails({ ...fa27Inputs, result: fa27.expected })).toBe(true);
    expect(fails({ cost: fa27Inputs.cost, residual: "0", life: "20" })).toBe(true);
    expect(fails({ ...fa27Inputs, years: "3" })).toBe(true);
    expect(fails({ ...fa27Inputs, fairValues: [] })).toBe(true);
    expect(fails({ ...fa27Inputs, fairValues: Array.from({ length: 11 }, () => "1") })).toBe(true);
    expect(fails({ ...fa27Inputs, cost: "1".repeat(21) })).toBe(true);
    expect(fails({ ...fa27Inputs, life: 20 })).toBe(true);
    expect(investmentPropertyInputSchema.parse(fa27Inputs)).toEqual(fa27Inputs);
    expect(fails(withFa27({ cost: "0010000000.00", fairValues: ["1.5", "1.50", "0"] }))).toBe(
      false,
    );
    const messages = (input: unknown) =>
      investmentPropertyInputSchema
        .safeParse(input)
        .error?.issues.map(({ path, message }) => [path, message]);
    expect(messages(errors.residualNotBelowCost)).toEqual([[["residual"], "out_of_range"]]);
    expect(messages(errors.threePlaces)).toEqual([[["fairValues", 0], "invalid"]]);
    expect(messages(errors.longLife)).toEqual([[["life"], "out_of_range"]]);
    expect(messages(withFa27({ life: "2" }))).toEqual([[["fairValues"], "years_exceed_life"]]);
  });
});

describe("FA-27 claims (S63 rules 23, 27 and 31)", () => {
  const all = [fa27, ...Object.values(contrasts)].map(({ inputs }) => figuresOf(inputs).claims);

  it("the five reachable combinations occur; fvLower with no fall does not", () => {
    const combos = new Set(all.map((c) => `${c.cumulative} ${c.fvLoss}`));
    expect([...combos].sort()).toEqual([
      "equal none",
      "equal some",
      "fvHigher none",
      "fvHigher some",
      "fvLower some",
    ]);
  });

  it("a first loss year is given exactly with a non-zero count", () => {
    for (const claims of all) expect(claims.firstLossYear === null).toBe(claims.lossYears === 0);
  });

  const textOf = (language: "zh" | "en", input: InvestmentPropertyInput) => {
    const result = investmentPropertyContextResult(figuresOf(input));
    return investmentPropertyClaimText(
      language,
      result.claims,
      investmentPropertyClaimFigures(result),
    );
  };

  it.each([
    [
      "zh",
      fa27.inputs,
      "到第 3 年末，公允价值模式累计计入损益的金额比成本模式多 2700000.00，正好是公允价值 11200000.00 与成本模式账面价值 8500000.00 之差。",
    ],
    [
      "zh",
      contrasts.lower.inputs,
      "到第 3 年末，公允价值模式累计计入损益的金额比成本模式少 1500000.00，正好是成本模式账面价值 8500000.00 与公允价值 7000000.00 之差。",
    ],
    [
      "zh",
      contrasts.equal.inputs,
      "到第 3 年末，两种模式累计计入损益的金额相同，公允价值等于成本模式账面价值 8500000.00。",
    ],
    [
      "en",
      contrasts.lower.inputs,
      "By the end of year 3, the fair value model has put 1500000.00 less into profit or loss than the cost model: exactly cost-model carrying amount 8500000.00 less fair value 7000000.00.",
    ],
  ] as const)("%s: the cumulative claim's words", (language, input, words) => {
    expect(textOf(language, input).cumulative).toBe(words);
  });

  it("a fall names its first year and count, never that the year's profit is lower; none is silent", () => {
    expect(textOf("zh", contrasts.fallsYetHigher.inputs).fvLoss).toBe(
      "公允价值模式下第 1 年起有 2 年公允价值下降，下降额直接计入当年损益；成本模式只计提折旧。",
    );
    expect(textOf("en", fa27.inputs).fvLoss).toMatch(/falls in 1 year from year 2,/);
    expect(textOf("zh", contrasts.flat.inputs).fvLoss).toBe("");
  });

  it("the mode note cites China's ASBE 3, allows cost → fair value only, and never IAS 40", () => {
    const zh = investmentPropertyModeNote("zh");
    expect(zh).toContain("《企业会计准则第3号——投资性房地产》");
    expect(zh).toContain("不得转为成本模式");
    expect(zh).not.toMatch(/IAS|公允价值下降|可以从公允价值模式转回成本模式/u);
    expect(investmentPropertyModeNote("en")).toContain("ASBE 3");
    expect(investmentPropertyModeNote("en")).not.toContain("IAS");
  });
});
