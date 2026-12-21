// FAMA-59 (D1225): the debt restructuring page — FA-30's deep link with both sides' figures, what
// the page discloses, the field rules (cases n1–n5, n2 on its own) with no stale result, the
// method switch (rule 24: the focus stays on the chosen radio, the hidden group never reaches ✦
// and comes back as it was), the Tab order for each method, "载入教学样例 FA-30" by keyboard and
// the English page. The claim notes and entry previews are in -claims, the ✦ state table in
// -state and the async events in -races and -loading.
import { fa30Equity, fa30FieldErrors, fa30Inputs } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { debtRestructuringEn as en } from "../src/debt-restructuring/debt-restructuring-labels-en.ts";
import { debtRestructuringZh as zh } from "../src/debt-restructuring/debt-restructuring-labels.ts";
import {
  choose,
  explain,
  field,
  figures,
  fill,
  input,
  issueOf,
  open,
  openAndSend,
  press,
  radio,
  rangeIssue,
  sentBodies,
  type Text,
  type,
} from "./debt-restructuring-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** Problems leave no result on the page and block a closed ✦ with `reason`. */
function expectNoResult(reason: string = zh["dr.fixFields"]) {
  expect(figures("creditor")).toEqual([]);
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
}

/** What the page says for each of n1–n5's issues; `required` is never marked, only incomplete. */
const issueWords: Record<string, string> = {
  "allowance invalid": zh["dr.issue.invalidAmount"],
  "shares invalid": zh["dr.issue.invalidCount"],
  "fairValue out_of_range": rangeIssue("0.01", "999999999.99"),
  "fees out_of_range": rangeIssue("0.00", "99999999.99"),
  "inventoryCarrying out_of_range": rangeIssue("0.01", "999999999.99"),
  "parValue out_of_range": rangeIssue("0.01", "100.00"),
  "allowance allowance_over_balance": zh["dr.issue.allowanceOverBalance"],
  "fairValue fair_value_over_balance": zh["dr.issue.fairValueOverBalance"],
  "parValue premium_negative": zh["dr.issue.premiumNegative"],
};

/** Types a case and checks every issue is marked under its own field at once, nothing else. */
async function expectMarked({ inputs, issues }: (typeof fa30FieldErrors)[number]) {
  await open();
  fill(inputs);
  const marked = issues.filter((issue) => !issue.endsWith(" required"));
  for (const issue of marked) {
    const [name] = issue.split(" ") as [Parameters<typeof input>[0]];
    expect(issueOf(name), issue).toBe(issueWords[issue]);
    expect(input(name).getAttribute("aria-invalid")).toBe("true");
  }
  expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(marked.length);
  expectNoResult();
}

const claimKeys = ["balance", "allowance", "fairValue", "fees"] as const;
const debtorKeys = { asset: ["inventoryCarrying"], equity: ["shares", "parValue", "sharePrice"] };
/** The Tab stops of the inputs card: a radio group stops once, on its checked radio. */
const tabStops = () =>
  [...document.querySelectorAll<HTMLElement>(".dr-inputs input, .dr-inputs button")].filter(
    (stop) => !(stop instanceof HTMLInputElement && stop.type === "radio" && !stop.checked),
  );
const sampleFigures = {
  creditor: [
    [zh["dr.carrying"], "900,000.00"],
    [zh["dr.cost"], "870,000.00"],
    [`${zh["dr.creditorGain"]}${zh["dr.loss"]}`, "−40,000.00"],
  ],
  debtor: [[zh["dr.debtorGain.asset"], "300,000.00"]],
};

