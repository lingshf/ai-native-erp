// FAMA-90 (D1340): the variable-consideration page's field rules — n1–n8 marked under their fields
// with no result and no whole-set rule, n2's spaces trimmed, " 0100.5 " the canonical 100.50, 20
// and 21 characters, `-0`, `25%` and `1e3`, the bounds, the reason naming the first empty or
// marked field in Tab order with the probabilities' ordinals (D1280 ②) in Chinese and English;
// the Tab order of the nine fields, the decimal keyboards, the method's native select and Enter on
// the sample. n9 and n10 (the method on the wire) cannot be typed: the core and HTTP tests own them.
import {
  type VariableConsiderationNumberField,
  variableConsiderationFieldRange,
  variableConsiderationFields,
  variableConsiderationNumberFields as fields,
} from "@erp/core/contracts/variable-consideration";
import {
  fa44Contrasts,
  fa44FieldErrors,
  fa44Inputs,
  fa44VariableConsideration as sample,
  withFa44,
} from "@erp/core/textbook";
import { afterEach, describe, expect, it } from "vitest";
import { decimalText } from "../src/management/page-text.ts";
import { variableConsiderationEn as en } from "../src/variable-consideration/variable-consideration-labels-en.ts";
import { variableConsiderationZh as zh } from "../src/variable-consideration/variable-consideration-labels.ts";
import {
  blockedNote,
  chooseMethod,
  expectNoResult,
  explain,
  fill,
  fixReason,
  input,
  issueOf,
  methodSelect,
  missingReason,
  open,
  press,
  resetPage,
  rules,
  sampleButton,
  tab,
  tables,
  tablesOf,
  type,
} from "./variable-consideration-support.tsx";

afterEach(resetPage);

const invalidMarks = () => document.querySelectorAll("[aria-invalid='true']");
const fieldOf = (issue: string) => issue.split(" ")[0] as VariableConsiderationNumberField;
const options = () =>
  [...methodSelect().querySelectorAll("option")].map((option) => [option.value, option.text]);

/** What the page says for an issue's field and code; `required` is never marked. */
function issueWords(issue: string) {
  const [field, code] = issue.split(" ") as [VariableConsiderationNumberField, string];
  if (code === "invalid") return zh["vc.issue.invalid"];
  const [min, max] = variableConsiderationFieldRange(field);
  return zh["vc.issue.range"]
    .replace("{min}", decimalText(min, "zh"))
    .replace("{max}", decimalText(max, "zh"));
}

/** The page with FA-44 and `change` typed in. */
async function changed(change: Partial<Record<VariableConsiderationNumberField, string>>) {
  await open();
  fill(withFa44(change));
}

describe("FAMA-90 variable-consideration field rules", () => {
  it.each(fa44FieldErrors.map((errors) => [errors.issues.join(", "), errors] as const))(
    "%s: the issue is marked under its field at once; no result and no rule",
    async (_n, errors) => {
      await open();
      fill(errors.inputs);
      const marked = errors.issues.filter((issue) => !issue.endsWith(" required"));
      for (const issue of marked) {
        expect(issueOf(fieldOf(issue)), issue).toBe(issueWords(issue));
        expect(input(fieldOf(issue)).getAttribute("aria-invalid")).toBe("true");
      }
      expect(invalidMarks()).toHaveLength(marked.length);
      expect(rules()).toEqual([]);
      const first = fieldOf(marked[0] ?? errors.issues[0] ?? "");
      expectNoResult(marked.length > 0 ? fixReason(first) : missingReason(first));
    },
  );

  it("n7 and n8 state the probability's and the amount's own ranges", async () => {
    await changed({ probability2: "100.01", fixedConsideration: "1000000000" });
    expect(issueOf("probability2")).toBe("须在 0.00 到 100.00 之间。");
    expect(issueOf("fixedConsideration")).toBe("须在 0.00 到 999,999,999.99 之间。");
  });

  it("n2: three spaces are trimmed to nothing: 可能结果 1 的可变对价金额 is missing", async () => {
    await changed({ amount1: "   " });
    expect(input("amount1").value).toBe("");
    expect(invalidMarks()).toHaveLength(0);
    expectNoResult("还缺“可能结果 1 的可变对价金额”，填完全部输入即显示结果。");
  });

  it('" 0100.5 " is trimmed and valid: the canonical 100.50', async () => {
    await changed({ amount2: " 0100.5 " });
    expect(input("amount2").value).toBe("0100.5");
    expect(invalidMarks()).toHaveLength(0);
    expect(tables()[0]?.[1][1]?.slice(0, 2)).toEqual(["可能结果 2", "100.50"]);
  });

  it("20 characters are valid; 21 are invalid (n6)", async () => {
    await changed({ amount3: "200000.00".padStart(20, "0") });
    expect(invalidMarks()).toHaveLength(0);
    expect(tables()).toEqual(tablesOf(sample));
    fill(withFa44({ amount3: "200000.00".padStart(21, "0") }));
    expect(issueOf("amount3")).toBe(zh["vc.issue.invalid"]);
    expectNoResult(fixReason("amount3"));
  });

  it.each(["-0", "25%", "1e3", "-1", "100,000"])("C %s is invalid", async (value) => {
    await changed({ constraintAmount: value });
    expect(issueOf("constraintAmount")).toBe(zh["vc.issue.invalid"]);
    expectNoResult(fixReason("constraintAmount"));
  });

  it("the bounds are in range: 0 amounts and C (o), 100.00 probability and the widest values (w)", async () => {
    await changed(fa44Contrasts.o?.inputs ?? {});
    expect(invalidMarks()).toHaveLength(0);
    expect(tables()).toEqual(tablesOf(fa44Contrasts.o ?? sample));
    fill(fa44Contrasts.w?.inputs ?? {});
    expect(invalidMarks()).toHaveLength(0);
    expect(tables()).toEqual(tablesOf(fa44Contrasts.w ?? sample));
  });
});

