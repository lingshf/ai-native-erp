// GL-COST-02 (D1057 AC11, case 8): one cent all completed posts no work in process line, yet the
// rounding note still shows under the summary's rounding row with teaching on, and not with it off.
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type {
  ProcessCostingRole,
  ProcessPostingFigures,
} from "@erp/core/contracts/costing-posting";
import { costingText } from "../src/costing-posting/costing-labels.ts";
import {
  PostingLines,
  type ShownLine,
  processOrigin,
} from "../src/costing-posting/posting-lines.tsx";
import { ProcessSummary } from "../src/costing-posting/process-summary.tsx";

const figures: ProcessPostingFigures = {
  openingWip: "0.00",
  currentMaterials: "0.01",
  currentConversion: "0.00",
  totalCost: "0.01",
  completed: "0.01",
  endingWip: "0.01",
  postedEndingWip: "0.00",
  roundingAdjustment: "-0.01",
};
const lines: ShownLine<ProcessCostingRole>[] = [
  { role: "finishedGoods", account: "G", debit: "0.01", credit: "0.00" },
  { role: "rawMaterials", account: "R", debit: "0.00", credit: "0.01" },
];

function show(teaching: boolean, language: "zh" | "en") {
  const t = costingText(language);
  render(
    <>
      <ProcessSummary
        method="weightedAverage"
        figures={figures}
        teaching={teaching}
        language={language}
        t={t}
      />
      <PostingLines
        lines={lines}
        origin={processOrigin({ t })}
        teaching={teaching}
        caption="lines"
        language={language}
        t={t}
      />
    </>,
  );
  return { t, journal: screen.getByRole("table", { name: "lines" }) };
}

afterEach(cleanup);

describe("process costing summary rounding note (AC11, case 8)", () => {
  for (const language of ["zh", "en"] as const) {
    it(`shows the note under the rounding row without a work in process line (${language})`, () => {
      const { t, journal } = show(true, language);
      expect(journal.textContent).not.toContain(t("costing.role.workInProcess"));
      expect(journal.querySelector(".costing-rounding")).toBeNull();
      const notes = document.querySelectorAll(".costing-rounding");
      expect([...notes].map((note) => note.textContent)).toEqual([
        t("costing.rounding", { posted: "0.00", shown: "0.01", amount: "−0.01" }),
      ]);
      const row = notes[0]?.closest("tr")?.previousElementSibling;
      expect(row?.querySelector("th")?.textContent).toBe(t("costing.summary.roundingAdjustment"));
      expect(row?.querySelector("td")?.textContent).toBe("−0.01");
    });
  }

  it("hides the note with teaching off", () => {
    show(false, "en");
    expect(document.querySelector(".costing-rounding")).toBeNull();
  });
});
