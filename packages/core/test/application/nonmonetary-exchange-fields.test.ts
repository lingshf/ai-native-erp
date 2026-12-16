// FAMA-62 (D1240) AC 4–5: FA-31's field rules — cases n1–n3, each field's bounds, the hidden boot
// never judged when there is none, the whole-set rules judged only on valid fields — and the
// strict wire schema, which accepts every input the page accepts (leading zeros, 750000 for
// 750000.00, 20 characters after trimming) and rejects a boot without a direction or a direction
// without a boot, extra keys, an attached `result` and 21 characters.
import { nonmonetaryExchangeInputSchema } from "@erp/core/contracts/nonmonetary-exchange-schema";
import {
  fa31NonmonetaryExchange as fa31,
  fa31FieldErrors,
  fa31Inputs,
  withFa31,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { codesOf, ruleCodesOf } from "../support/nonmonetary-exchange.ts";

const parsed = (input: unknown) => nonmonetaryExchangeInputSchema.safeParse(input);
const accepts = (input: unknown) => parsed(input).success;
const messages = (input: unknown) =>
  parsed(input).error?.issues.map(({ path, message }) => `${path.join(".")} ${message}`);
const twentyChars = "00000000000750000.00";
const [n1, n2, n3] = fa31FieldErrors;

/** Each field's lowest and highest legal text and the texts just outside. */
const bounds = [
  ["carryingAmount", "0.01", "999999999.99", "0.00", "1000000000.00"],
  ["fairValue", "0.01", "999999999.99", "0.00", "1000000000.00"],
  ["boot", "0.01", "999999999.99", "0", "1000000000.00"],
  ["fees", "0.00", "99999999.99", "-0.01", "100000000.00"],
] as const;

describe("FA-31 field rules (cases n1–n3)", () => {
  it.each([
    ["n1", n1],
    ["n2", n2],
    ["n3", n3],
  ] as const)("%s: every issue in Tab order, the same in the schema", (_, { inputs, issues }) => {
    expect(codesOf(inputs)).toEqual(issues);
    expect(messages(inputs)).toEqual(issues);
  });

  it.each(bounds)("%s: %s and %s are legal, %s and %s are out of range", (field, ...texts) => {
    const [low, high, under, over] = texts;
    const at = (text: string) => codesOf(withFa31({ [field]: text }));
    expect([at(low), at(high)]).toEqual([[], []]);
    expect([at(under), at(over)]).toEqual([[`${field} out_of_range`], [`${field} out_of_range`]]);
  });

  it("amounts take at most two places; a sign or letters are not amounts", () => {
    expect(codesOf(withFa31({ fees: "10000.001" }))).toEqual(["fees invalid"]);
    expect(codesOf(withFa31({ boot: "5e4" }))).toEqual(["boot invalid"]);
    expect(codesOf(withFa31({ carryingAmount: "-1" }))).toEqual(["carryingAmount out_of_range"]);
  });

  it("n2 without a boot: the boot's error is gone, the others stay", () => {
    const none = withFa31({ ...n2.inputs, bootDirection: "none" });
    expect(codesOf(none)).toEqual(["carryingAmount out_of_range", "fairValue out_of_range"]);
  });

  it("a field error hides the whole-set rules: r= with C empty reports only the field", () => {
    const broken = withFa31({ bootDirection: "paid", boot: "250000.00", carryingAmount: "" });
    expect(codesOf(broken)).toEqual(["carryingAmount required"]);
    expect(ruleCodesOf(broken)).toEqual([]);
  });

  it("20 characters after trimming are legal; 21 are invalid", () => {
    expect(codesOf(withFa31({ fairValue: twentyChars }))).toEqual([]);
    expect(codesOf(withFa31({ fairValue: `  ${twentyChars}  ` }))).toEqual([]);
    expect(codesOf(withFa31({ fairValue: `0${twentyChars}` }))).toEqual(["fairValue invalid"]);
  });
});

describe("FA-31 wire schema (D1240)", () => {
  it("accepts every input the page accepts: each direction, leading zeros, 750000", () => {
    expect(accepts(fa31.inputs)).toBe(true);
    expect(accepts(withFa31({ bootDirection: "none" }))).toBe(true);
    expect(accepts(withFa31({ bootDirection: "received" }))).toBe(true);
    expect(accepts(withFa31({ carryingAmount: "0600000", fairValue: "750000" }))).toBe(true);
    expect(accepts(withFa31({ fairValue: twentyChars }))).toBe(true);
    expect(accepts(withFa31({ fairValue: `  ${twentyChars}  ` }))).toBe(true);
  });

  it("rejects a boot with none, a missing boot, extra keys, a result and 21 characters", () => {
    const { boot: _, ...missingBoot } = fa31Inputs;
    expect(accepts({ ...withFa31({ bootDirection: "none" }), boot: "50000.00" })).toBe(false);
    expect(accepts(missingBoot)).toBe(false);
    expect(accepts({ ...fa31Inputs, result: fa31.expected })).toBe(false);
    expect(accepts({ ...fa31Inputs, note: "" })).toBe(false);
    expect(accepts({ ...fa31Inputs, fairValueBasis: "maybe" })).toBe(false);
    expect(accepts({ ...fa31Inputs, fairValue: 750000 })).toBe(false);
    expect(accepts(withFa31({ fairValue: `0${twentyChars}` }))).toBe(false);
  });
});