describe("FAMA-90 variable-consideration field reasons", () => {
  it("an empty page asks for every value, names 固定对价 and shows no result", async () => {
    await open();
    expect(invalidMarks()).toHaveLength(0);
    expectNoResult("还缺“固定对价”，填完全部输入即显示结果。");
  });

  it("names the first empty field in Tab order, then the next as each is filled", async () => {
    await open();
    for (const name of fields) {
      expectNoResult(missingReason(name));
      type(input(name), fa44Inputs[name]);
    }
    expect(tables()).toEqual(tablesOf(sample));
    expect(explain().title).toBe("");
    expect(blockedNote()).toBe(zh["vc.privacy"]);
  });

  it.each([
    ["n4: p₁ 12.345", { probability1: "12.345" }, "先修正“可能结果 1 的概率（%）”。"],
    ["n7: p₂ 100.01", { probability2: "100.01" }, "先修正“可能结果 2 的概率（%）”。"],
    [
      "p₃ -30 after an empty F",
      { fixedConsideration: "", probability3: "-30" },
      "先修正“可能结果 3 的概率（%）”。",
    ],
    [
      "v₂ -1 before C 1e3",
      { amount2: "-1", constraintAmount: "1e3" },
      "先修正“可能结果 2 的可变对价金额”。",
    ],
  ] as const)("names the first marked field: %s", async (_case, change, reason) => {
    await changed(change);
    expectNoResult(reason);
  });

  it("names a cleared probability with its ordinal", async () => {
    await changed({ probability2: "" });
    expectNoResult("还缺“可能结果 2 的概率（%）”，填完全部输入即显示结果。");
  });

  it("names the English label in English, the probability with its ordinal, in curly quotes", async () => {
    await open("", [], en);
    expect(explain(en).title).toBe(
      "\u201CFixed consideration\u201D is missing; fill in every input to see the result.",
    );
    fill(withFa44({ probability1: "12.345" }));
    expect(explain(en).title).toBe("Fix \u201COutcome 1 probability (%)\u201D first.");
    expect(issueOf("probability1")).toBe(en["vc.issue.invalid"]);
  });
});

describe("FAMA-90 variable-consideration keyboard, input modes and the method", () => {
  it("Tab goes F, v₁, p₁, v₂, p₂, v₃, p₃, the method, C, then 载入 FA-44, then ✦", async () => {
    await open();
    input("fixedConsideration").focus();
    const reached = [document.activeElement];
    for (let step = 0; step < variableConsiderationFields.length + 1; step += 1)
      reached.push(tab() ?? null);
    const control = (name: string) =>
      name === "method" ? methodSelect() : input(name as VariableConsiderationNumberField);
    expect(reached).toEqual([
      ...variableConsiderationFields.map(control),
      sampleButton(),
      explain(),
    ]);
    expect(variableConsiderationFields.join(" ")).toBe(
      "fixedConsideration amount1 probability1 amount2 probability2 amount3 probability3 method constraintAmount",
    );
  });

  it.each(fields)("%s takes the decimal keyboard", async (name) => {
    await open();
    expect(fields).toHaveLength(8);
    expect(input(name).getAttribute("inputmode")).toBe("decimal");
  });

  it.each([
    ["Chinese", zh, ["期望值法", "最可能发生金额法"]],
    ["English", en, ["Expected value", "Most likely amount"]],
  ] as const)(
    "the method is a native select of two options, 期望值法 first, in %s",
    async (_l, t, names) => {
      await open("", [], t);
      expect(methodSelect().tagName).toBe("SELECT");
      expect(methodSelect().labels?.[0]?.textContent).toBe(t["vc.method"]);
      expect(options()).toEqual([
        ["expectedValue", names[0]],
        ["mostLikely", names[1]],
      ]);
      expect(methodSelect().value).toBe("expectedValue");
    },
  );

  it("the method always holds a value and is never marked; mostLikely gives case c", async () => {
    await open("?sample=FA-44");
    chooseMethod("mostLikely");
    expect(methodSelect().value).toBe("mostLikely");
    expect(methodSelect().hasAttribute("aria-invalid")).toBe(false);
    expect(tables()).toEqual(tablesOf(fa44Contrasts.c ?? sample));
    fill(withFa44({ constraintAmount: "" }));
    expect(methodSelect().hasAttribute("aria-describedby")).toBe(false);
  });

  it("Enter on 载入 FA-44 fills the sample and keeps the focus on the button", async () => {
    await open();
    chooseMethod("mostLikely");
    const load = sampleButton();
    load.focus();
    press("Enter");
    expect(document.activeElement).toBe(load);
    expect(methodSelect().value).toBe("expectedValue");
    expect(input("constraintAmount").value).toBe(fa44Inputs.constraintAmount);
    expect(tables()).toEqual(tablesOf(sample));
  });
});
