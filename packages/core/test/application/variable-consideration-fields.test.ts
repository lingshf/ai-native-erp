// FAMA-90 (D1340) AC 2 and 5: FA-44's field rules. n1–n10 each name the one field at fault and
// its code; several problems come in Tab order (the first problem's field first); each number's
// bounds and the 20-character limit; spellings normalised to two places; and the wire schema,
// which accepts exactly what the page does: the method trimmed, empty → required, unknown →
// invalid, and exactly the nine text keys.
import {
  VARIABLE_CONSIDERATION_MAX_TEXT,
  calculateVariableConsideration as calculate,
  variableConsiderationFieldIssue,
  variableConsiderationFieldRange,
  variableConsiderationFieldText,
  variableConsiderationFields,
  variableConsiderationNumberFields,
} from "@erp/core/contracts/variable-consideration";
import { variableConsiderationInputSchema as schema } from "@erp/core/contracts/variable-consideration-schema";
import { describe, expect, it } from "vitest";
import { codesOf, fa44Sample, withFa44 } from "../support/variable-consideration-sample.ts";

/** The task book's n1–n10: one bad field each. */
const fieldErrors = [
  ["n1", { fixedConsideration: "" }, "fixedConsideration required"],
  ["n2", { amount1: "   " }, "amount1 required"],
  ["n3", { amount2: "-1" }, "amount2 invalid"],
  ["n4", { probability1: "12.345" }, "probability1 invalid"],
  ["n5", { constraintAmount: "1e3" }, "constraintAmount invalid"],
  ["n6", { amount3: "1".repeat(21) }, "amount3 invalid"],
  ["n7", { probability2: "100.01" }, "probability2 out_of_range"],
  ["n8", { fixedConsideration: "1000000000" }, "fixedConsideration out_of_range"],
  ["n9", { method: "median" }, "method invalid"],
  ["n10", { method: "" }, "method required"],
] as const;

describe("FA-44 fields: n1–n10", () => {
  it.each(fieldErrors)("%s: %j → %s", (_, change, issue) => {
    expect(codesOf(withFa44(change))).toEqual([issue]);
  });

  it("several problems in Tab order, the whole-set rules unread", () => {
    const input = withFa44({
      constraintAmount: "x",
      method: "median",
      probability1: "100.01",
      amount1: "",
      fixedConsideration: "1e3",
    });
    expect(codesOf(input)).toEqual([
      "fixedConsideration invalid",
      "amount1 required",
      "probability1 out_of_range",
      "method invalid",
      "constraintAmount invalid",
    ]);
  });

  it("the nine fields in Tab order; eight of them numbers", () => {
    expect(variableConsiderationFields).toEqual([
      "fixedConsideration",
      ...["amount1", "probability1", "amount2", "probability2", "amount3", "probability3"],
      "method",
      "constraintAmount",
    ]);
    expect(variableConsiderationNumberFields).toEqual(
      variableConsiderationFields.filter((field) => field !== "method"),
    );
  });
});

describe("FA-44 fields: bounds and spellings", () => {
  const amounts = ["fixedConsideration", "amount1", "amount2", "amount3", "constraintAmount"];
  const percents = ["probability1", "probability2", "probability3"];
  it.each([
    ...amounts.map((field) => [field, "0.00", "999999999.99", "1000000000"] as const),
    ...percents.map((field) => [field, "0.00", "100.00", "100.01"] as const),
  ])("%s: %s to %s inclusive, %s out of range", (field, lower, upper, over) => {
    const name = field as (typeof variableConsiderationNumberFields)[number];
    expect(variableConsiderationFieldRange(name)).toEqual([lower, upper]);
    expect(variableConsiderationFieldIssue(name, lower)).toBeUndefined();
    expect(variableConsiderationFieldIssue(name, upper)).toBeUndefined();
    expect(variableConsiderationFieldIssue(name, over)).toBe("out_of_range");
  });

  it.each([
    ["", "required"],
    ["   ", "required"],
    [undefined, "required"],
    ["-0", "invalid"],
    [".5", "invalid"],
    ["5.", "invalid"],
    ["1,000", "invalid"],
    ["+1", "invalid"],
    ["1.001", "invalid"],
    ["NaN", "invalid"],
  ])("%j is %s", (value, code) => {
    expect(variableConsiderationFieldIssue("amount1", value)).toBe(code);
  });

  it("20 characters pass after trimming; 21 do not", () => {
    const twenty = `${"0".repeat(VARIABLE_CONSIDERATION_MAX_TEXT - 3)}1.5`;
    expect(twenty).toHaveLength(20);
    expect(variableConsiderationFieldIssue("amount1", `  ${twenty}  `)).toBeUndefined();
    expect(variableConsiderationFieldIssue("amount1", `0${twenty}`)).toBe("invalid");
  });

  it.each([
    [" 0100.5 ", "100.50"],
    ["100000", "100000.00"],
    ["0", "0.00"],
    ["999999999.99", "999999999.99"],
  ])("%j echoes as %s", (value, text) => {
    expect(variableConsiderationFieldText(value)).toBe(text);
  });

  it("spellings of one input calculate alike", () => {
    const spelt = withFa44({
      fixedConsideration: " 1000000.00 ",
      amount2: "0100000",
      probability3: "50.0",
      method: " expectedValue ",
    });
    expect(calculate(spelt)).toEqual(calculate(fa44Sample));
  });
});

describe("FA-44 wire schema", () => {
  const messages = (value: unknown) => {
    const parsed = schema.safeParse(value);
    return parsed.success ? [] : parsed.error.issues.map((i) => `${i.path.join(".")} ${i.message}`);
  };

  it("accepts the sample and a trimmed method", () => {
    expect(messages(fa44Sample)).toEqual([]);
    expect(messages(withFa44({ method: " mostLikely " }))).toEqual([]);
  });

  it.each(fieldErrors)("%s: the same issue on the wire", (_, change, issue) => {
    expect(messages(withFa44(change))).toEqual([issue]);
  });

  it("the whole-set rules are not the schema's (x1 parses)", () => {
    expect(messages(withFa44({ probability3: "49.99" }))).toEqual([]);
  });

  it("exactly the nine text keys: none missing, none extra, none a number", () => {
    const { method: _, ...missing } = fa44Sample;
    expect(schema.safeParse(missing).success).toBe(false);
    expect(schema.safeParse({ ...fa44Sample, gap: "0.00" }).success).toBe(false);
    expect(schema.safeParse({ ...fa44Sample, amount1: 0 }).success).toBe(false);
  });
});
