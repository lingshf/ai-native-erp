// FAMA-51 (D1166): the high-low page — MA-21's deep link with its figures, what the page
// discloses, the field rules and the tie (case 11) with no stale result, and the English page.
// The claim notes are in -claims, the three state-changing operations in -keys, the ✦ state
// table in -state and the async events in -races.
import { highLowInputSchema } from "@erp/core/contracts/high-low-schema";
import { ma21FieldErrors, ma21HighLow, ma21Tie } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { highLowEn as en } from "../src/high-low/high-low-labels-en.ts";
import { highLowZh as zh } from "../src/high-low/high-low-labels.ts";
import {
  explain,
  field,
  figure,
  fill,
  fixedCost,
  issueOf,
  open,
  openAndSend,
  sentBodies,
  shown,
  type Text,
  tieNote,
  type,
} from "./high-low-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** Problems leave no result on the page and block a closed ✦. */
function expectNoResult() {
  expect(fixedCost()).toBeUndefined();
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(zh["hl.fixFields"]);
}

const point = (label: string) =>
  [...document.querySelectorAll(".hl-table tr")]
    .find((row) => row.querySelector("th")?.textContent === label)
    ?.textContent?.replace(label, "");

describe("FAMA-51 high-low page", () => {
  it("opens MA-21 from ?sample=MA-21: b 2.1000, a 6,300.00, y0 19,950.00", async () => {
    await open("?sample=MA-21");
    expect(point(zh["hl.high"])).toBe("第 4 期7,00021,000.00");
    expect(point(zh["hl.low"])).toBe("第 3 期3,00012,600.00");
    expect(figure(zh["hl.figure.variableRate"])).toBe("2.1000");
    expect(fixedCost()).toBe("6,300.00");
    expect(figure(zh["hl.figure.forecastCost"])).toBe("19,950.00");
    await vi.waitFor(() => expect(window.location.hash).toBe("#/management/high-low"));
  });

  it("marks a forecast outside the observed range in the accent colour", async () => {
    await open("?sample=MA-21");
    expect(document.querySelector("p.hl-emphasis")).toBeNull();
    type(field("forecast"), "8000");
    expect(figure(zh["hl.figure.forecastCost"])).toBe("23,100.00");
    expect(document.querySelector("p.hl-emphasis")?.textContent).toContain("属外推");
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=MA-21", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.highLow;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["hl.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["hl.privacy"])).toBeTruthy();
  });

  it("a fraction of an hour and a cost of three places are marked in red; a blank is not", async () => {
    await open("?sample=MA-21");
    fill(ma21FieldErrors);
    expect(field("rows.0.activity").getAttribute("aria-invalid")).toBeNull();
    expect(issueOf("rows.1.activity")).toBe(zh["hl.issue.whole"]);
    expect(issueOf("rows.3.cost")).toBe(zh["hl.issue.amount"]);
    expect(field("rows.3.cost").closest(".hl-field")?.querySelector(".ui-error-text")).toBeTruthy();
    expectNoResult();
  });

  it("an activity, a cost and a forecast too large say their bounds", async () => {
    await open("?sample=MA-21");
    type(field("rows.0.activity"), "1000000000");
    expect(issueOf("rows.0.activity")).toBe("须在 0 到 999,999,999 之间。");
    type(field("rows.1.cost"), "1000000000");
    expect(issueOf("rows.1.cost")).toBe("须在 0.00 到 999,999,999.99 之间。");
    type(field("forecast"), "1000000000");
    expect(issueOf("forecast")).toBe("须在 0 到 999,999,999 之间。");
    expectNoResult();
  });

  it("a zero-padded forecast the page accepts is sent as the server accepts it", async () => {
    const fetcher = await open("?sample=MA-21");
    type(field("forecast"), "000000000000000006500");
    type(field("rows.0.activity"), "00000000000000000004000");
    expect(figure(zh["hl.figure.forecastCost"])).toBe("19,950.00");
    expect(explain().getAttribute("aria-disabled")).toBeNull();
    await openAndSend(fetcher);
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({
      kind: "highLow",
      input: { ...ma21HighLow.inputs, forecast: "6500" },
    });
    expect(highLowInputSchema.safeParse({ ...ma21HighLow.inputs, forecast: "6500" }).success).toBe(
      true,
    );
  });

  it("11: period 1 at 7,000 hours ties period 4: the rows are named and no result shows", async () => {
    await open("?sample=MA-21");
    fill(ma21Tie);
    expect(tieNote()).toBe(`第 1、4 期业务量并列最高。${zh["hl.tieNote"]}`);
    expectNoResult();
  });

  it("two periods of the same activity tie for both the highest and the lowest", async () => {
    await open();
    fill({
      rows: [
        { activity: "10", cost: "1.00" },
        { activity: "10", cost: "2.00" },
      ],
      forecast: null,
    });
    expect(tieNote()).toBe(
      `第 1、2 期业务量并列最高。第 1、2 期业务量并列最低。${zh["hl.tieNote"]}`,
    );
    expectNoResult();
  });

  it("an empty page asks for every input and shows no result", async () => {
    await open();
    expect(fixedCost()).toBeUndefined();
    expect(tieNote()).toBe("");
    expect(explain().title).toBe(zh["hl.incomplete"]);
  });

  it("speaks English with the same figures and names the tied periods", async () => {
    await open("?sample=MA-21", [], en);
    expect(screen.getByRole("heading", { name: en["hl.results"], level: 3 })).toBeTruthy();
    expect(figure(en["hl.figure.fixedCost"])).toBe("6,300.00");
    expect(shown()).toContain("Each extra unit of activity adds 2.1000 to cost.");
    type(field("rows.0.activity"), "7000");
    expect(tieNote()).toContain("Periods 1, 4 share the highest activity.");
  });
});
