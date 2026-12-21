// FAMA-77 (D1311) AC 2: MA-34's field rules — n1 (8.0 years is invalid), n2 (a 100% tax rate is out
// of range), n3 (8% is invalid), every field required, each bound legal and just outside it out of
// range, "-0" invalid, trimming before the 20-character limit, the texts that read as the sample,
// and the whole-set rule: x (n > T) is `invalid`, n = T is fine, and a field issue (x′) leaves the
// rule unjudged. The strict eight-key wire schema accepts exactly what the fields accept.
import {
  calculateLeaseOrBuy,
  leaseOrBuyFieldRange,
  leaseOrBuyFieldText,
  leaseOrBuyFields,
} from "@erp/core/contracts/lease-or-buy";
import { leaseOrBuyInputSchema } from "@erp/core/contracts/lease-or-buy-schema";
import { describe, expect, it } from "vitest";
import {
  codesOf,
  figuresOf,
  refused,
  ruleBreak,
  sampleInput,
  withSample,
} from "../support/lease-or-buy.ts";

const at = (field: string, text: string) => codesOf(withSample({ [field]: text }));
const accepts = (input: unknown) => leaseOrBuyInputSchema.safeParse(input).success;

/** Each field's lowest and highest legal text and the texts just outside ("" where 0 is legal). */
const bounds = [
  ["purchaseCost", "0.01", "99999999.99", "0", "100000000"],
  ["taxLife", "1", "50", "0", "51"],
  ["leaseTerm", "1", "50", "0", "51"],
  ["annualRent", "0.01", "9999999.99", "0", "10000000"],
  ["residualProceeds", "0", "99999999.99", "", "100000000"],
  ["taxRate", "0", "99.99", "", "100"],
  ["borrowingRate", "0", "100", "", "100.01"],
  ["residualRate", "0", "100.00", "", "100.01"],
] as const;

/** n1, n3 and the other malformed texts, each with the field it is typed into. */
const invalid = [
  ["taxLife", "8.0"],
  ["borrowingRate", "8%"],
  ["leaseTerm", "6.5"],
  ["residualProceeds", "-0"],
  ["purchaseCost", "1e3"],
  ["annualRent", "230,000"],
  ["taxRate", "25.001"],
  ["purchaseCost", "000000000001200000.00"],
] as const;

describe("MA-34 field rules (cases n1–n3)", () => {
  it.each(leaseOrBuyFields)("%s is required — blank is not zero", (field) => {
    expect([at(field, ""), at(field, "   ")]).toEqual([
      [`${field} required`],
      [`${field} required`],
    ]);
    expect(calculateLeaseOrBuy(withSample({ [field]: "" }))).toEqual({
      status: "fieldIssues",
      issues: [{ field, code: "required" }],
    });
  });

  it.each(bounds)("%s %s and %s are legal, just outside is out of range", (field, ...texts) => {
    const [low, high, under, over] = texts;
    expect([at(field, low), at(field, high)]).toEqual([[], []]);
    if (under !== "") expect(at(field, under)).toEqual([`${field} out_of_range`]);
    expect(at(field, over)).toEqual([`${field} out_of_range`]);
  });

  it.each(invalid)("%s %s is invalid, no result", (field, text) => {
    expect(at(field, text)).toEqual([`${field} invalid`]);
  });

  it("n2: a tax rate of 100 is out of range", () => {
    expect(at("taxRate", "100")).toEqual(["taxRate out_of_range"]);
  });

  it("the stated ranges", () => {
    expect(leaseOrBuyFields.map(leaseOrBuyFieldRange)).toEqual([
      ["0.01", "99999999.99"],
      ["1", "50"],
      ["1", "50"],
      ["0.01", "9999999.99"],
      ["0.00", "99999999.99"],
      ["0.00", "99.99"],
      ["0.00", "100.00"],
      ["0.00", "100.00"],
    ]);
  });

  it("the text is trimmed before its length: 20 characters with blanks are legal", () => {
    const twenty = "00000000001200000.00";
    expect(twenty).toHaveLength(20);
    expect(at("purchaseCost", `  ${twenty}\t`)).toEqual([]);
    expect(at("purchaseCost", `0${twenty}`)).toEqual(["purchaseCost invalid"]);
  });

  it('"08", "025" and "8.0" read as the sample', () => {
    const input = withSample({ taxLife: "08", taxRate: "025", borrowingRate: "8.0" });
    expect(figuresOf(input)).toEqual(figuresOf(sampleInput));
    expect(leaseOrBuyFieldText("taxLife", "08")).toBe("8");
    expect(leaseOrBuyFieldText("taxRate", "025")).toBe("25.00");
  });
});

describe("MA-34 whole-set rule (case x)", () => {
  it("x: a lease term longer than the tax life is invalid, no figures", () => {
    expect(calculateLeaseOrBuy(ruleBreak)).toEqual(refused);
  });

  it("n = T is fine", () => {
    expect(calculateLeaseOrBuy(withSample({ leaseTerm: "8" })).status).toBe("calculated");
  });

  it("x′: a field issue suppresses the rule — only the blank rent is reported", () => {
    expect(calculateLeaseOrBuy({ ...ruleBreak, annualRent: "" })).toEqual({
      status: "fieldIssues",
      issues: [{ field: "annualRent", code: "required" }],
    });
  });
});

describe("MA-34 wire schema (D1311 ③)", () => {
  const texts = [
    ...bounds.flatMap(([field, ...values]) => values.map((text) => [field, text] as const)),
    ...invalid,
    ["taxLife", "08"],
    ["taxRate", " 25 "],
    ["taxRate", "100"],
  ] as const;

  it.each(texts)("%s %j: the schema accepts exactly what the fields accept", (field, text) => {
    const input = withSample({ [field]: text });
    expect(accepts(input)).toBe(codesOf(input).length === 0);
  });

  it("the whole-set rule is not the schema's: x passes it", () => {
    expect(accepts(ruleBreak)).toBe(true);
  });

  it("rejects an extra key, a missing key, a result and a number", () => {
    const { residualRate: _, ...missing } = sampleInput;
    expect(accepts(sampleInput)).toBe(true);
    expect(accepts({ ...sampleInput, note: "" })).toBe(false);
    expect(accepts(missing)).toBe(false);
    expect(accepts({ ...sampleInput, result: figuresOf(sampleInput) })).toBe(false);
    expect(accepts({ ...sampleInput, taxLife: 8 })).toBe(false);
  });

  it("names each field issue at its field", () => {
    const parsed = leaseOrBuyInputSchema.safeParse(
      withSample({ purchaseCost: "", taxLife: "8.0", taxRate: "100" }),
    );
    expect(parsed.error?.issues.map(({ path, message }) => `${path.join(".")} ${message}`)).toEqual(
      ["purchaseCost required", "taxLife invalid", "taxRate out_of_range"],
    );
  });
});
