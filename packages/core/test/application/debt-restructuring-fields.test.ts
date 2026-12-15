// FAMA-59 (D1225) AC 3–4: FA-30's field rules — cases n1–n5 (n2 on its own), each field's
// bounds, whole share counts, the cross-field rules judged only on valid parts, the other
// method's fields never judged — and the strict wire schema, which accepts every input the page
// accepts (rule 35, leading zeros and 1000000 / 1000000.00 included) and rejects the other
// method's keys, extra or missing keys, an attached `result` and trimmed text over 20 characters.
import { debtRestructuringInputSchema } from "@erp/core/contracts/debt-restructuring-schema";
import {
  fa30DebtRestructuring as fa30,
  fa30Equity,
  fa30FieldErrors,
  fa30Inputs,
  withFa30,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { codesOf } from "../support/debt-restructuring.ts";

const parsed = (input: unknown) => debtRestructuringInputSchema.safeParse(input);
const accepts = (input: unknown) => parsed(input).success;
const messages = (input: unknown) =>
  parsed(input).error?.issues.map(({ path, message }) => `${path.join(".")} ${message}`);
const twentyChars = "00000000000860000.00";
const [n1, n2, n3, n4, n5] = fa30FieldErrors;

/** A generous claim, so every bound is reachable without a cross rule. */
const free = (change: Record<string, string>) =>
  fa30Equity({
    balance: "999999999.99",
    allowance: "0",
    fairValue: "0.01",
    sharePrice: "99999.99",
    parValue: "0.01",
    ...change,
  });
const freeAsset = (change: Record<string, string>) =>
  withFa30({ balance: "999999999.99", allowance: "0", fairValue: "0.01", ...change });
/** Each field's lowest and highest legal text and the texts just outside. */
const bounds = [
  ["balance", "0.01", "999999999.99", "0.00", "1000000000.00"],
  ["allowance", "0", "999999999.99", "-0.01", "1000000000.00"],
  ["fairValue", "0.01", "999999999.99", "0.00", "1000000000.00"],
  ["fees", "0.00", "99999999.99", "-0.01", "100000000.00"],
  ["shares", "1", "1000000000", "0", "1000000001"],
  ["parValue", "0.01", "100.00", "0.00", "100.01"],
  ["sharePrice", "0.01", "99999.99", "0.00", "100000.00"],
] as const;

describe("FA-30 field rules (cases n1–n5)", () => {
  it.each([
    ["n1", n1],
    ["n3", n3],
    ["n4", n4],
    ["n5", n5],
  ] as const)("%s: every issue in Tab order, the same in the schema", (_, { inputs, issues }) => {
    expect(codesOf(inputs)).toEqual(issues);
    expect(messages(inputs)).toEqual(issues);
  });

  it("n2 on its own: A and F over B each carry their own cross-field error", () => {
    expect(codesOf(n2.inputs)).toEqual(n2.issues);
    expect(messages(n2.inputs)).toEqual(n2.issues);
    expect(codesOf(withFa30({ allowance: "1000000.00", fairValue: "1000000.00" }))).toEqual([]);
  });

  it.each(bounds)("%s: %s and %s are legal, %s and %s are out of range", (field, ...texts) => {
    const [low, high, under, over] = texts;
    const at = (text: string) => codesOf(free({ [field]: text }));
    expect([at(low), at(high)]).toEqual([[], []]);
    expect([at(under), at(over)]).toEqual([[`${field} out_of_range`], [`${field} out_of_range`]]);
  });

  it("K is 0.01 to 999,999,999.99", () => {
    const at = (text: string) => codesOf(freeAsset({ inventoryCarrying: text }));
    expect([at("0.01"), at("999999999.99")]).toEqual([[], []]);
    expect(at("0")).toEqual(["inventoryCarrying out_of_range"]);
  });

  it("shares are whole: 1.0 and 1.5 are invalid; amounts take at most two places", () => {
    expect(codesOf(fa30Equity({ shares: "200000.0" }))).toEqual(["shares invalid"]);
    expect(codesOf(withFa30({ fees: "10000.001" }))).toEqual(["fees invalid"]);
  });

  it("a cross-field rule waits for every field it involves to be valid on its own", () => {
    expect(codesOf(withFa30({ balance: "x", allowance: "2000000" }))).toEqual(["balance invalid"]);
    expect(codesOf(fa30Equity({ sharePrice: "", parValue: "5.00" }))).toEqual([
      "sharePrice required",
    ]);
  });

  it("n3 is gone once the method is asset; the other method's fields are never judged", () => {
    const switched = { ...n3.inputs, method: "asset", inventoryCarrying: "700000.00" };
    expect(codesOf(n3.inputs)).toEqual(["parValue premium_negative"]);
    expect(codesOf(switched as never)).toEqual([]);
  });

  it("20 characters after trimming are legal; 21 are invalid", () => {
    expect(codesOf(withFa30({ fairValue: twentyChars }))).toEqual([]);
    expect(codesOf(withFa30({ fairValue: `  ${twentyChars}  ` }))).toEqual([]);
    expect(codesOf(withFa30({ fairValue: `0${twentyChars}` }))).toEqual(["fairValue invalid"]);
  });
});

describe("FA-30 wire schema (D1225 ④)", () => {
  it("accepts every input the page accepts: both methods, leading zeros, 1000000 for 1000000.00", () => {
    expect(accepts(fa30.inputs)).toBe(true);
    expect(accepts(fa30Equity())).toBe(true);
    expect(accepts(withFa30({ balance: "01000000", fairValue: "860000" }))).toBe(true);
    expect(accepts(withFa30({ fairValue: twentyChars }))).toBe(true);
    expect(accepts(withFa30({ fairValue: `  ${twentyChars}  ` }))).toBe(true);
  });

  it("rejects the other method's keys, extra or missing keys, a result and 21 characters", () => {
    const { inventoryCarrying: _, ...missing } = fa30Inputs;
    expect(accepts({ ...fa30Inputs, shares: "200000" })).toBe(false);
    expect(accepts({ ...fa30Equity(), inventoryCarrying: "700000.00" })).toBe(false);
    expect(accepts({ ...fa30Inputs, result: fa30.expected })).toBe(false);
    expect(accepts(missing)).toBe(false);
    expect(accepts({ ...fa30Inputs, method: "cash" })).toBe(false);
    expect(accepts({ ...fa30Inputs, balance: 1000000 })).toBe(false);
    expect(accepts(withFa30({ fairValue: `0${twentyChars}` }))).toBe(false);
  });
});
