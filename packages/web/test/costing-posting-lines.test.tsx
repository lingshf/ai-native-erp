// GL-COST-01 (D1049 AC11): teaching on shows each line's origin and, under cost of goods sold, the
// overhead difference note; teaching off shows neither. Lines are MA-15's (§9 case 1).
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { costingText } from "../src/costing-posting/costing-labels.ts";
import type { CostingRole } from "@erp/core/contracts/costing-posting";
import { PostingLines, type ShownLine, jobOrigin } from "../src/costing-posting/posting-lines.tsx";

const lines: ShownLine<CostingRole>[] = [
  { role: "workInProcess", account: "W", debit: "42000.00", credit: "0.00" },
  { role: "finishedGoods", account: "G", debit: "40500.00", credit: "0.00" },
  { role: "costOfGoodsSold", account: "C", debit: "102000.00", credit: "0.00" },
  { role: "rawMaterials", account: "R", debit: "0.00", credit: "80000.00" },
  { role: "labour", account: "L", debit: "0.00", credit: "41000.00" },
  { role: "overhead", account: "O", debit: "0.00", credit: "63500.00" },
];
const under = { overheadDifference: "2000.00", differenceEffect: "under" } as const;

function show(teaching: boolean, language: "zh" | "en" = "en") {
  render(
    <PostingLines
      lines={lines}
      origin={jobOrigin({ figures: under, language, t: costingText(language) })}
      teaching={teaching}
      caption="lines"
      language={language}
      t={costingText(language)}
    />,
  );
  return screen.getByRole("table", { name: "lines" });
}

afterEach(cleanup);

describe("posting lines in teaching mode (AC11)", () => {
  it("shows every line's origin and the difference note under cost of goods sold", () => {
    const t = costingText("en");
    const table = show(true);
    expect(
      within(table).getByRole("columnheader", { name: t("costing.line.origin") }),
    ).toBeTruthy();
    const rows = [...table.querySelectorAll("tbody tr")].map((row) => [
      row.querySelector("th")?.textContent,
      row.querySelector("td:last-child")?.textContent,
    ]);
    expect(rows.map(([role]) => role)).toEqual(lines.map(({ role }) => t(`costing.role.${role}`)));
    for (const [index, { role }] of lines.entries()) {
      expect(rows[index]?.[1]).toContain(t(`costing.origin.${role}`));
    }
    const notes = table.querySelectorAll(".costing-difference");
    expect([...notes].map((note) => note.textContent)).toEqual([
      t("costing.difference.under", { amount: "2,000.00" }),
    ]);
    expect(notes[0]?.closest("tr")?.querySelector("th")?.textContent).toBe(
      t("costing.role.costOfGoodsSold"),
    );
  });

  it("shows the note in Chinese too", () => {
    const t = costingText("zh");
    const table = show(true, "zh");
    expect(table.querySelector(".costing-difference")?.textContent).toBe(
      t("costing.difference.under", { amount: "2,000.00" }),
    );
  });

  it("shows neither origins nor the note with teaching off", () => {
    const t = costingText("en");
    const table = show(false);
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((cell) => cell.textContent),
    ).toEqual([
      t("costing.line.role"),
      t("costing.line.account"),
      t("costing.line.debit"),
      t("costing.line.credit"),
    ]);
    expect(table.querySelector(".costing-difference")).toBeNull();
    for (const { role } of lines)
      expect(table.textContent).not.toContain(t(`costing.origin.${role}`));
  });
});