describe("FAMA-59 debt restructuring page", () => {
  it("opens FA-30 from ?sample=FA-30: cost 870,000.00, loss 40,000.00, gain 300,000.00", async () => {
    await open("?sample=FA-30");
    expect(figures("creditor")).toEqual(sampleFigures.creditor);
    expect(figures("debtor")).toEqual(sampleFigures.debtor);
    await vi.waitFor(() => expect(window.location.hash).toBe("#/debt-restructuring"));
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=FA-30", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.debtRestructuring;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["dr.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["dr.privacy"])).toBeTruthy();
  });

  it.each([
    ["n1", 0],
    ["n3", 2],
    ["n4", 3],
    ["n5", 4],
  ] as const)("%s: every issue is marked under its field at once; no result", async (_n, at) => {
    await expectMarked(fa30FieldErrors[at] as (typeof fa30FieldErrors)[number]);
  });

  it("n2: A and F both above B are each marked under their own field; no result", async () => {
    await expectMarked(fa30FieldErrors[1] as (typeof fa30FieldErrors)[number]);
    expect(issueOf("balance")).toBeUndefined();
  });

  it("n3: switching to the asset method hides P and its error; the sample's result shows", async () => {
    await open();
    fill(fa30Equity({ parValue: "5.00" }));
    expect(issueOf("parValue")).toBe(zh["dr.issue.premiumNegative"]);
    choose("asset");
    type(input("inventoryCarrying"), "700000.00");
    expect(field("parValue")).toBeNull();
    expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(0);
    expect(figures("debtor")).toEqual(sampleFigures.debtor);
  });

  it("rule 24: switching keeps the focus on the chosen radio; hidden values are not sent", async () => {
    const fetcher = await open("?sample=FA-30");
    choose("equity");
    expect(document.activeElement).toBe(radio("equity"));
    expect(field("inventoryCarrying")).toBeNull();
    for (const [name, value] of Object.entries({
      shares: "200000",
      parValue: "1",
      sharePrice: "4.3",
    }))
      type(input(name as "shares"), value);
    await openAndSend(fetcher);
    expect(sentBodies(fetcher)[0]?.scope).toEqual({
      kind: "debtRestructuring",
      input: { ...fa30Equity(), parValue: "1", sharePrice: "4.3" },
    });
  });

  it("rule 24: switching back shows the other group's values as they were", async () => {
    await open("?sample=FA-30");
    choose("equity");
    type(input("shares"), "200000");
    choose("asset");
    expect(document.activeElement).toBe(radio("asset"));
    expect(input("inventoryCarrying").value).toBe("700000.00");
    choose("equity");
    expect(input("shares").value).toBe("200000");
  });

  it.each(["asset", "equity"] as const)(
    "Tab goes method, B, A, F, T, the %s fields, then 载入 FA-30",
    async (method) => {
      await open("?sample=FA-30");
      choose(method);
      const fields = [...claimKeys, ...debtorKeys[method]].map((name) => input(name as "balance"));
      const sample = screen.getByRole("button", { name: zh["dr.sample"] });
      expect(tabStops()).toEqual([radio(method), ...fields, sample]);
    },
  );

  it("an empty page asks for every input and shows no result", async () => {
    await open();
    expect(radio("asset").checked).toBe(true);
    for (const name of [...claimKeys, "inventoryCarrying"] as const)
      expect(input(name).value).toBe("");
    expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(0);
    expectNoResult(zh["dr.incomplete"]);
  });

  it("Enter on 载入 FA-30 fills the sample and keeps the focus on the button", async () => {
    await open();
    const load = screen.getByRole("button", { name: zh["dr.sample"] });
    load.focus();
    press("Enter");
    expect(document.activeElement).toBe(load);
    expect(input("balance").value).toBe(fa30Inputs.balance);
    expect(figures("creditor")).toEqual(sampleFigures.creditor);
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=FA-30", [], en);
    expect(screen.getByRole("heading", { name: en["dr.results"], level: 3 })).toBeTruthy();
    expect(figures("debtor", en)).toEqual([[en["dr.debtorGain.asset"], "300,000.00"]]);
    expect(explain(en).getAttribute("aria-label")).toBe("Interpret the debt restructuring");
  });
});
