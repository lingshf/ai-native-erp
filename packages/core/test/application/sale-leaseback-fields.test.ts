// FAMA-88 (D1336) AC 2: FA-43's field rules — cases n1–n9, the seven fields in Tab order, each
// number's bounds (the carrying amount from 0, fair value, price and rent from 0.01, all up to
// 999,999,999.99; the term 1–30 whole years; the rate 0.01–99.99), two places at most, no sign
// ("-0" invalid), trimming before the 20-character limit, the transfer only "sale" or "notSale"
// with "sale" the default, the normalised texts, the whole-set rules judged only without field
// issues, and the strict seven-key wire schema, which accepts exactly what the page does — a
// broken whole-set rule included, as it is answered 200 with `invalid`.
import {
  calculateSaleLeaseback as calculate,
  SALE_LEASEBACK_DEFAULT_TRANSFER,
  SALE_LEASEBACK_MAX_TEXT,
  type SaleLeasebackInput,
  saleLeasebackFieldIssue,
  saleLeasebackFieldRange,
  saleLeasebackFields,
  saleLeasebackFieldText,
  saleLeasebackNumberFields,
} from "@erp/core/contracts/sale-leaseback";
import { saleLeasebackInputSchema as schema } from "@erp/core/contracts/sale-leaseback-schema";
import { describe, expect, it } from "vitest";
import { fa43Sample, withFa43 } from "../support/sale-leaseback-sample.ts";

/** Each field issue as "field code", or each broken whole-set rule; empty when calculated. */
function codesOf(input: SaleLeasebackInput): string[] {
  const result = calculate(input);
  if (result.status === "fieldIssues")
    return result.issues.map(({ field, code }) => `${field} ${code}`);
  return result.status === "invalid" ? result.issues.map(({ code }) => code) : [];
}
const at = (field: string, text: string) => codesOf(withFa43({ [field]: text }));
const accepts = (input: unknown) => schema.safeParse(input).success;

/** Each number's lowest and highest legal text, then the texts just outside and their codes. */
const amount = ["0.01", "999999999.99", "0", "out_of_range", "1000000000", "out_of_range"] as const;
const bounds = [
  ["carryingAmount", "0", "999999999.99", "-0.01", "invalid", "1000000000", "out_of_range"],
  ["fairValue", ...amount],
  ["price", ...amount],
  ["annualRent", ...amount],
  ["term", "1", "30", "0", "out_of_range", "31", "out_of_range"],
  ["discountRate", "0.01", "99.99", "0", "out_of_range", "100.00", "out_of_range"],
] as const;

