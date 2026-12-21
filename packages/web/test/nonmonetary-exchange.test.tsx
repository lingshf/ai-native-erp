// FAMA-62 (D1240): the non-monetary asset exchange page — FA-31's deep link with both bases side
// by side, what the page discloses, the field rules (n1–n3) with no stale result, the boot
// direction switch (rule 24: the focus stays on the chosen radio, a hidden boot never reaches ✦
// and comes back as it was), the Tab order, "载入教学样例 FA-31" by keyboard, a broken whole-set
// rule and the English page. The claims and the entry are in -claims, the ✦ state table in
// -state and the async events in -races.
import { fa31FieldErrors, fa31Inputs } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import { nonmonetaryExchangeEn as en } from "../src/nonmonetary-exchange/nonmonetary-exchange-labels-en.ts";
import { nonmonetaryExchangeZh as zh } from "../src/nonmonetary-exchange/nonmonetary-exchange-labels.ts";
import {
  basisRadio,
  choose,
  columnHeads,
  directionRadio,
  explain,
  field,
  fill,
  input,
  issueOf,
  measures,
  open,
  openAndSend,
  press,
  quarterBoot,
  ruleNotes,
  sentBodies,
  type Text,
  type,
} from "./nonmonetary-exchange-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** Problems leave no result on the page and block a closed ✦ with `reason`. */
function expectNoResult(reason: string = zh["ne.fixFields"]) {
  expect(measures()).toEqual([]);
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
}

const range = (min: string, max: string) =>
  zh["ne.issue.range"]
    .replace("{min}", decimalText(min, "zh"))
    .replace("{max}", decimalText(max, "zh"));
/** What the page says for an issue's code and field; `required` is never marked. */
function issueWords(issue: string) {
  if (issue.endsWith(" invalid")) return zh["ne.issue.invalid"];
  return issue.startsWith("fees ") ? range("0.00", "99999999.99") : range("0.01", "999999999.99");
}

const sampleMeasures = [
  [zh["ne.cost"], "810,000.00", "660,000.00"],
  [zh["ne.gain"], "150,000.00", "0.00"],
];
/** The Tab stops of the inputs card: a radio group stops once, on its checked radio. */
const tabStops = () =>
  [...document.querySelectorAll<HTMLElement>(".ne-inputs input, .ne-inputs button")].filter(
    (stop) => !(stop instanceof HTMLInputElement && stop.type === "radio" && !stop.checked),
  );

describe("FAMA-62 non-monetary asset exchange page", () => {
  it("opens FA-31 from ?sample=FA-31: 6.25%, cost 810,000.00, gain 150,000.00, 对照 660,000.00", async () => {
    await open("?sample=FA-31");
    expect(screen.getByText("补价比例 6.25%，低于 25%，属于非货币性资产交换。")).toBeTruthy();
    expect(measures()).toEqual(sampleMeasures);
    expect(columnHeads()).toEqual([
      `${zh["ne.column.fairValue"]}${zh["ne.chosen"]}`,
      `${zh["ne.column.carryingAmount"]}${zh["ne.compared"]}`,
    ]);
    expect(document.querySelectorAll("th.ne-chosen")).toHaveLength(1);
    await vi.waitFor(() => expect(window.location.hash).toBe("#/nonmonetary-exchange"));
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=FA-31", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.nonmonetaryExchange;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["ne.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["ne.privacy"])).toBeTruthy();
  });

  it.each(fa31FieldErrors.map((errors, at) => [`n${at + 1}`, errors] as const))(
    "%s: every issue is marked under its field at once; no result",
    async (_n, errors) => {
      await open();
      fill(errors.inputs);
      const marked = errors.issues.filter((issue) => !issue.endsWith(" required"));
      for (const issue of marked) {
        const [name] = issue.split(" ") as [Parameters<typeof input>[0]];
        expect(issueOf(name), issue).toBe(issueWords(issue));
        expect(input(name).getAttribute("aria-invalid")).toBe("true");
      }
      expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(marked.length);
      expectNoResult();
    },
  );

  it("n3: choosing no boot hides the boot and its error", async () => {
    await open();
    fill(fa31FieldErrors[2]!.inputs);
    expect(issueOf("boot")).toBe(range("0.01", "999999999.99"));
    choose(directionRadio("none"));
    expect(field("boot")).toBeNull();
    expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(2);
  });

  it("rule 24: switching keeps the focus on the chosen radio; a hidden boot is not sent", async () => {
    const fetcher = await open("?sample=FA-31");
    choose(directionRadio("none"));
    expect(document.activeElement).toBe(directionRadio("none"));
    expect(field("boot")).toBeNull();
    await openAndSend(fetcher);
    const { boot: _boot, ...noBoot } = fa31Inputs;
    expect(sentBodies(fetcher)[0]?.scope).toEqual({
      kind: "nonmonetaryExchange",
      input: { ...noBoot, bootDirection: "none" },
    });
  });

  it("rule 24: choosing a direction again shows the boot as it was, worded by its direction", async () => {
    await open("?sample=FA-31");
    choose(directionRadio("none"));
    choose(directionRadio("received"));
    expect(document.activeElement).toBe(directionRadio("received"));
    expect(input("boot").value).toBe("50000.00");
    expect(screen.getByLabelText(zh["ne.boot.received"])).toBe(input("boot"));
  });

  it.each(["none", "paid"] as const)(
    "Tab with %s goes basis, C, F, direction, the boot when shown, T, then 载入 FA-31",
    async (direction) => {
      await open("?sample=FA-31");
      choose(directionRadio(direction));
      const boot = direction === "none" ? [] : [input("boot")];
      expect(tabStops()).toEqual([
        basisRadio("yes"),
        input("carryingAmount"),
        input("fairValue"),
        directionRadio(direction),
        ...boot,
        input("fees"),
        screen.getByRole("button", { name: zh["ne.sample"] }),
      ]);
    },
  );

  it("an empty page asks for every input and shows no result", async () => {
    await open();
    expect(basisRadio("yes").checked).toBe(true);
    expect(directionRadio("none").checked).toBe(true);
    for (const name of ["carryingAmount", "fairValue", "fees"] as const)
      expect(input(name).value).toBe("");
    expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(0);
    expectNoResult(zh["ne.incomplete"]);
  });

  it("Enter on 载入 FA-31 fills the sample and keeps the focus on the button", async () => {
    await open();
    const load = screen.getByRole("button", { name: zh["ne.sample"] });
    load.focus();
    press("Enter");
    expect(document.activeElement).toBe(load);
    expect(input("fairValue").value).toBe(fa31Inputs.fairValue);
    expect(measures()).toEqual(sampleMeasures);
  });

  it("r=: the boot 250,000 shows only the rule's explanation and blocks ✦", async () => {
    await open("?sample=FA-31");
    quarterBoot();
    expect(ruleNotes()).toEqual([zh["ne.rule.boot_ratio_at_least_25"]]);
    expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(0);
    expectNoResult(zh["ne.outOfScope"]);
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=FA-31", [], en);
    expect(screen.getByRole("heading", { name: en["ne.results"], level: 3 })).toBeTruthy();
    expect(measures(en)[0]).toEqual([en["ne.cost"], "810,000.00", "660,000.00"]);
    expect(explain(en)).toBeTruthy();
    expect(screen.getByText(en["ne.privacy"])).toBeTruthy();
  });
});