describe("FA-43 field rules (cases n1–n9)", () => {
  it.each([
    ["n1: a zero term", "term", "0", ["term out_of_range"]],
    ["n2: a fractional term", "term", "2.5", ["term invalid"]],
    ["n3: a zero rate", "discountRate", "0", ["discountRate out_of_range"]],
    ["n4: a rate of 100%", "discountRate", "100.00", ["discountRate out_of_range"]],
    ["n5: an unsigned field rejects -0", "carryingAmount", "-0", ["carryingAmount invalid"]],
    ["n6: digits grouped with commas", "price", "5,400,000", ["price invalid"]],
    ["n7: an empty rent", "annualRent", "", ["annualRent required"]],
    ["n8: 21 characters", "fairValue", "000000000005000000.00", ["fairValue invalid"]],
  ] as const)("%s", (_, field, text, codes) => {
    expect(at(field, text)).toEqual(codes);
  });

  it("n8: 20 characters are accepted, n9: blanks are trimmed", () => {
    expect("00000000005000000.00").toHaveLength(SALE_LEASEBACK_MAX_TEXT);
    expect(at("fairValue", "00000000005000000.00")).toEqual([]);
    expect(calculate(withFa43({ annualRent: " 480000.00 " }))).toEqual(calculate(fa43Sample));
  });

  it("the seven fields in Tab order, every issue reported in that order", () => {
    expect(saleLeasebackFields).toEqual([
      "transfer",
      "carryingAmount",
      "fairValue",
      "price",
      "annualRent",
      "term",
      "discountRate",
    ]);
    const empty = Object.fromEntries(saleLeasebackNumberFields.map((field) => [field, " "]));
    expect(codesOf({ transfer: "sale", ...empty } as SaleLeasebackInput)).toEqual(
      saleLeasebackNumberFields.map((field) => `${field} required`),
    );
  });

  it.each(bounds)(
    "%s: %s and %s are legal",
    (field, low, high, below, belowCode, above, aboveCode) => {
      expect([saleLeasebackFieldIssue(field, low), saleLeasebackFieldIssue(field, high)]).toEqual([
        undefined,
        undefined,
      ]);
      expect(saleLeasebackFieldIssue(field, below)).toBe(belowCode);
      expect(saleLeasebackFieldIssue(field, above)).toBe(aboveCode);
    },
  );

  it("the bounds as the page states them", () => {
    expect(saleLeasebackNumberFields.map(saleLeasebackFieldRange)).toEqual([
      ["0.00", "999999999.99"],
      ["0.01", "999999999.99"],
      ["0.01", "999999999.99"],
      ["0.01", "999999999.99"],
      ["1", "30"],
      ["0.01", "99.99"],
    ]);
  });

  it("no number takes a sign, more than two places or an exponent", () => {
    for (const field of saleLeasebackNumberFields)
      for (const text of ["-0", "-1", "+1", "1.001", "1e3", "1."])
        expect(saleLeasebackFieldIssue(field, text), `${field} ${text}`).toBe("invalid");
    expect(saleLeasebackFieldIssue("term", "10.0")).toBe("invalid");
  });

  it("the normalised texts: places padded, leading zeros dropped, the term whole", () => {
    expect(saleLeasebackFieldText("price", " 05400000.0 ")).toBe("5400000.00");
    expect(saleLeasebackFieldText("discountRate", "5")).toBe("5.00");
    expect(saleLeasebackFieldText("term", "010")).toBe("10");
    expect(calculate(withFa43({ term: "010", price: "05400000" }))).toEqual(calculate(fa43Sample));
  });
});

describe("FA-43 transfer choice", () => {
  it("is a sale by default", () => {
    expect(SALE_LEASEBACK_DEFAULT_TRANSFER).toBe("sale");
  });

  it("accepts only sale and notSale, exactly as sent", () => {
    expect(["sale", "notSale"].map((text) => saleLeasebackFieldIssue("transfer", text))).toEqual([
      undefined,
      undefined,
    ]);
    for (const text of ["Sale", " sale", "notsale", "both"])
      expect(saleLeasebackFieldIssue("transfer", text), text).toBe("invalid");
    expect(saleLeasebackFieldIssue("transfer", undefined)).toBe("required");
  });

  it("all seven fields are required without a sale too", () => {
    expect(codesOf(withFa43({ transfer: "notSale", annualRent: "", term: "0" }))).toEqual([
      "annualRent required",
      "term out_of_range",
    ]);
  });

  it("the whole-set rules wait for every field to be valid", () => {
    expect(codesOf(withFa43({ fairValue: "2999999.99", annualRent: "" }))).toEqual([
      "annualRent required",
    ]);
  });
});

describe("FA-43 wire schema", () => {
  it("accepts the sample, either choice, and a broken whole-set rule", () => {
    expect(accepts(fa43Sample)).toBe(true);
    expect(accepts(withFa43({ transfer: "notSale" }))).toBe(true);
    expect(accepts(withFa43({ annualRent: "750000" }))).toBe(true);
  });

  it("rejects a missing or extra key, a result, a non-string and any field issue", () => {
    const { term: _, ...missing } = fa43Sample;
    expect(accepts(missing)).toBe(false);
    expect(accepts({ ...fa43Sample, extra: "1" })).toBe(false);
    expect(accepts({ ...fa43Sample, result: {} })).toBe(false);
    expect(accepts({ ...fa43Sample, term: 10 })).toBe(false);
    expect(accepts({ ...fa43Sample, transfer: "lease" })).toBe(false);
    expect(accepts(withFa43({ price: "5,400,000" }))).toBe(false);
    expect(accepts(withFa43({ fairValue: "000000000005000000.00" }))).toBe(false);
  });

  it("reports each field issue at its path", () => {
    const parsed = schema.safeParse(withFa43({ term: "0", discountRate: "100.00" }));
    expect(
      parsed.success ? [] : parsed.error.issues.map(({ path, message }) => [path, message]),
    ).toEqual([
      [["term"], "out_of_range"],
      [["discountRate"], "out_of_range"],
    ]);
  });
});
